import React, { useState, useEffect } from "react";
import {
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  AlertCircle,
  X,
  Send,
  Calendar,
  Clock,
  Sparkles,
  Smartphone,
  Cloud,
  Timer,
  PowerOff,
} from "lucide-react";
import {
  notificationService,
  NotificationSettings,
  UpcomingReminder,
  BackgroundPushStatus,
} from "../services/notificationService";
import { Reservation } from "../types";

interface ModalNotificationsProps {
  isOpen: boolean;
  onClose: () => void;
  reservations: Reservation[];
}

const ALERT_HOURS = [7, 8, 9, 10, 12, 15, 18, 20];

export const ModalNotifications: React.FC<ModalNotificationsProps> = ({
  isOpen,
  onClose,
  reservations,
}) => {
  const [settings, setSettings] = useState<NotificationSettings>(
    notificationService.getSettings(),
  );
  const [permission, setPermission] = useState<NotificationPermission>(
    notificationService.getPermission(),
  );
  const [isSupported, setIsSupported] = useState(true);
  const [pushStatus, setPushStatus] = useState<BackgroundPushStatus | null>(
    null,
  );
  const [testSent, setTestSent] = useState(false);
  const [delayedCountdown, setDelayedCountdown] = useState<number | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [reminders, setReminders] = useState<UpcomingReminder[]>([]);
  const [isWorking, setIsWorking] = useState(false);

  const refreshStatus = async () => {
    setIsSupported(notificationService.isSupported());
    setPermission(notificationService.getPermission());
    setSettings(notificationService.getSettings());
    setReminders(notificationService.getUpcomingReminders(reservations));
    const status = await notificationService.getBackgroundPushStatus();
    setPushStatus(status);
  };

  useEffect(() => {
    if (isOpen) {
      setTestSent(false);
      setFeedbackMsg(null);
      refreshStatus();
    }
  }, [isOpen, reservations]);

  useEffect(() => {
    if (delayedCountdown === null) return;
    if (delayedCountdown <= 0) {
      setDelayedCountdown(null);
      return;
    }
    const timer = setTimeout(() => {
      setDelayedCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [delayedCountdown]);

  if (!isOpen) return null;

  const handleActivateBackgroundPush = async () => {
    setIsWorking(true);
    setFeedbackMsg(null);

    const result = await notificationService.subscribeToBackgroundPush();
    const perm = notificationService.getPermission();
    setPermission(perm);

    if (result.ok) {
      const updated = notificationService.saveSettings({ enabled: true });
      setSettings(updated);
      setFeedbackMsg({
        type: "success",
        text: "Notificações em segundo plano ativadas neste dispositivo!",
      });
    } else {
      setFeedbackMsg({
        type: "error",
        text:
          result.error ||
          "Não foi possível ativar as notificações em segundo plano.",
      });
    }

    await refreshStatus();
    setIsWorking(false);
  };

  const handleDisconnectPush = async () => {
    setIsWorking(true);
    setFeedbackMsg(null);
    await notificationService.unsubscribeFromBackgroundPush();
    await refreshStatus();
    setFeedbackMsg({
      type: "info",
      text: "Push em segundo plano desativado neste dispositivo.",
    });
    setIsWorking(false);
  };

  const handleToggle = (
    key: "notifyCheckInToday" | "notifyCheckOutToday" | "notifyEve",
  ) => {
    const updated = notificationService.saveSettings({
      [key]: !settings[key],
    });
    setSettings(updated);
  };

  const handleHourChange = (hour: number) => {
    const updated = notificationService.saveSettings({ notifyHour: hour });
    setSettings(updated);
  };

  const handleSendTest = async () => {
    setTestSent(false);
    setFeedbackMsg(null);
    const res = await notificationService.sendBackgroundTestPush(0);
    if (res.ok) {
      setTestSent(true);
      setFeedbackMsg({
        type: "success",
        text: "Push enviado pelo servidor! Confira a barra de notificações.",
      });
      setTimeout(() => setTestSent(false), 4000);
    } else {
      setFeedbackMsg({
        type: "error",
        text: res.error || "Não foi possível enviar o teste.",
      });
    }
  };

  const handleSendClosedAppTest = async () => {
    setFeedbackMsg(null);
    const res = await notificationService.sendBackgroundTestPush(10);
    if (res.ok) {
      setDelayedCountdown(10);
      setFeedbackMsg({
        type: "info",
        text: "Feche o app e bloqueie a tela agora! A notificação chegará em 10 segundos.",
      });
    } else {
      setFeedbackMsg({
        type: "error",
        text: res.error || "Não foi possível agendar o teste em segundo plano.",
      });
    }
  };

  const handleResetAndCheckNow = async () => {
    setIsWorking(true);
    setFeedbackMsg(null);
    notificationService.clearSentLog();
    if (pushStatus?.subscribed) {
      const sent = await notificationService.triggerServerCheckNow(true);
      setFeedbackMsg({
        type: sent > 0 ? "success" : "info",
        text:
          sent > 0
            ? `${sent} lembrete(s) enviado(s) pelo servidor agora.`
            : "Nenhum lembrete pendente para hoje ou amanhã.",
      });
    } else {
      await notificationService.checkAndSendReminders(reservations);
    }
    setReminders(notificationService.getUpcomingReminders(reservations));
    setIsWorking(false);
  };

  const isBgActive = permission === "granted" && Boolean(pushStatus?.subscribed);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-lg rounded-3xl p-6 border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <BellRing className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Notificações Push
              </h2>
              <p className="text-xs text-slate-400">
                Alertas automáticos mesmo com o app fechado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback */}
        {feedbackMsg && (
          <div
            className={`mt-4 p-3 rounded-2xl text-xs font-medium flex items-start gap-2.5 border ${
              feedbackMsg.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-200"
                : feedbackMsg.type === "error"
                  ? "bg-rose-500/10 border-rose-500/25 text-rose-200"
                  : "bg-sky-500/10 border-sky-500/25 text-sky-200"
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* Status da Assinatura Web Push */}
        <div className="mt-5">
          {pushStatus?.requiresHomeScreenInstall ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-3">
              <Smartphone className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-400" />
              <div>
                <p className="font-bold text-sm">
                  Instale na Tela de Início do iPhone
                </p>
                <p className="mt-1 text-slate-300 leading-relaxed">
                  No iOS, notificações com o app fechado exigem abrir pela Tela
                  de Início: toque em <strong>Compartilhar</strong> &gt;{" "}
                  <strong>Adicionar à Tela de Início</strong> e abra o app pelo
                  ícone criado.
                </p>
              </div>
            </div>
          ) : !isSupported ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-400" />
              <div>
                <p className="font-bold">
                  Navegador não suporta Notificações Push
                </p>
                <p className="mt-1 opacity-80">
                  Instale o app como Webapp na tela inicial ou utilize
                  Chrome/Safari atualizado.
                </p>
              </div>
            </div>
          ) : permission === "denied" ? (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-3">
              <BellOff className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-400" />
              <div>
                <p className="font-bold text-sm text-rose-200">
                  Permissão de Notificação Bloqueada
                </p>
                <p className="mt-1 text-slate-300">
                  Ative as notificações para o Gestor de Reservas nos Ajustes do
                  celular ou no ícone de cadeado da barra do navegador.
                </p>
              </div>
            </div>
          ) : isBgActive ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-emerald-200">
                      Push em Segundo Plano Ativo
                    </p>
                    <p className="text-[11px] text-emerald-300/80 mt-0.5">
                      Este dispositivo receberá alertas mesmo com o app fechado.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnectPush}
                  disabled={isWorking}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                  title="Desativar neste dispositivo"
                >
                  <PowerOff className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSendTest}
                  disabled={testSent || isWorking}
                  className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-emerald-500/30"
                >
                  <Send className="w-3.5 h-3.5" />
                  {testSent ? "Enviado!" : "Testar Agora"}
                </button>
                <button
                  type="button"
                  onClick={handleSendClosedAppTest}
                  disabled={delayedCountdown !== null || isWorking}
                  className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-sky-500/30"
                >
                  <Timer className="w-3.5 h-3.5" />
                  {delayedCountdown !== null
                    ? `Feche o app (${delayedCountdown}s)`
                    : "Testar App Fechado"}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-sky-200">
                <Bell className="w-5 h-5 text-sky-400 flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm text-white">
                    Ativar Push em Segundo Plano
                  </p>
                  <p className="text-slate-300 text-[11px]">
                    Receba alertas de Check-in e Check-out mesmo com o app
                    fechado
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleActivateBackgroundPush}
                disabled={isWorking}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/30 transition-all active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {isWorking ? "Ativando..." : "Ativar Agora"}
              </button>
            </div>
          )}
        </div>

        {/* Aviso se chaves VAPID permanentes ainda não estiverem no ambiente */}
        {pushStatus && !pushStatus.persistentVapid && (
          <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200/90 flex items-start gap-2.5">
            <Cloud className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              Para manter as assinaturas válidas após atualizações do servidor,
              configure <strong>VAPID_PUBLIC_KEY</strong>,{" "}
              <strong>VAPID_PRIVATE_KEY</strong> e <strong>CRON_SECRET</strong>{" "}
              nas variáveis de ambiente (Secrets).
            </p>
          </div>
        )}

        {/* Horário preferido dos alertas automáticos */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              Horário do Alerta Diário (Brasília)
            </h3>
            <span className="text-xs font-bold text-sky-300 tabular-nums">
              {String(settings.notifyHour).padStart(2, "0")}:00h
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {ALERT_HOURS.map((hour) => {
              const active = settings.notifyHour === hour;
              return (
                <button
                  key={hour}
                  type="button"
                  onClick={() => handleHourChange(hour)}
                  className={`py-2 rounded-xl text-xs font-bold tabular-nums transition-all border ${
                    active
                      ? "bg-sky-500/25 border-sky-400/60 text-white shadow-sm"
                      : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {String(hour).padStart(2, "0")}:00
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles de Configurações */}
        <div className="mt-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Regras de Envio
          </h3>

          <div className="space-y-2">
            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  Check-in no dia da chegada
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  Alerta no dia do check-in com nome do hóspede, apto e horário.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyCheckInToday}
                onChange={() => handleToggle("notifyCheckInToday")}
                className="w-5 h-5 accent-sky-500 rounded-lg cursor-pointer"
              />
            </label>

            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  Check-out no dia da saída
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  Alerta para acompanhar desocupação, vistoria e acionar faxina.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyCheckOutToday}
                onChange={() => handleToggle("notifyCheckOutToday")}
                className="w-5 h-5 accent-sky-500 rounded-lg cursor-pointer"
              />
            </label>

            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  Lembrete de Véspera (1 dia antes)
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  Avisa com antecedência sobre check-ins e check-outs de amanhã.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyEve}
                onChange={() => handleToggle("notifyEve")}
                className="w-5 h-5 accent-sky-500 rounded-lg cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Fila de Lembretes Próximos */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              Lembretes Próximos (Hoje & Amanhã)
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">
              {reminders.length} na fila
            </span>
          </div>

          {reminders.length === 0 ? (
            <div className="p-4 rounded-2xl glass-card text-center text-slate-400 text-xs">
              Nenhum check-in ou check-out agendado para hoje ou amanhã.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar pr-1">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`p-3 rounded-2xl glass-card border transition-all ${
                    rem.alreadySent
                      ? "border-emerald-500/20 bg-emerald-500/5 opacity-80"
                      : "border-sky-500/20 bg-sky-500/5"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-white">{rem.title}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                        rem.alreadySent
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-sky-500/20 text-sky-300"
                      }`}
                    >
                      {rem.alreadySent ? "Enviado" : "Agendado"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{rem.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dica para iOS e Android WebApp */}
        <div className="mt-5 p-3 rounded-2xl bg-white/5 border border-white/5 text-[11px] text-slate-400 flex items-start gap-2.5">
          <Smartphone className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-200">No iPhone / iPad:</strong> Abra o
            app pela Tela de Início (iOS 16.4+) e clique em{" "}
            <strong>Testar App Fechado</strong> para bloquear a tela e confirmar
            a entrega em segundo plano.
          </p>
        </div>

        {/* Rodapé */}
        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
          <button
            type="button"
            disabled={isWorking}
            onClick={handleResetAndCheckNow}
            className="text-xs text-slate-400 hover:text-white underline transition-colors"
            title="Reenvia os lembretes de hoje e amanhã agora para este dispositivo"
          >
            Enviar lembretes pendentes agora
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all active:scale-95"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
