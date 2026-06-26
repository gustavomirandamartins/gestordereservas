import React, { useState, useEffect } from "react";
import { ApartmentId, Service, ServiceType } from "../types";
import { X, Calendar, Clock, Check, Trash2 } from "lucide-react";

interface ModalServiceProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (service: Omit<Service, "id" | "completed">) => void;
  onDelete?: (id: string) => void;
  defaultApartment?: ApartmentId;
  defaultType?: ServiceType;
  defaultDate?: Date;
  fixedContext?: boolean;
  initialData?: Service | null;
}

const ModalService: React.FC<ModalServiceProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  defaultApartment,
  defaultType,
  defaultDate,
  fixedContext,
  initialData,
}) => {
  const [apartmentId, setApartmentId] = useState<ApartmentId>(
    defaultApartment || ApartmentId.COSTA,
  );
  const [type, setType] = useState<ServiceType>(
    defaultType || ServiceType.CLEANING,
  );
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const getLocalDateString = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    if (isOpen && initialData) {
      setApartmentId(initialData.apartmentId);
      setType(initialData.type);
      setDescription(initialData.description);
      setDate(getLocalDateString(new Date(initialData.date)));
      setTime(initialData.time || "");
    } else if (isOpen && !initialData) {
      setApartmentId(defaultApartment || ApartmentId.COSTA);
      setType(defaultType || ServiceType.CLEANING);
      setDescription("");
      setDate(defaultDate ? getLocalDateString(defaultDate) : "");
      setTime("");
    }
  }, [isOpen, initialData, defaultApartment, defaultType, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      apartmentId,
      type,
      description,
      date: new Date(date + "T00:00:00"),
      time,
    });
    onClose();
  };

  const isTimeOptional =
    type === ServiceType.CLEANING ||
    type === ServiceType.POOL ||
    type === ServiceType.MAINTENANCE;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-[2.5rem] shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10"
          >
            <X className="w-6 h-6 text-slate-400" />
          </button>
          <h2 className="text-xl font-extrabold text-white">
            {initialData ? "Editar Serviço" : "Adicionar Serviço"}
          </h2>
          {initialData && onDelete ? (
            <button
              onClick={() => onDelete(initialData.id)}
              className="p-2 rounded-full hover:bg-red-500/10 text-red-400"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-10"></div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Unidade
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={fixedContext}
                onClick={() => setApartmentId(ApartmentId.COSTA)}
                className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all ${apartmentId === ApartmentId.COSTA ? "bg-primary text-white shadow-lg" : "bg-white/5 text-slate-300 border border-white/10"} ${fixedContext && apartmentId !== ApartmentId.COSTA ? "opacity-30 cursor-not-allowed" : ""}`}
              >
                Costa España
              </button>
              <button
                type="button"
                disabled={fixedContext}
                onClick={() => setApartmentId(ApartmentId.FORTE)}
                className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all ${apartmentId === ApartmentId.FORTE ? "bg-green-500 text-white shadow-lg" : "bg-white/5 text-slate-300 border border-white/10"} ${fixedContext && apartmentId !== ApartmentId.FORTE ? "opacity-30 cursor-not-allowed" : ""}`}
              >
                Praia do Forte
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Tipo
            </label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {Object.values(ServiceType).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={fixedContext}
                  onClick={() => setType(t)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${type === t ? "bg-slate-700 text-white" : "bg-white/5 text-slate-300 border border-white/10"} ${fixedContext && type !== t ? "opacity-30 cursor-not-allowed hidden" : ""}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Detalhes
            </label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Limpeza completa..."
              className="glass-input w-full rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none h-24 text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Data
              </label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="glass-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-sm font-bold text-white placeholder:text-slate-500 [color-scheme:dark]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Horário{" "}
                {isTimeOptional && (
                  <span className="text-slate-500 font-normal lowercase">
                    (Opcional)
                  </span>
                )}
              </label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                <select
                  required={!isTimeOptional}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="glass-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-sm font-bold text-white placeholder:text-slate-500 [color-scheme:dark] appearance-none"
                >
                  {isTimeOptional && (
                    <option value="" className="text-slate-900">
                      Não definido
                    </option>
                  )}
                  {Array.from({ length: 24 }).map((_, i) => (
                    <option
                      key={i}
                      value={`${i.toString().padStart(2, "0")}:00`}
                      className="text-slate-900"
                    >
                      {i.toString().padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="mt-4 w-full bg-primary hover:bg-[#0ea5d6] text-white py-4 rounded-2xl text-lg font-extrabold shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            {initialData ? "Atualizar" : "Salvar Serviço"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ModalService;
