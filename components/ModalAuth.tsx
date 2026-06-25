import React, { useState } from 'react';
import { X, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

interface ModalAuthProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ModalAuth: React.FC<ModalAuthProps> = ({ isOpen, onClose, onSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '300814') {
      setError(false);
      setPassword('');
      onSuccess();
      onClose();
    } else {
      setError(true);
      // Shake effect logic could go here, for now simpler error state
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-[2.5rem] shadow-2xl p-6 animate-in fade-in zoom-in duration-200">
        
        <div className="flex justify-end mb-2">
           <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10">
             <X className="w-6 h-6 text-slate-400" />
           </button>
        </div>

        <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-extrabold text-white">Acesso Restrito</h2>
            <p className="text-slate-400 text-sm font-medium text-center mt-1">
                Digite a senha de administrador para acessar o Gestor Geral.
            </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
           <div>
              <div className="relative">
                 <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                 <input 
                   type="password" 
                   required
                   autoFocus
                   placeholder="Senha de acesso"
                   value={password}
                   onChange={(e) => {
                       setPassword(e.target.value);
                       setError(false);
                   }}
                   className={`glass-input w-full rounded-2xl py-3.5 px-4 text-center text-lg tracking-widest font-bold text-white placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:ring-2 ${error ? 'border-red-500 ring-red-500/20' : 'focus:ring-primary/50'}`}
                 />
              </div>
              {error && (
                  <p className="text-red-400 text-xs font-bold text-center mt-2 animate-pulse">
                      Senha incorreta. Tente novamente.
                  </p>
              )}
           </div>

           <button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary/80 text-white py-4 rounded-2xl text-lg font-bold shadow-xl shadow-primary/20 transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
           >
              <span>Acessar</span>
              <ArrowRight className="w-5 h-5" />
           </button>
        </form>
      </div>
    </div>
  );
};

export default ModalAuth;