import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import * as webpush from "web-push";
import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  doc,
  query,
} from "firebase/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";
const DEFAULT_TIMEZONE = "America/Bahia";
const DEFAULT_NOTIFY_HOUR = 8;

// --- FIREBASE FIRESTORE (Mesmo projeto já configurado no app) ---
const firebaseConfig = {
  apiKey:
    process.env.FIREBASE_API_KEY || "AIzaSyB_-YkON6Axu8cTnSeJWr32D6MgZUXolEM",
  authDomain:
    process.env.FIREBASE_AUTH_DOMAIN ||
    "gestor-de-reservas-final.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "gestor-de-reservas-final",
  storageBucket:
    process.env.FIREBASE_STORAGE_BUCKET ||
    "gestor-de-reservas-final.firebasestorage.app",
  messagingSenderId:
    process.env.FIREBASE_MESSAGING_SENDER_ID || "1078932241518",
  appId:
    process.env.FIREBASE_APP_ID ||
    "1:1078932241518:web:a144a960bac27db0693a7f",
};

const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

const RESERVATIONS_COL = "reservations";
const PUSH_SUBS_COL = "push_subscriptions";
const PUSH_SENT_COL = "push_sent_log";

// --- CONFIGURAÇÃO VAPID (Web Push RFC 8291 - iOS APNs & Android FCM) ---
const envPublicKey = (process.env.VAPID_PUBLIC_KEY || "").trim();
const envPrivateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
const vapidSubject =
  (process.env.VAPID_SUBJECT || "").trim() ||
  "mailto:admin@gestor-reservas.app";

let vapidPublicKey = envPublicKey;
let vapidPrivateKey = envPrivateKey;
let persistentVapid = Boolean(envPublicKey && envPrivateKey);

if (!persistentVapid) {
  const generated = webpush.generateVAPIDKeys();
  vapidPublicKey = generated.publicKey;
  vapidPrivateKey = generated.privateKey;
  console.warn(
    "[WebPush] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY não configurados no ambiente. Usando chave temporária em memória (configure-as em Settings -> Secrets para manter assinaturas após reinícios).",
  );
}

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

// --- TIPOS E ARMAZENAMENTO EM MEMÓRIA (espelho de fallback) ---
interface PushSettingsPayload {
  enabled: boolean;
  notifyCheckInToday: boolean;
  notifyCheckOutToday: boolean;
  notifyEve: boolean;
  notifyHour: number;
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  settings: PushSettingsPayload;
  timezone: string;
  deviceLabel: string;
  updatedAt: string;
  createdAt: string;
}

interface ReservationRecord {
  id: string;
  apartmentId: string;
  guestName: string;
  guests?: number;
  checkIn: Date;
  checkOut: Date;
  checkInTime?: string;
  checkOutTime?: string;
}

interface ReminderPayload {
  key: string;
  type: "checkin_today" | "checkout_today" | "checkin_eve" | "checkout_eve";
  title: string;
  body: string;
  dateStr: string;
}

const memorySubscriptions = new Map<string, StoredPushSubscription>();
const memorySentLog = new Set<string>();

// --- SEGURANÇA: VALIDAÇÃO DE ENDPOINT PUSH (Anti-SSRF) ---
const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "web.push.apple.com",
  "updates.push.services.mozilla.com",
]);

const ALLOWED_PUSH_SUFFIXES = [
  ".push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

function isAllowedPushEndpoint(rawEndpoint: unknown): rawEndpoint is string {
  if (typeof rawEndpoint !== "string") return false;
  const trimmed = rawEndpoint.trim();
  if (trimmed.length < 16 || trimmed.length > 2048) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password || parsed.port) return false;

  const host = parsed.hostname.toLowerCase();
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;
  return ALLOWED_PUSH_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

function isValidPushKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return (
    trimmed.length >= 16 &&
    trimmed.length <= 256 &&
    /^[A-Za-z0-9+/_-]+=*$/.test(trimmed)
  );
}

function hashId(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 40);
}

