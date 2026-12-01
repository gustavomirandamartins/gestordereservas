import { ApartmentId, Reservation } from "../types";

export interface NotificationSettings {
  enabled: boolean;
  notifyCheckInToday: boolean;
  notifyCheckOutToday: boolean;
  notifyEve: boolean; // Véspera (amanhã)
  notifyHour: number; // Hora local (0-23) para disparo automático em segundo plano
}

export interface UpcomingReminder {
  id: string;
  type: "checkin_today" | "checkout_today" | "checkin_eve" | "checkout_eve";
  title: string;
  body: string;
  dateStr: string;
  apartmentName: string;
  guestName: string;
  time: string;
  alreadySent: boolean;
}

export interface BackgroundPushStatus {
  supported: boolean;
  subscribed: boolean;
  persistentVapid: boolean;
  cronConfigured: boolean;
  cloudSynced: boolean | null;
  requiresHomeScreenInstall: boolean;
}

const SETTINGS_KEY = "gestor_push_settings_v1";
const SENT_LOG_KEY = "gestor_sent_notifications_v1";
const SUBSCRIBED_VAPID_KEY = "gestor_push_vapid_pub_v1";

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  notifyCheckInToday: true,
  notifyCheckOutToday: true,
  notifyEve: true,
  notifyHour: 8,
};

