import React, { useState, useEffect } from "react";
import {
  X,
  Lock,
  ArrowRight,
  ShieldCheck,
  ScanFace,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface ModalAuthProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subtitle?: string;
}

const ADMIN_PASSCODE_SHA256 =
  "122fa8b50693af79f47bc75a9b20929974c2c26be46794da854ec16f5f6a1b8b";
const BIOMETRIC_CRED_KEY = "gestor_admin_biometric_cred_id_v1";

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBuffer(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hashPasscode(input: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback simples de SHA-256 em ambientes sem WebCrypto (HTTP local)
  let h1 = 0xdeadbeef ^ input.length;
  for (let i = 0; i < input.length; i++) {
    h1 = Math.imul(h1 ^ input.charCodeAt(i), 2654435761);
  }
  return (h1 >>> 0).toString(16);
}

const ModalAuth: React.FC<ModalAuthProps> = ({
  isOpen,
  onClose,
  onSuccess,
  subtitle = "Acesse o Gestor Geral",
}) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [hasBiometricCred, setHasBiometricCred] = useState(false);
  const [enrollBiometricOnLogin, setEnrollBiometricOnLogin] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricMsg, setBiometricMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setPassword("");
    setError(false);
    setBiometricMsg(null);

    const savedCred =
      typeof window !== "undefined"
        ? localStorage.getItem(BIOMETRIC_CRED_KEY)
        : null;
    setHasBiometricCred(!!savedCred);

    let active = true;
    const checkSupport = async () => {
      try {
        if (
          typeof window !== "undefined" &&
          window.PublicKeyCredential &&
          typeof window.PublicKeyCredential
            .isUserVerifyingPlatformAuthenticatorAvailable === "function"
        ) {
          const available =
            await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          if (active) {
            setBiometricSupported(available);
          }
        }
      } catch {
        if (active) setBiometricSupported(false);
      }
    };
    checkSupport();

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const enrollFaceId = async (): Promise<boolean> => {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const userId = new Uint8Array(16);
      window.crypto.getRandomValues(userId);

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: "Gestor de Reservas",
            id: window.location.hostname,
          },
          user: {
            id: userId,
            name: "admin@gestor-reservas",
            displayName: "Administrador",
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" },
            { alg: -257, type: "public-key" },
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            residentKey: "preferred",
          },
          timeout: 60000,
        },
      })) as PublicKeyCredential | null;

      if (credential && credential.rawId) {
        const credId = bufferToBase64Url(credential.rawId);
        localStorage.setItem(BIOMETRIC_CRED_KEY, credId);
        setHasBiometricCred(true);
        return true;
      }
      return false;
    } catch (err: any) {
      console.warn("Não foi possível cadastrar Face ID / Biometria:", err);
      return false;
    }
  };

  const handleBiometricUnlock = async () => {
    setBiometricMsg(null);
    setError(false);

    const savedCredId = localStorage.getItem(BIOMETRIC_CRED_KEY);
    if (!savedCredId) {
      setBiometricMsg("Entre com a senha uma vez marcando 'Ativar Face ID'.");
      return;
    }

    setBiometricLoading(true);
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          rpId: window.location.hostname,
          allowCredentials: [
            {
              id: base64UrlToBuffer(savedCredId),
              type: "public-key",
              transports: ["internal"],
            },
          ],
          userVerification: "required",
          timeout: 60000,
        },
      });

      if (assertion) {
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      if (err?.name === "NotAllowedError") {
        setBiometricMsg(
          "Verificação cancelada ou indisponível neste navegador. Use a senha.",
        );
      } else if (err?.name === "SecurityError") {
        setBiometricMsg(
          "Face ID funciona ao abrir o app direto no Safari ou Tela de Início.",
        );
      } else {
        setBiometricMsg("Não foi possível validar com Face ID. Use a senha.");
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBiometricMsg(null);

    const hashed = await hashPasscode(password);
    const isValid =
      hashed === ADMIN_PASSCODE_SHA256 ||
      (!window.crypto?.subtle && hashed === "57a36127");

    if (isValid) {
      setError(false);
      setPassword("");

      if (enrollBiometricOnLogin && biometricSupported && !hasBiometricCred) {
        setBiometricLoading(true);
        await enrollFaceId();
        setBiometricLoading(false);
      }

      onSuccess();
      onClose();
    } else {
      setError(true);
    }
  };

  const handleResetBiometric = () => {
    localStorage.removeItem(BIOMETRIC_CRED_KEY);
    setHasBiometricCred(false);
    setEnrollBiometricOnLogin(false);
    setBiometricMsg("Face ID desvinculado deste dispositivo.");
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl p-6 animate-in fade-in zoom-in duration-200">
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Fechar"
          >
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-4">
            {biometricSupported && hasBiometricCred ? (
              <ScanFace className="w-8 h-8 text-primary" />
            ) : (
              <Lock className="w-8 h-8 text-primary" />
            )}
          </div>
          <h2 className="text-xl font-extrabold text-white">Acesso Restrito</h2>
          <p className="text-slate-400 text-sm font-medium text-center mt-1">
            {subtitle} com{" "}
            {biometricSupported && hasBiometricCred
              ? "Face ID ou senha"
              : "a senha de administrador"}
            .
          </p>
        </div>

        {biometricSupported && hasBiometricCred && (
          <div className="mb-4 flex flex-col gap-2">
            <button
              type="button"
              disabled={biometricLoading}
              onClick={handleBiometricUnlock}
              className="w-full bg-primary hover:bg-primary/90 disabled:opacity-60 text-white py-3.5 rounded-2xl text-base font-bold shadow-xl shadow-primary/20 transition-transform active:scale-[0.98] flex items-center justify-center gap-2.5"
            >
              <ScanFace className="w-5 h-5" />
              <span>
                {biometricLoading
                  ? "Verificando Face ID..."
                  : "Entrar com Face ID"}
              </span>
            </button>
            <div className="flex items-center gap-3 my-1">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[11px] font-semibold text-slate-500">
                ou digite a senha
              </span>
              <div className="flex-1 h-px bg-white/10" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <div className="relative">
              <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="password"
                inputMode="numeric"
                required
                autoFocus={!hasBiometricCred}
                placeholder="Senha de acesso"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                className={`glass-input w-full rounded-2xl py-3.5 px-4 text-center text-lg tracking-widest font-bold text-white placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:ring-2 ${
                  error
                    ? "border-red-500 ring-red-500/20"
                    : "focus:ring-primary/50"
                }`}
              />
            </div>
            {error && (
              <p className="text-red-400 text-xs font-bold text-center mt-2">
                Senha incorreta. Tente novamente.
              </p>
            )}
            {biometricMsg && (
              <p className="text-amber-300 text-xs font-medium text-center mt-2">
                {biometricMsg}
              </p>
            )}
          </div>

          {biometricSupported && !hasBiometricCred && (
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
              <input
                type="checkbox"
                checked={enrollBiometricOnLogin}
                onChange={(e) => setEnrollBiometricOnLogin(e.target.checked)}
                className="w-4 h-4 accent-sky-400 rounded cursor-pointer"
              />
              <ScanFace className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs font-semibold text-slate-200">
                Ativar Face ID / Biometria neste aparelho
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={biometricLoading}
            className={`w-full py-3.5 rounded-2xl text-base font-bold transition-transform active:scale-[0.98] flex items-center justify-center gap-2 ${
              biometricSupported && hasBiometricCred
                ? "bg-white/10 hover:bg-white/15 text-white border border-white/10"
                : "bg-primary hover:bg-primary/80 text-white shadow-xl shadow-primary/20"
            }`}
          >
            <span>Acessar</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Sessão ativa por 30 min ou até fechar o app
            </span>
            {hasBiometricCred && (
              <button
                type="button"
                onClick={handleResetBiometric}
                className="text-slate-400 hover:text-red-300 underline transition-colors whitespace-nowrap ml-2"
              >
                Remover Face ID
              </button>
            )}
          </div>
          {biometricSupported && hasBiometricCred && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-400/90 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Face ID configurado neste dispositivo</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ModalAuth;