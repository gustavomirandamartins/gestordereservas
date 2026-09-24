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
  Info,
} from "lucide-react";
import {
  notificationService,
  NotificationSettings,
  UpcomingReminder,
} from "../services/notificationService";
import { Reservation } from "../types";

interface ModalNotificationsProps {
  isOpen: boolean;
  onClose: () => void;
  reservations: Reservation[];
}

export const ModalNotifications: React.FC<ModalNotificationsProps> = ({
  isOpen,
  onClose,
  reservations,
}) => {
  const [settings, setSettings] = useState<NotificationSettings>(
    notificationService.getSettings()
  );
  const [permission, setPermission] = useState<NotificationPermission>(
    notificationService.getPermission()
  );
  const [isSupported, setIsSupported] = useState(true);
  const [testSent, setTestSent] = useState(false);
  const [reminders, setReminders] = useState<UpcomingReminder[]>([]);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsSupported(notificationService.isSupported());
      setPermission(notificationService.getPermission());
      setSettings(notificationService.getSettings());
      setReminders(notificationService.getUpcomingReminders(reservations));
      setTestSent(false);
    }
  }, [isOpen, reservations]);

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    setIsRequesting(true);
    const perm = await notificationService.requestPermission();
    setPermission(perm);
    setIsRequesting(false);

    if (perm === "granted") {
      const updated = notificationService.saveSettings({ enabled: true });
      setSettings(updated);
      // Dispara verificação
      await notificationService.checkAndSendReminders(reservations);
      setReminders(notificationService.getUpcomingReminders(reservations));
    }
  };

  const handleToggle = (key: keyof NotificationSettings) => {
    const updated = notificationService.saveSettings({
      [key]: !settings[key],
    });
    setSettings(updated);
  };

  const handleSendTest = async () => {
    setTestSent(false);
    const ok = await notificationService.sendTestNotification();
    if (ok) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 4000);
    }
  };

  const handleResetHistory = async () => {
    notificationService.clearSentLog();
    await notificationService.checkAndSendReminders(reservations);
    setReminders(notificationService.getUpcomingReminders(reservations));
  };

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
                Alertas de Check-in e Check-out via Service Worker
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status da Permissão do Navegador */}
        <div className="mt-5">
          {!isSupported ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-400" />
              <div>
                <p className="font-bold">Navegador não suporta Notificações Push</p>
                <p className="mt-1 opacity-80">
                  Para suporte completo, instale o aplicativo como Webapp na tela inicial (PWA) ou use o Chrome/Safari atualizado.
                </p>
              </div>
            </div>
          ) : permission === "granted" ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm text-emerald-200">
                    Notificações Habilitadas no Navegador
                  </p>
                  <p className="text-[11px] text-emerald-300/80">
                    Alertas ativos para chegada e saída de hóspedes
                  </p>
                </div>
              </div>
              <button
                onClick={handleSendTest}
                disabled={testSent}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 border border-emerald-500/30"
              >
                <Send className="w-3.5 h-3.5" />
                {testSent ? "Enviado!" : "Testar"}
              </button>
            </div>
          ) : permission === "denied" ? (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-3">
              <BellOff className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-400" />
              <div>
                <p className="font-bold text-sm text-rose-200">
                  Permissão de Notificação Bloqueada
                </p>
                <p className="mt-1 text-slate-300">
                  Você bloqueou as notificações deste site. Para reativar, clique no cadeado ao lado do endereço do site na barra do navegador e permita "Notificações".
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-sky-200">
                <Bell className="w-5 h-5 text-sky-400 flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm text-white">
                    Permitir Notificações
                  </p>
                  <p className="text-slate-300 text-[11px]">
                    Receba avisos instantâneos mesmo com o aplicativo fechado
                  </p>
                </div>
              </div>
              <button
                onClick={handleRequestPermission}
                disabled={isRequesting}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/30 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isRequesting ? "Solicitando..." : "Ativar Notificações"}
              </button>
            </div>
          )}
        </div>

        {/* Toggles de Configurações */}
        <div className="mt-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Regras de Envio
          </h3>

          <div className="space-y-2">
            {/* Lembrete Check-in Hoje */}
            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  🛎️ Check-in no dia da chegada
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

            {/* Lembrete Check-out Hoje */}
            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  🚪 Check-out no dia da saída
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

            {/* Lembrete na Véspera */}
            <label className="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border border-white/5">
              <div className="pr-4">
                <span className="text-sm font-bold text-white block">
                  📅 Lembrete de Véspera (24h de antecedência)
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  Avisa 1 dia antes sobre check-ins e check-outs do dia seguinte.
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
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      {rem.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rem.alreadySent
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-sky-500/20 text-sky-300"
                      }`}
                    >
                      {rem.alreadySent ? "Enviado Hoje" : "Aguardando Disparo"}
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
            <strong className="text-slate-200">No iPhone / iPad:</strong> As notificações push exigem que o app seja adicionado à Tela de Início (Compartilhar &gt; Adicionar à Tela de Início - iOS 16.4+).
          </p>
        </div>

        {/* Rodapé */}
        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
          <button
            onClick={handleResetHistory}
            className="text-xs text-slate-400 hover:text-white underline transition-colors"
            title="Limpa o registro de alertas já enviados para retestar o disparo de hoje"
          >
            Redefinir histórico de hoje
          </button>
          <button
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