function sanitizeTimezone(tz: unknown): string {
  if (typeof tz !== "string" || tz.length > 64) return DEFAULT_TIMEZONE;
  try {
    Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function sanitizeSettings(raw: unknown): PushSettingsPayload {
  const input =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const hourNum = Number(input.notifyHour);
  const notifyHour =
    Number.isInteger(hourNum) && hourNum >= 0 && hourNum <= 23
      ? hourNum
      : DEFAULT_NOTIFY_HOUR;

  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    notifyCheckInToday:
      input.notifyCheckInToday !== undefined
        ? Boolean(input.notifyCheckInToday)
        : true,
    notifyCheckOutToday:
      input.notifyCheckOutToday !== undefined
        ? Boolean(input.notifyCheckOutToday)
        : true,
    notifyEve: input.notifyEve !== undefined ? Boolean(input.notifyEve) : true,
    notifyHour,
  };
}

function sanitizeDeviceLabel(raw: unknown): string {
  if (typeof raw !== "string") return "Dispositivo";
  const clean = raw.replace(/[\r\n\t<>]/g, "").trim();
  return clean.slice(0, 80) || "Dispositivo";
}

function verifyCronSecret(req: Request): { ok: boolean; configured: boolean } {
  const expected = (process.env.CRON_SECRET || "").trim();
  if (!expected) return { ok: false, configured: false };

  const authHeader = req.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken = (req.get("x-cron-secret") || "").trim();
  const provided = bearerToken || headerToken;
  if (!provided) return { ok: false, configured: true };

  const expectedDigest = crypto.createHash("sha256").update(expected).digest();
  const providedDigest = crypto.createHash("sha256").update(provided).digest();
  return {
    ok: crypto.timingSafeEqual(expectedDigest, providedDigest),
    configured: true,
  };
}

// --- RATE LIMITER SIMPLES POR IP ---
const rateLimitBuckets = new Map<string, number[]>();

function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.get("x-forwarded-for") || "").split(",")[0]?.trim() ||
      req.ip ||
      "unknown";
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateLimitBuckets.get(key) || []).filter(
      (ts) => now - ts < windowMs,
    );

    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: "Muitas requisições em pouco tempo. Aguarde um minuto.",
      });
      return;
    }

    recent.push(now);
    rateLimitBuckets.set(key, recent);
    next();
  };
}

// --- UTILITÁRIOS DE DATA EM FUSO HORÁRIO LOCAL (BAHIA / BRASÍLIA) ---
function formatDateInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value || "1970";
  const month = parts.find((p) => p.type === "month")?.value || "01";
  const day = parts.find((p) => p.type === "day")?.value || "01";
  return `${year}-${month}-${day}`;
}

function getCurrentHourInTimeZone(date: Date, timeZone: string): number {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const parsed = Number.parseInt(hourStr, 10);
  return Number.isNaN(parsed) ? 0 : parsed % 24;
}

function getApartmentName(id: string): string {
  return id === "costa-espana" ? "Costa España" : "Praia do Forte";
}

