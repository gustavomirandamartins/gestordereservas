import React, { useState, useEffect, useMemo } from "react";
import { ApartmentId, Platform, Reservation } from "../types";
import { PlatformBadge, PlatformContent } from "./PlatformBrand";
import {
  X,
  User,
  DollarSign,
  Users,
  Check,
  Trash2,
  Clock,
  Package,
} from "lucide-react";
import { getCostaEspanaLinen } from "../services/linen";

interface ModalReservationProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (res: Omit<Reservation, "id">) => void;
  onDelete?: (id: string) => void;
  defaultApartment?: ApartmentId;
  defaultDate?: Date;
  initialData?: Reservation | null;
}

const ModalReservation: React.FC<ModalReservationProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  defaultApartment,
  defaultDate,
  initialData,
}) => {
  const [apartmentId, setApartmentId] = useState<ApartmentId>(
    defaultApartment || ApartmentId.COSTA,
  );
  const [platform, setPlatform] = useState<Platform>(Platform.AIRBNB);
  const [guestName, setGuestName] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkInTime, setCheckInTime] = useState("14:00");
  const [checkOut, setCheckOut] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("11:00");
  const [guests, setGuests] = useState(2);
  const [price, setPrice] = useState("");

  const getLocalDateString = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    if (isOpen && initialData) {
      setApartmentId(initialData.apartmentId);
      setPlatform(initialData.platform);
      setGuestName(initialData.guestName);
      setCheckIn(getLocalDateString(new Date(initialData.checkIn)));
      setCheckInTime(initialData.checkInTime || "14:00");
      setCheckOut(getLocalDateString(new Date(initialData.checkOut)));
      setCheckOutTime(initialData.checkOutTime || "11:00");
      setGuests(initialData.guests);
      setPrice(
        initialData.price
          ? initialData.price.toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : "",
      );
    } else if (isOpen && !initialData) {
      setApartmentId(defaultApartment || ApartmentId.COSTA);
      setPlatform(Platform.AIRBNB);
      setGuestName("");
      setCheckIn(defaultDate ? getLocalDateString(defaultDate) : "");
      setCheckInTime("14:00");
      setCheckOut("");
      setCheckOutTime("11:00");
      setGuests(2);
      setPrice("");
    }
  }, [isOpen, initialData, defaultApartment, defaultDate]);

  // Garante que se trocar para Costa España, o número de hóspedes não exceda 4
  useEffect(() => {
    if (apartmentId === ApartmentId.COSTA && guests > 4) {
      setGuests(4);
    }
  }, [apartmentId]);

  const linenList = useMemo(() => {
    if (apartmentId !== ApartmentId.COSTA || !checkIn || !checkOut) return [];
    const date1 = new Date(checkIn + "T00:00:00");
    const date2 = new Date(checkOut + "T00:00:00");
    const diff = Math.abs(date2.getTime() - date1.getTime());
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return getCostaEspanaLinen(guests, nights);
  }, [apartmentId, checkIn, checkOut, guests]);

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const numericValue = val.replace(/\D/g, "");
    if (!numericValue) {
      setPrice("");
      return;
    }
    const num = parseFloat(numericValue) / 100;
    setPrice(
      num.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    );
  };

  const handleCheckInChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newCheckIn = e.target.value;
    setCheckIn(newCheckIn);

    if (newCheckIn) {
      const checkInDate = new Date(newCheckIn + "T00:00:00");

      if (!checkOut || new Date(checkOut + "T00:00:00") <= checkInDate) {
        const nextDay = new Date(checkInDate);
        nextDay.setDate(nextDay.getDate() + 1);
        setCheckOut(getLocalDateString(nextDay));
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNumber = price
      ? parseFloat(price.replace(/\./g, "").replace(",", "."))
      : 0;

    onSave({
      apartmentId,
      platform,
      guestName,
      checkIn: new Date(checkIn + "T00:00:00"),
      checkInTime,
      checkOut: new Date(checkOut + "T00:00:00"),
      checkOutTime,
      guests,
      price: priceNumber,
    });
    onClose();
  };

  const maxGuests = apartmentId === ApartmentId.FORTE ? 8 : 4;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-[2.5rem] shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10"
          >
            <X className="w-6 h-6 text-slate-400" />
          </button>
          <h2 className="text-xl font-extrabold text-white">
            {initialData ? "Editar Reserva" : "Nova Reserva"}
          </h2>
          {initialData && onDelete ? (
            <button
              onClick={() => onDelete(initialData.id)}
              className="p-2 rounded-full hover:bg-red-500/10 text-red-500"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-10"></div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 pb-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Unidade
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setApartmentId(ApartmentId.COSTA)}
                className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all ${apartmentId === ApartmentId.COSTA ? "bg-primary text-white shadow-lg" : "bg-white/5 text-slate-300 border border-white/10"}`}
              >
                Costa España
              </button>
              <button
                type="button"
                onClick={() => setApartmentId(ApartmentId.FORTE)}
                className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all ${apartmentId === ApartmentId.FORTE ? "bg-green-500 text-white shadow-lg" : "bg-white/5 text-slate-300 border border-white/10"}`}
              >
                Praia do Forte
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Plataforma
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.values(Platform).map((p) => {
                const isSelected = platform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`h-11 px-2 rounded-2xl transition-all flex items-center justify-center border w-full overflow-hidden ${
                      isSelected
                        ? "bg-white/15 border-sky-400 ring-2 ring-sky-400/50 shadow-lg"
                        : "bg-white/5 border-white/10 hover:bg-white/10 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <PlatformContent platform={p} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
              Hóspede Principal
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                required
                placeholder="Nome do hóspede"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="glass-input w-full rounded-2xl py-3.5 pl-12 pr-4 text-sm font-bold text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                  Check-in
                </label>
                <input
                  type="date"
                  required
                  value={checkIn}
                  onChange={handleCheckInChange}
                  className="glass-input w-full rounded-2xl py-3 px-3 text-sm font-bold text-white [color-scheme:dark]"
                />
              </div>
              <div className="w-28">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                  Hora
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                  <select
                    required
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="glass-input w-full rounded-2xl py-3 pl-8 pr-2 text-sm font-bold text-white [color-scheme:dark] appearance-none"
                  >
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

            <div className="grid grid-cols-2 gap-3">
              <div className="flex-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                  Check-out
                </label>
                <input
                  type="date"
                  required
                  value={checkOut}
                  min={checkIn}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="glass-input w-full rounded-2xl py-3 px-3 text-sm font-bold text-white [color-scheme:dark]"
                />
              </div>
              <div className="w-28">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                  Hora
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                  <select
                    required
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="glass-input w-full rounded-2xl py-3 pl-8 pr-2 text-sm font-bold text-white [color-scheme:dark] appearance-none"
                  >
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Hóspedes (Max: {maxGuests})
              </label>
              <div className="relative">
                <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  min="1"
                  max={maxGuests}
                  value={guests}
                  onChange={(e) => setGuests(parseInt(e.target.value))}
                  className="glass-input w-full rounded-2xl py-3 pl-10 pr-2 text-sm font-bold text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Valor (R$)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                <input
                  type="text"
                  placeholder="0,00"
                  value={price}
                  onChange={handlePriceChange}
                  className="glass-input w-full rounded-2xl py-3 pl-10 pr-2 text-sm font-bold text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          {linenList.length > 0 && (
            <div className="bg-red-500/10 p-4 rounded-3xl border border-red-500/20 mt-2">
              <div className="flex items-center gap-2 text-xs font-black uppercase text-red-400 mb-3">
                <Package className="w-4 h-4" /> Enxoval Automático
              </div>
              <ul className="grid grid-cols-1 gap-1.5">
                {linenList.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-[11px] font-semibold text-slate-300 flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="submit"
            className="mt-6 w-full bg-gradient-to-r from-blue-500 to-primary hover:opacity-90 text-white py-4 rounded-2xl text-lg font-extrabold shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            {initialData ? "Atualizar Reserva" : "Concluir Reserva"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ModalReservation;
