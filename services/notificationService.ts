import { ApartmentId, Reservation } from "../types";

export interface NotificationSettings {
  enabled: boolean;
  notifyCheckInToday: boolean;
  notifyCheckOutToday: boolean;
  notifyEve: boolean; // Véspera (amanhã)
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

const SETTINGS_KEY = "gestor_push_settings_v1";
const SENT_LOG_KEY = "gestor_sent_notifications_v1";

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  notifyCheckInToday: true,
  notifyCheckOutToday: true,
  notifyEve: true,
};

// Formata data para YYYY-MM-DD local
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

class NotificationService {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private intervalId: any = null;

  constructor() {
    this.init();
  }

  public async init(): Promise<void> {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        this.swRegistration = reg;
        console.log("[Service Worker] Registrado com sucesso:", reg.scope);
      } catch (err) {
        console.warn("[Service Worker] Falha ao registrar:", err);
      }
    }
  }

  public isSupported(): boolean {
    if (typeof window === "undefined") return false;
    return "Notification" in window && "serviceWorker" in navigator;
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
    } catch (e) {
      // fallback
    }
    return DEFAULT_SETTINGS;
  }

  public saveSettings(settings: Partial<NotificationSettings>): NotificationSettings {
    const updated = { ...this.getSettings(), ...settings };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
    }
    return updated;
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

  /**
   * Dispara uma notificação nativa usando o Service Worker
   */
  public async showNotification(
    title: string,
    options: NotificationOptions & { data?: any } = {}
  ): Promise<boolean> {
    if (!this.isSupported()) return false;
    if (this.getPermission() !== "granted") return false;

    const defaultOptions: NotificationOptions = {
      icon: "/icon-192.png",
      badge: "/favicon-32x32.png",
      vibrate: [200, 100, 200] as any,
      ...options,
    };

    try {
      if (this.swRegistration) {
        await this.swRegistration.showNotification(title, defaultOptions);
        return true;
      }

      // Tenta recuperar registro ativo
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        this.swRegistration = reg;
        await reg.showNotification(title, defaultOptions);
        return true;
      }

      // Fallback
      new Notification(title, defaultOptions);
      return true;
    } catch (err) {
      console.error("Erro ao exibir notificação:", err);
      try {
        new Notification(title, defaultOptions);
        return true;
      } catch (e) {
        return false;
      }
    }
  }

  /**
   * Envia uma notificação imediata de teste para validar o funcionamento no celular ou desktop
   */
  public async sendTestNotification(): Promise<boolean> {
    return this.showNotification("🔔 Teste: Gestor de Reservas", {
      body: "Notificações ativas! Você receberá alertas automáticos de Check-in e Check-out pelo Service Worker.",
      tag: "test-notification-" + Date.now(),
      data: { url: "/" },
    });
  }

  /**
   * Gera a lista de lembretes ativos para Hoje e Amanhã
   */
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

      // 1. Check-in Hoje
      if (checkInStr === todayStr) {
        const key = `checkin_today_${res.id}_${todayStr}`;
        reminders.push({
          id: key,
          type: "checkin_today",
          title: `🛎️ Check-in Hoje: ${res.guestName}`,
          body: `${aptName} • Chegada às ${res.checkInTime || "14:00"}${res.guests ? ` • ${res.guests} hóspedes` : ""}`,
          dateStr: todayStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkInTime || "14:00",
          alreadySent: !!sentLog[key],
        });
      }

      // 2. Check-out Hoje
      if (checkOutStr === todayStr) {
        const key = `checkout_today_${res.id}_${todayStr}`;
        reminders.push({
          id: key,
          type: "checkout_today",
          title: `🚪 Check-out Hoje: ${res.guestName}`,
          body: `${aptName} • Saída até ${res.checkOutTime || "11:00"} • Conferir vistoria e faxina`,
          dateStr: todayStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkOutTime || "11:00",
          alreadySent: !!sentLog[key],
        });
      }

      // 3. Check-in Véspera (Amanhã)
      if (checkInStr === tomorrowStr) {
        const key = `checkin_eve_${res.id}_${tomorrowStr}`;
        reminders.push({
          id: key,
          type: "checkin_eve",
          title: `📅 Check-in Amanhã: ${res.guestName}`,
          body: `${aptName} • Entrada prevista para amanhã às ${res.checkInTime || "14:00"}`,
          dateStr: tomorrowStr,
          apartmentName: aptName,
          guestName: res.guestName,
          time: res.checkInTime || "14:00",
          alreadySent: !!sentLog[key],
        });
      }

      // 4. Check-out Véspera (Amanhã)
      if (checkOutStr === tomorrowStr) {
        const key = `checkout_eve_${res.id}_${tomorrowStr}`;
        reminders.push({
          id: key,
          type: "checkout_eve",
          title: `📅 Check-out Amanhã: ${res.guestName}`,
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

  /**
   * Avalia todas as reservas e dispara as notificações devidas
   */
  public async checkAndSendReminders(
    reservations: Reservation[]
  ): Promise<{ sentCount: number; upcomingCount: number }> {
    const settings = this.getSettings();
    if (!settings.enabled || this.getPermission() !== "granted") {
      return { sentCount: 0, upcomingCount: 0 };
    }

    const reminders = this.getUpcomingReminders(reservations);
    let sentCount = 0;

    for (const reminder of reminders) {
      if (reminder.alreadySent) continue;

      let shouldSend = false;
      if (reminder.type === "checkin_today" && settings.notifyCheckInToday) {
        shouldSend = true;
      } else if (reminder.type === "checkout_today" && settings.notifyCheckOutToday) {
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

  /**
   * Inicia verificação periódica em segundo plano no cliente
   */
  public startPeriodicCheck(
    getReservations: () => Reservation[],
    intervalMinutes = 30
  ): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Executa imediatamente
    this.checkAndSendReminders(getReservations());

    // Executa no intervalo
    this.intervalId = setInterval(() => {
      this.checkAndSendReminders(getReservations());
    }, intervalMinutes * 60 * 1000);

    // E também ao voltar para a aba do app
    if (typeof window !== "undefined") {
      window.addEventListener("focus", () => {
        this.checkAndSendReminders(getReservations());
      });
    }
  }
}

export const notificationService = new NotificationService();