function buildRemindersForTimeZone(
  reservations: ReservationRecord[],
  timeZone: string,
  now = new Date(),
): ReminderPayload[] {
  const todayStr = formatDateInTimeZone(now, timeZone);
  const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = formatDateInTimeZone(tomorrowDate, timeZone);

  const reminders: ReminderPayload[] = [];

  for (const res of reservations) {
    if (!res.checkIn || !res.checkOut) continue;
    const checkInStr = formatDateInTimeZone(res.checkIn, timeZone);
    const checkOutStr = formatDateInTimeZone(res.checkOut, timeZone);
    const aptName = getApartmentName(res.apartmentId);

    if (checkInStr === todayStr) {
      reminders.push({
        key: `checkin_today_${res.id}_${todayStr}`,
        type: "checkin_today",
        title: `Check-in Hoje: ${res.guestName}`,
        body: `${aptName} • Chegada às ${res.checkInTime || "14:00"}${
          res.guests ? ` • ${res.guests} hóspedes` : ""
        }`,
        dateStr: todayStr,
      });
    }

    if (checkOutStr === todayStr) {
      reminders.push({
        key: `checkout_today_${res.id}_${todayStr}`,
        type: "checkout_today",
        title: `Check-out Hoje: ${res.guestName}`,
        body: `${aptName} • Saída até ${res.checkOutTime || "11:00"} • Conferir vistoria e faxina`,
        dateStr: todayStr,
      });
    }

    if (checkInStr === tomorrowStr) {
      reminders.push({
        key: `checkin_eve_${res.id}_${tomorrowStr}`,
        type: "checkin_eve",
        title: `Check-in Amanhã: ${res.guestName}`,
        body: `${aptName} • Entrada prevista amanhã às ${res.checkInTime || "14:00"}`,
        dateStr: tomorrowStr,
      });
    }

    if (checkOutStr === tomorrowStr) {
      reminders.push({
        key: `checkout_eve_${res.id}_${tomorrowStr}`,
        type: "checkout_eve",
        title: `Check-out Amanhã: ${res.guestName}`,
        body: `${aptName} • Saída prevista amanhã até ${res.checkOutTime || "11:00"}`,
        dateStr: tomorrowStr,
      });
    }
  }

  return reminders;
}

// --- ACESSO AO FIRESTORE PARA RESERVAS, ASSINATURAS E LOG ---
async function fetchReservationsFromFirestore(): Promise<ReservationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, RESERVATIONS_COL)));
    const items: ReservationRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (!d || d.guestName === "Mariana Silva") return;
      const checkIn = d.checkIn?.toDate
        ? d.checkIn.toDate()
        : new Date(d.checkIn);
      const checkOut = d.checkOut?.toDate
        ? d.checkOut.toDate()
        : new Date(d.checkOut);
      if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
        return;
      }
      items.push({
        id: docSnap.id,
        apartmentId: String(d.apartmentId || "costa-espana"),
        guestName: String(d.guestName || "Hóspede"),
        guests: typeof d.guests === "number" ? d.guests : undefined,
        checkIn,
        checkOut,
        checkInTime: typeof d.checkInTime === "string" ? d.checkInTime : undefined,
        checkOutTime:
          typeof d.checkOutTime === "string" ? d.checkOutTime : undefined,
      });
    });
    return items;
  } catch (err) {
    console.warn("[WebPush] Falha ao ler reservas do Firestore:", err);
    return [];
  }
}

async function saveSubscription(
  sub: StoredPushSubscription,
): Promise<{ cloudSynced: boolean }> {
  memorySubscriptions.set(sub.id, sub);
  try {
    await setDoc(doc(db, PUSH_SUBS_COL, sub.id), sub);
    return { cloudSynced: true };
  } catch (err) {
    console.warn(
      "[WebPush] Assinatura mantida em memória; Firestore recusou gravação em push_subscriptions:",
      err,
    );
    return { cloudSynced: false };
  }
}

async function removeSubscriptionById(subId: string): Promise<void> {
  memorySubscriptions.delete(subId);
  try {
    await deleteDoc(doc(db, PUSH_SUBS_COL, subId));
  } catch {
    // Ignorar se não existir ou regras impedirem
  }
}

async function loadAllSubscriptions(): Promise<StoredPushSubscription[]> {
  const merged = new Map<string, StoredPushSubscription>(memorySubscriptions);
  try {
    const snap = await getDocs(query(collection(db, PUSH_SUBS_COL)));
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Partial<StoredPushSubscription>;
      if (
        d &&
        isAllowedPushEndpoint(d.endpoint) &&
        d.keys &&
        isValidPushKey(d.keys.p256dh) &&
        isValidPushKey(d.keys.auth)
      ) {
        const record: StoredPushSubscription = {
          id: docSnap.id,
          endpoint: d.endpoint,
          keys: { p256dh: d.keys.p256dh, auth: d.keys.auth },
          settings: sanitizeSettings(d.settings),
          timezone: sanitizeTimezone(d.timezone),
          deviceLabel: sanitizeDeviceLabel(d.deviceLabel),
          createdAt:
            typeof d.createdAt === "string"
              ? d.createdAt
              : new Date().toISOString(),
          updatedAt:
            typeof d.updatedAt === "string"
              ? d.updatedAt
              : new Date().toISOString(),
        };
        merged.set(record.id, record);
        memorySubscriptions.set(record.id, record);
      }
    });
  } catch (err) {
    console.warn("[WebPush] Usando assinaturas em memória:", err);
  }
  return Array.from(merged.values());
}