function toLocalDateString(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getApartmentName(id: ApartmentId): string {
  return id === ApartmentId.COSTA ? "Costa España" : "Praia do Forte";
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Dispositivo";
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  return "Navegador";
}

function isIOSNotStandalone(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIOS && !isStandalone;
}

class NotificationService {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private focusListenerBound = false;
  private lastCloudSynced: boolean | null = null;

  constructor() {
    this.init();
  }

  public async init(): Promise<ServiceWorkerRegistration | null> {
    if (typeof window === "undefined") return null;

    if ("serviceWorker" in navigator) {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });
        this.swRegistration = reg;
        return reg;
      } catch (err) {
        console.warn("[Service Worker] Falha ao registrar:", err);
      }
    }
    return null;
  }

  private async getReadyRegistration(): Promise<ServiceWorkerRegistration | null> {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return null;
    }
    if (!this.swRegistration) {
      await this.init();
    }
    try {
      const ready = await navigator.serviceWorker.ready;
      this.swRegistration = ready;
      return ready;
    } catch {
      return this.swRegistration;
    }
  }

  public isSupported(): boolean {
    if (typeof window === "undefined") return false;
    return "Notification" in window && "serviceWorker" in navigator;
  }

  public isPushManagerSupported(): boolean {
    if (typeof window === "undefined") return false;
    return this.isSupported() && "PushManager" in window;
  }

  public getPermission(): NotificationPermission {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "denied";
    }
    return Notification.permission;
  }

  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return "denied";
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        await this.init();
      }
      return permission;
    } catch (err) {
      console.error("Erro ao solicitar permissão de notificações:", err);
      return "denied";
    }
  }

  public getSettings(): NotificationSettings {
    if (typeof window === "undefined") return DEFAULT_SETTINGS;
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      }
    } catch {
      // fallback
    }
    return DEFAULT_SETTINGS;
  }

  public saveSettings(
    settings: Partial<NotificationSettings>,
  ): NotificationSettings {
    const updated = { ...this.getSettings(), ...settings };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
    }
    // Sincroniza preferências em segundo plano se já houver assinatura Push ativa
    this.syncExistingSubscriptionSettings(updated).catch(() => {});
    return updated;
  }

  public async fetchServerPushConfig(): Promise<{
    publicKey: string;
    persistentVapid: boolean;
    cronConfigured: boolean;
  } | null> {
    try {
      const res = await fetch("/api/push/config");
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  public async getBackgroundPushStatus(): Promise<BackgroundPushStatus> {
    const requiresHomeScreenInstall = isIOSNotStandalone();
    const supported = this.isPushManagerSupported();

    const serverConfig = await this.fetchServerPushConfig();
    if (!supported) {
      return {
        supported: false,
        subscribed: false,
        persistentVapid: Boolean(serverConfig?.persistentVapid),
        cronConfigured: Boolean(serverConfig?.cronConfigured),
        cloudSynced: this.lastCloudSynced,
        requiresHomeScreenInstall,
      };
    }

    const reg = await this.getReadyRegistration();
    const sub = reg?.pushManager
      ? await reg.pushManager.getSubscription().catch(() => null)
      : null;

    return {
      supported: true,
      subscribed: Boolean(sub),
      persistentVapid: Boolean(serverConfig?.persistentVapid),
      cronConfigured: Boolean(serverConfig?.cronConfigured),
      cloudSynced: this.lastCloudSynced,
      requiresHomeScreenInstall,
    };
  }

  /**
   * Inscreve o dispositivo no PushManager (Apple APNs / Google FCM) e salva no servidor + Firestore
   */
  public async subscribeToBackgroundPush(): Promise<{
    ok: boolean;
    cloudSynced?: boolean;
    persistentVapid?: boolean;
    error?: string;
  }> {
    if (isIOSNotStandalone()) {
      return {
        ok: false,
        error:
          "No iPhone/iPad, adicione o app à Tela de Início (Compartilhar > Adicionar à Tela de Início) e abra por lá para ativar notificações em segundo plano.",
      };
    }

    if (!this.isPushManagerSupported()) {
      return {
        ok: false,
        error: "Este navegador não suporta Web Push em segundo plano.",
      };
    }

    if (this.getPermission() !== "granted") {
      const perm = await this.requestPermission();
      if (perm !== "granted") {
        return { ok: false, error: "Permissão de notificação não concedida." };
      }
    }

    const config = await this.fetchServerPushConfig();
    if (!config?.publicKey) {
      return {
        ok: false,
        error: "Servidor de notificações indisponível no momento.",
      };
    }

    const reg = await this.getReadyRegistration();
    if (!reg || !reg.pushManager) {
      return { ok: false, error: "Service Worker ainda não está ativo." };
    }

    try {
      let sub = await reg.pushManager.getSubscription();
      const previousKey = localStorage.getItem(SUBSCRIBED_VAPID_KEY);

      // Se a chave VAPID mudou no servidor, renova a assinatura automaticamente
      if (sub && previousKey && previousKey !== config.publicKey) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }

      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey),
        });
      }

      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bahia";
      const settings = this.getSettings();

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          settings,
          timezone,
          deviceLabel: getDeviceLabel(),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return {
          ok: false,
          error: body.error || "Erro ao registrar dispositivo no servidor.",
        };
      }

      const data = await res.json();
      localStorage.setItem(SUBSCRIBED_VAPID_KEY, config.publicKey);
      this.lastCloudSynced = Boolean(data.cloudSynced);

      return {
        ok: true,
        cloudSynced: Boolean(data.cloudSynced),
        persistentVapid: Boolean(data.persistentVapid),
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Erro ao ativar Web Push.";
      return { ok: false, error: message };
    }
  }

  private async syncExistingSubscriptionSettings(
    settings: NotificationSettings,
  ): Promise<void> {
    if (!this.isPushManagerSupported() || this.getPermission() !== "granted") {
      return;
    }
    const reg = await this.getReadyRegistration();
    const sub = reg?.pushManager
      ? await reg.pushManager.getSubscription().catch(() => null)
      : null;
    if (!sub) return;

    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bahia";

    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        settings,
        timezone,
        deviceLabel: getDeviceLabel(),
      }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (typeof data.cloudSynced === "boolean") {
        this.lastCloudSynced = data.cloudSynced;
      }
    }
  }

  public async unsubscribeFromBackgroundPush(): Promise<boolean> {
    try {
      const reg = await this.getReadyRegistration();
      const sub = reg?.pushManager
        ? await reg.pushManager.getSubscription()
        : null;
      if (sub) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe();
      }
      localStorage.removeItem(SUBSCRIBED_VAPID_KEY);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Envia um Push REAL via servidor (Apple APNs / Google FCM).
   * Com delaySeconds = 10, o usuário pode fechar o app e bloquear a tela para validar entrega em segundo plano!
   */
  public async sendBackgroundTestPush(
    delaySeconds = 0,
  ): Promise<{ ok: boolean; error?: string }> {
    const reg = await this.getReadyRegistration();
    let sub = reg?.pushManager
      ? await reg.pushManager.getSubscription().catch(() => null)
      : null;

    if (!sub) {
      const enrolled = await this.subscribeToBackgroundPush();
      if (!enrolled.ok) {
        return { ok: false, error: enrolled.error };
      }
      sub = reg?.pushManager
        ? await reg.pushManager.getSubscription().catch(() => null)
        : null;
    }

    if (!sub) {
      return { ok: false, error: "Assinatura Push não encontrada." };
    }

    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          delaySeconds,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return {
          ok: false,
          error: data.error || "Não foi possível disparar o push de teste.",
        };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Falha de conexão com o servidor Push." };
    }
  }

  /**
   * Pede ao servidor para verificar e enviar imediatamente os lembretes devidos para este dispositivo
   */
  public async triggerServerCheckNow(resetSent = false): Promise<number> {
    const reg = await this.getReadyRegistration();
    const sub = reg?.pushManager
      ? await reg.pushManager.getSubscription().catch(() => null)
      : null;
    if (!sub) return 0;

    try {
      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bahia";
      const res = await fetch("/api/push/check-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          settings: this.getSettings(),
          timezone,
          resetSent,
        }),
      });
      if (!res.ok) return 0;
      const data = await res.json();
      return Number(data.sentCount) || 0;
    } catch {
      return 0;
    }
  }

  private getSentLog(): Record<string, number> {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(SENT_LOG_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private markAsSent(key: string): void {
    if (typeof window === "undefined") return;
    try {
      const log = this.getSentLog();
      log[key] = Date.now();
      localStorage.setItem(SENT_LOG_KEY, JSON.stringify(log));
    } catch (e) {
      console.warn(e);
    }
  }

  public clearSentLog(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(SENT_LOG_KEY);
  }

  public async showNotification(
    title: string,
    options: NotificationOptions & { data?: unknown } = {},
  ): Promise<boolean> {
    if (!this.isSupported()) return false;
    if (this.getPermission() !== "granted") return false;

    const defaultOptions: NotificationOptions = {
      icon: "/icon-192.png",
      badge: "/favicon-32x32.png",
      ...options,
    };

    try {
      const reg = await this.getReadyRegistration();
      if (reg) {
        await reg.showNotification(title, defaultOptions);
        return true;
      }
      new Notification(title, defaultOptions);
      return true;
    } catch (err) {
      console.error("Erro ao exibir notificação:", err);
      try {
        new Notification(title, defaultOptions);
        return true;
      } catch {
        return false;
      }
    }
  }

  public async sendTestNotification(): Promise<boolean> {
    const pushResult = await this.sendBackgroundTestPush(0);
    if (pushResult.ok) return true;

    return this.showNotification("Teste: Gestor de Reservas", {
      body: "Notificações locais ativas! Ative o Push em Segundo Plano para receber com o app fechado.",
      tag: "test-notification-" + Date.now(),
      data: { url: "/" },
    });
  }

  public getUpcomingReminders(reservations: Reservation[]): UpcomingReminder[] {
    const reminders: UpcomingReminder[] = [];
    const now = new Date();
    const todayStr = toLocalDateString(now);

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = toLocalDateString(tomorrow);

    const sentLog = this.getSentLog();

    for (const res of reservations) {
      const checkInStr = toLocalDateString(res.checkIn);
      const checkOutStr = toLocalDateString(res.checkOut);
      const aptName = getApartmentName(res.apartmentId);

      if (checkInStr === todayStr) {
        const key = `checkin_today_${res.id}_${todayStr}`;
        reminders.push({
          id: key,
          type: "checkin_today",
          title: `Check-in Hoje: ${res.guestName}`,
          body: `${aptName} • Chegada às ${res.checkInTime || "14:00"}${
            res.guests ? ` • ${res.guests} hóspedes` : ""
          }`,
          dateStr: todayStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkInTime || "14:00",
          alreadySent: !!sentLog[key],
        });
      }

      if (checkOutStr === todayStr) {
        const key = `checkout_today_${res.id}_${todayStr}`;
        reminders.push({
          id: key,
          type: "checkout_today",
          title: `Check-out Hoje: ${res.guestName}`,
          body: `${aptName} • Saída até ${res.checkOutTime || "11:00"} • Conferir vistoria e faxina`,
          dateStr: todayStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkOutTime || "11:00",
          alreadySent: !!sentLog[key],
        });
      }

      if (checkInStr === tomorrowStr) {
        const key = `checkin_eve_${res.id}_${tomorrowStr}`;
        reminders.push({
          id: key,
          type: "checkin_eve",
          title: `Check-in Amanhã: ${res.guestName}`,
          body: `${aptName} • Entrada prevista para amanhã às ${res.checkInTime || "14:00"}`,
          dateStr: tomorrowStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkInTime || "14:00",
          alreadySent: !!sentLog[key],
        });
      }

      if (checkOutStr === tomorrowStr) {
        const key = `checkout_eve_${res.id}_${tomorrowStr}`;
        reminders.push({
          id: key,
          type: "checkout_eve",
          title: `Check-out Amanhã: ${res.guestName}`,
          body: `${aptName} • Saída prevista para amanhã até ${res.checkOutTime || "11:00"}`,
          dateStr: tomorrowStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkOutTime || "11:00",
          alreadySent: !!sentLog[key],
        });
      }
    }

    return reminders;
  }

  public async checkAndSendReminders(
    reservations: Reservation[],
  ): Promise<{ sentCount: number; upcomingCount: number }> {
    const settings = this.getSettings();
    if (!settings.enabled || this.getPermission() !== "granted") {
      return { sentCount: 0, upcomingCount: 0 };
    }

    // Se já houver assinatura Push ativa, sincroniza preferências e evita duplicar localmente
    if (this.isPushManagerSupported()) {
      const reg = await this.getReadyRegistration();
      const sub = reg?.pushManager
        ? await reg.pushManager.getSubscription().catch(() => null)
        : null;
      if (sub) {
        this.syncExistingSubscriptionSettings(settings).catch(() => {});
        const reminders = this.getUpcomingReminders(reservations);
        return { sentCount: 0, upcomingCount: reminders.length };
      }
    }

    const reminders = this.getUpcomingReminders(reservations);
    let sentCount = 0;

    for (const reminder of reminders) {
      if (reminder.alreadySent) continue;

      let shouldSend = false;
      if (reminder.type === "checkin_today" && settings.notifyCheckInToday) {
        shouldSend = true;
      } else if (
        reminder.type === "checkout_today" &&
        settings.notifyCheckOutToday
      ) {
        shouldSend = true;
      } else if (
        (reminder.type === "checkin_eve" || reminder.type === "checkout_eve") &&
        settings.notifyEve
      ) {
        shouldSend = true;
      }

      if (shouldSend) {
        const success = await this.showNotification(reminder.title, {
          body: reminder.body,
          tag: reminder.id,
          data: { url: "/" },
        });

        if (success) {
          this.markAsSent(reminder.id);
          sentCount++;
        }
      }
    }

    return { sentCount, upcomingCount: reminders.length };
  }

  public startPeriodicCheck(
    getReservations: () => Reservation[],
    intervalMinutes = 30,
  ): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Re-sincroniza assinatura existente se a permissão já estiver ativa
    if (this.getPermission() === "granted") {
      this.syncExistingSubscriptionSettings(this.getSettings()).catch(() => {});
    }

    this.checkAndSendReminders(getReservations());

    this.intervalId = setInterval(
      () => {
        this.checkAndSendReminders(getReservations());
      },
      intervalMinutes * 60 * 1000,
    );

    if (typeof window !== "undefined" && !this.focusListenerBound) {
      this.focusListenerBound = true;
      window.addEventListener("focus", () => {
        this.checkAndSendReminders(getReservations());
      });
    }
  }
}

export const notificationService = new NotificationService();
