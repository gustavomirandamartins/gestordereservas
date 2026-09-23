import React, { useState, useEffect } from "react";
import {
  X,
  Cloud,
  CloudCheck,
  CloudAlert,
  Upload,
  Download,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Database,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Info,
} from "lucide-react";
import { storage } from "../services/storage";
import { Reservation, Service, Expense } from "../types";

interface ModalSyncDataProps {
  isOpen: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
  activeData?: {
    reservations: Reservation[];
    services: Service[];
    expenses: Expense[];
  };
}

export const ModalSyncData: React.FC<ModalSyncDataProps> = ({
  isOpen,
  onClose,
  onDataChanged,
  activeData,
}) => {
  const [checking, setChecking] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<"checking" | "connected" | "permission_denied" | "error">("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [counts, setCounts] = useState({ reservations: 0, services: 0, expenses: 0 });
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const FIRESTORE_RULES_CODE = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;

  const checkConnection = async () => {
    setChecking(true);
    setSyncSuccess(null);
    try {
      const res = await storage.checkFirebaseConnection();
      if (res.ok) {
        setCloudStatus("connected");
        setErrorMessage(null);
      } else if (res.code === "permission-denied") {
        setCloudStatus("permission_denied");
        setErrorMessage("Permissão negada (Regras de Segurança bloqueando leitura/gravação).");
      } else {
        setCloudStatus("error");
        setErrorMessage(res.message || "Erro desconhecido ao conectar com a nuvem.");
      }
    } catch (e: any) {
      setCloudStatus("error");
      setErrorMessage(e.message || "Falha de rede ao conectar com Firestore.");
    } finally {
      setChecking(false);
      const localCounts = storage.getLocalCounts();
      setCounts({
        reservations: activeData?.reservations?.length || localCounts.reservations,
        services: activeData?.services?.length || localCounts.services,
        expenses: activeData?.expenses?.length || localCounts.expenses,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkConnection();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSyncToCloud = async () => {
    setSyncing(true);
    setSyncSuccess(null);
    setErrorMessage(null);
    try {
      const result = await storage.syncLocalToCloud(activeData);
      setCloudStatus("connected");
      setSyncSuccess(
        `Sucesso! ${result.reservations} reservas, ${result.services} serviços e ${result.expenses} despesas foram enviados para o Firebase Firestore.`
      );
      if (onDataChanged) onDataChanged();
    } catch (e: any) {
      if (e.code === "permission-denied") {
        setCloudStatus("permission_denied");
        setErrorMessage("O Firebase ainda recusou a gravação. Certifique-se de publicar as regras no Firebase Console.");
      } else {
        setErrorMessage(e.message || "Erro ao sincronizar dados com o Firebase.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleExportBackup = () => {
    try {
      const jsonStr = storage.exportBackupData(activeData);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().split("T")[0];
      a.href = url;
      a.download = `gestor_reservas_backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert("Erro ao exportar dados: " + e.message);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportSuccess(null);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const result = await storage.importBackupData(content);
        setCounts(storage.getLocalCounts());
        setImportSuccess(
          `Backup restaurado com sucesso! ${result.reservations} reservas, ${result.services} serviços e ${result.expenses} despesas carregadas.`
        );
        if (onDataChanged) onDataChanged();
      } catch (err: any) {
        alert("Erro ao importar arquivo: " + err.message);
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopyRules = () => {
    navigator.clipboard.writeText(FIRESTORE_RULES_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative bg-slate-900 border border-white/20 w-full max-w-xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl p-6 text-white shadow-2xl animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">Banco de Dados & Nuvem</h2>
              <p className="text-xs text-slate-400">Sincronização entre este ambiente e o app publicado</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diagnóstico da Conexão */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Status do Firebase Firestore</span>
            </div>
            <button
              onClick={checkConnection}
              disabled={checking}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors bg-white/5 px-2.5 py-1 rounded-lg border border-white/10"
            >
              <RefreshCw className={`w-3 h-3 ${checking ? "animate-spin text-primary" : ""}`} />
              Testar Conexão
            </button>
          </div>

          {cloudStatus === "connected" && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-300 text-xs font-medium">
              <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span>Conectado com sucesso ao Firestore! As alterações são salvas na nuvem e refletem no app publicado.</span>
            </div>
          )}

          {cloudStatus === "permission_denied" && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>Permissão Negada no Firestore (Regras de Segurança)</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Neste ambiente de desenvolvimento, seus dados foram salvos no <b>LocalStorage</b> deste navegador.
                Porém, como as regras do Firebase bloquearam a gravação na nuvem, o app publicado (deploy) não consegue acessar essas alterações.
              </p>
            </div>
          )}

          {cloudStatus === "error" && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Dados Locais Atuais */}
          <div className="pt-2 border-t border-white/5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Dados salvos atualmente neste ambiente:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 text-center">
                <div className="text-lg font-black text-white">{counts.reservations}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Reservas</div>
              </div>
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 text-center">
                <div className="text-lg font-black text-white">{counts.services}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Serviços</div>
              </div>
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 text-center">
                <div className="text-lg font-black text-white">{counts.expenses}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Despesas</div>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback de Sincronização / Importação */}
        {syncSuccess && (
          <div className="p-3.5 mb-4 rounded-2xl bg-green-500/20 border border-green-500/40 text-green-300 text-xs flex items-start gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-green-400 mt-0.5" />
            <div>
              <p className="font-bold text-green-200">Sincronização Concluída!</p>
              <p className="mt-0.5 leading-relaxed">{syncSuccess}</p>
            </div>
          </div>
        )}

        {importSuccess && (
          <div className="p-3.5 mb-4 rounded-2xl bg-blue-500/20 border border-blue-500/40 text-blue-300 text-xs flex items-start gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-blue-400 mt-0.5" />
            <div>
              <p className="font-bold text-blue-200">Backup Carregado!</p>
              <p className="mt-0.5 leading-relaxed">{importSuccess}</p>
            </div>
          </div>
        )}

        {/* Ações Principais */}
        <div className="space-y-3 mb-6">
          <button
            onClick={handleSyncToCloud}
            disabled={syncing}
            className="w-full py-3.5 px-4 bg-primary hover:bg-primary/90 active:scale-[0.98] text-white font-bold rounded-2xl shadow-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-50"
          >
            {syncing ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Enviando Dados para a Nuvem...</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                <span>Enviar Dados deste Ambiente para o Firebase (Nuvem)</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleExportBackup}
              className="py-3 px-3 bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white text-xs font-bold rounded-xl border border-white/10 flex items-center justify-center gap-2 transition-all"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Exportar Backup (JSON)</span>
            </button>

            <label className="py-3 px-3 bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white text-xs font-bold rounded-xl border border-white/10 flex items-center justify-center gap-2 transition-all cursor-pointer">
              <FileJson className="w-4 h-4 text-sky-400" />
              <span>{importing ? "Importando..." : "Importar Backup (JSON)"}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportFile}
                disabled={importing}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Passo a Passo para Liberar Regras no Firebase */}
        <div className="border border-white/10 bg-black/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wide">
              <Info className="w-4 h-4" />
              <span>Como Liberar o Firestore no Firebase Console</span>
            </div>
            <a
              href="https://console.firebase.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[11px] text-primary hover:underline font-bold"
            >
              Abrir Console <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              Acesse <b>console.firebase.google.com</b> e selecione o projeto <b>gestor-de-reservas-final</b>.
            </li>
            <li>
              No menu lateral esquerdo, clique em <b>Firestore Database</b>.
            </li>
            <li>
              Clique na aba <b>Rules (Regras)</b> no topo da página.
            </li>
            <li>
              Cole o código de regras abaixo e clique em <b>Publicar (Publish)</b>:
            </li>
          </ol>

          <div className="relative bg-slate-950 p-3 rounded-xl border border-white/10 font-mono text-[11px] text-emerald-400 overflow-x-auto">
            <button
              onClick={handleCopyRules}
              className="absolute top-2 right-2 px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-white font-sans text-[10px] font-bold flex items-center gap-1 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-green-400" /> Copiado!
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copiar Regras
                </>
              )}
            </button>
            <pre>{FIRESTORE_RULES_CODE}</pre>
          </div>

          <p className="text-[11px] text-slate-400 italic">
            💡 Dica: Após publicar no Firebase Console, volte a esta tela e clique em <b>"Enviar Dados deste Ambiente para o Firebase"</b>.
          </p>
        </div>
      </div>
    </div>
  );
};