async function loadSentLogKeys(): Promise<Set<string>> {
  const sent = new Set<string>(memorySentLog);
  try {
    const snap = await getDocs(query(collection(db, PUSH_SENT_COL)));
    snap.forEach((docSnap) => {
      sent.add(docSnap.id);
      memorySentLog.add(docSnap.id);
    });
  } catch {
    // Fallback em memória
  }
  return sent;
}

async function markReminderSent(
  sentDocId: string,
  reminderKey: string,
  dateStr: string,
): Promise<void> {
  memorySentLog.add(sentDocId);
  try {
    await setDoc(doc(db, PUSH_SENT_COL, sentDocId), {
      reminderKey,
      dateStr,
      sentAt: new Date().toISOString(),
    });
  } catch {
    // Fallback em memória
  }
}

async function sendWebPushMessage(
  sub: Pick<StoredPushSubscription, "id" | "endpoint" | "keys">,
  payload: { title: string; body: string; tag: string; url?: string },
): Promise<{ ok: boolean; expired?: boolean; statusCode?: number }> {
  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: sub.keys,
      },
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: "/icon-192.png",
        badge: "/favicon-32x32.png",
        tag: payload.tag,
        url: payload.url || "/",
      }),
      {
        TTL: 60 * 60 * 12,
        urgency: "high",
      },
    );
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : undefined;
    if (statusCode === 404 || statusCode === 410) {
      await removeSubscriptionById(sub.id);
      return { ok: false, expired: true, statusCode };
    }
    console.warn(
      `[WebPush] Erro ao enviar push (status ${statusCode ?? "desconhecido"}).`,
    );
    return { ok: false, statusCode };
  }
}

async function dispatchRemindersForSubscriptions(
  subscriptions: StoredPushSubscription[],
  options: { ignoreHourWindow?: boolean; ignoreSentLog?: boolean } = {},
): Promise<{
  checkedSubscriptions: number;
  sentCount: number;
  removedExpired: number;
}> {
  if (subscriptions.length === 0) {
    return { checkedSubscriptions: 0, sentCount: 0, removedExpired: 0 };
  }

  const reservations = await fetchReservationsFromFirestore();
  if (reservations.length === 0) {
    return {
      checkedSubscriptions: subscriptions.length,
      sentCount: 0,
      removedExpired: 0,
    };
  }

  const sentSet = options.ignoreSentLog
    ? new Set<string>()
    : await loadSentLogKeys();
  const now = new Date();
  let sentCount = 0;
  let removedExpired = 0;

  for (const sub of subscriptions) {
    if (!sub.settings.enabled) continue;

    const localHour = getCurrentHourInTimeZone(now, sub.timezone);
    if (!options.ignoreHourWindow && localHour < sub.settings.notifyHour) {
      continue;
    }

    const reminders = buildRemindersForTimeZone(reservations, sub.timezone, now);

    for (const rem of reminders) {
      const allowedByPref =
        (rem.type === "checkin_today" && sub.settings.notifyCheckInToday) ||
        (rem.type === "checkout_today" && sub.settings.notifyCheckOutToday) ||
        ((rem.type === "checkin_eve" || rem.type === "checkout_eve") &&
          sub.settings.notifyEve);

      if (!allowedByPref) continue;

      const sentDocId = hashId(`${sub.id}:${rem.key}`);
      if (!options.ignoreSentLog && sentSet.has(sentDocId)) continue;

      const result = await sendWebPushMessage(sub, {
        title: rem.title,
        body: rem.body,
        tag: rem.key,
        url: "/",
      });

      if (result.ok) {
        await markReminderSent(sentDocId, rem.key, rem.dateStr);
        sentSet.add(sentDocId);
        sentCount++;
      } else if (result.expired) {
        removedExpired++;
        break;
      }
    }
  }

  return {
    checkedSubscriptions: subscriptions.length,
    sentCount,
    removedExpired,
  };
}

// --- SERVIDOR EXPRESS ---
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  // Garantir que o Service Worker nunca fique preso em cache antigo (fundamental no iOS Safari)
  app.use((req, res, next) => {
    if (req.path === "/sw.js") {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Service-Worker-Allowed", "/");
    }
    next();
  });

  // 1. Configuração pública VAPID
  app.get("/api/push/config", (_req, res) => {
    res.json({
      publicKey: vapidPublicKey,
      persistentVapid,
      cronConfigured: Boolean((process.env.CRON_SECRET || "").trim()),
    });
  });

  // 2. Registrar / atualizar assinatura Web Push de um dispositivo
  app.post(
    "/api/push/subscribe",
    createRateLimiter(20, 60_000),
    async (req, res) => {
      const { subscription, settings, timezone, deviceLabel } = req.body || {};

      if (
        !subscription ||
        typeof subscription !== "object" ||
        !isAllowedPushEndpoint(subscription.endpoint) ||
        !subscription.keys ||
        !isValidPushKey(subscription.keys.p256dh) ||
        !isValidPushKey(subscription.keys.auth)
      ) {
        res.status(400).json({
          error: "Assinatura Web Push inválida ou endpoint não autorizado.",
        });
        return;
      }

      const id = hashId(subscription.endpoint);
      const nowIso = new Date().toISOString();
      const existing = memorySubscriptions.get(id);

      const record: StoredPushSubscription = {
        id,
        endpoint: subscription.endpoint.trim(),
        keys: {
          p256dh: subscription.keys.p256dh.trim(),
          auth: subscription.keys.auth.trim(),
        },
        settings: sanitizeSettings(settings ?? existing?.settings),
        timezone: sanitizeTimezone(timezone ?? existing?.timezone),
        deviceLabel: sanitizeDeviceLabel(deviceLabel ?? existing?.deviceLabel),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const { cloudSynced } = await saveSubscription(record);
      res.json({
        ok: true,
        cloudSynced,
        persistentVapid,
      });
    },
  );

  // 3. Cancelar assinatura Web Push deste dispositivo
  app.post(
    "/api/push/unsubscribe",
    createRateLimiter(20, 60_000),
    async (req, res) => {
      const { endpoint } = req.body || {};
      if (!isAllowedPushEndpoint(endpoint)) {
        res.status(400).json({ error: "Endpoint inválido." });
        return;
      }

      await removeSubscriptionById(hashId(endpoint.trim()));
      res.json({ ok: true });
    },
  );

  // 4. Enviar Push de Teste real (imediato ou agendado até 15s para testar com app fechado)
  app.post("/api/push/test", createRateLimiter(8, 60_000), async (req, res) => {
    const { subscription, delaySeconds } = req.body || {};

    if (
      !subscription ||
      typeof subscription !== "object" ||
      !isAllowedPushEndpoint(subscription.endpoint) ||
      !subscription.keys ||
      !isValidPushKey(subscription.keys.p256dh) ||
      !isValidPushKey(subscription.keys.auth)
    ) {
      res.status(400).json({ error: "Assinatura Web Push inválida." });
      return;
    }

    const parsedDelay = Number(delaySeconds);
    const clampedDelay =
      Number.isFinite(parsedDelay) && parsedDelay > 0
        ? Math.min(Math.round(parsedDelay), 15)
        : 0;

    const target = {
      id: hashId(subscription.endpoint.trim()),
      endpoint: subscription.endpoint.trim(),
      keys: {
        p256dh: subscription.keys.p256dh.trim(),
        auth: subscription.keys.auth.trim(),
      },
    };

    const payload = {
      title:
        clampedDelay > 0
          ? "Gestor de Reservas (App Fechado)"
          : "Teste Push: Gestor de Reservas",
      body:
        clampedDelay > 0
          ? "Funcionou! Esta notificação chegou via servidor mesmo com o app fechado."
          : "Notificação Push real entregue pelo servidor! Alertas automáticos ativos.",
      tag: `push-test-${Date.now()}`,
      url: "/",
    };

    if (clampedDelay > 0) {
      setTimeout(() => {
        sendWebPushMessage(target, payload).catch(() => {});
      }, clampedDelay * 1000);
      res.json({ ok: true, scheduledInSeconds: clampedDelay });
      return;
    }

    const result = await sendWebPushMessage(target, payload);
    if (!result.ok) {
      res.status(result.expired ? 410 : 502).json({
        error: result.expired
          ? "Assinatura expirada. Reative as notificações neste dispositivo."
          : "Não foi possível entregar o push de teste agora.",
      });
      return;
    }

    res.json({ ok: true, scheduledInSeconds: 0 });
  });

  // 5. Verificação imediata apenas para o dispositivo atual (botão manual no modal)
  app.post(
    "/api/push/check-now",
    createRateLimiter(10, 60_000),
    async (req, res) => {
      const { subscription, settings, timezone, resetSent } = req.body || {};

      if (
        !subscription ||
        typeof subscription !== "object" ||
        !isAllowedPushEndpoint(subscription.endpoint) ||
        !subscription.keys ||
        !isValidPushKey(subscription.keys.p256dh) ||
        !isValidPushKey(subscription.keys.auth)
      ) {
        res.status(400).json({ error: "Assinatura Web Push inválida." });
        return;
      }

      const id = hashId(subscription.endpoint.trim());
      const sub: StoredPushSubscription = {
        id,
        endpoint: subscription.endpoint.trim(),
        keys: {
          p256dh: subscription.keys.p256dh.trim(),
          auth: subscription.keys.auth.trim(),
        },
        settings: sanitizeSettings(settings),
        timezone: sanitizeTimezone(timezone),
        deviceLabel: "Dispositivo",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchRemindersForSubscriptions([sub], {
        ignoreHourWindow: true,
        ignoreSentLog: Boolean(resetSent),
      });

      res.json({ ok: true, sentCount: result.sentCount });
    },
  );

  // 6. Endpoint protegido para Cron externo (Cloud Scheduler / cron-job.org) acordar o servidor
  const handleCronTrigger = async (req: Request, res: Response) => {
    const auth = verifyCronSecret(req);
    if (!auth.configured) {
      res.status(503).json({
        error: "CRON_SECRET não configurado nas variáveis de ambiente.",
      });
      return;
    }
    if (!auth.ok) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }

    const subs = await loadAllSubscriptions();
    const result = await dispatchRemindersForSubscriptions(subs);
    res.json({ ok: true, ...result });
  };

  app.post("/api/push/cron", handleCronTrigger);
  app.get("/api/push/cron", handleCronTrigger);

  // --- FRONTEND (Vite Middleware em Dev / Dist Estático em Prod) ---
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "Rota não encontrada." });
        return;
      }
      if (req.method !== "GET") {
        next();
        return;
      }
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `[Server] Gestor de Reservas rodando em http://0.0.0.0:${PORT} (${
        IS_PROD ? "produção" : "desenvolvimento"
      })`,
    );
  });

  // Agendador interno em segundo plano (roda a cada 15 min enquanto o servidor estiver ativo)
  const runBackgroundCycle = async () => {
    try {
      const subs = await loadAllSubscriptions();
      if (subs.length === 0) return;
      const result = await dispatchRemindersForSubscriptions(subs);
      if (result.sentCount > 0) {
        console.log(
          `[WebPush] Ciclo automático enviou ${result.sentCount} notificação(ões).`,
        );
      }
    } catch (err) {
      console.warn("[WebPush] Erro no ciclo automático:", err);
    }
  };

  setTimeout(runBackgroundCycle, 10_000);
  setInterval(runBackgroundCycle, 15 * 60 * 1000);
}

startServer().catch((err) => {
  console.error("Erro fatal ao iniciar servidor:", err);
  process.exit(1);
});
