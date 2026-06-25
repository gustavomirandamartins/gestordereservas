import React from "react";
import { Reservation, Service, ApartmentId, ServiceType } from "../types";
import {
  X,
  Calendar,
  Clock,
  Edit2,
  Package,
  SprayCan,
  WavesLadder,
  Wrench,
  Building,
  PlusCircle,
} from "lucide-react";
import { getCostaEspanaLinen } from "../services/linen";

interface ModalDayDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  reservations: Reservation[];
  services: Service[];
  onEditReservation: (res: Reservation) => void;
  onEditService: (serv: Service) => void;
  filterApartmentId?: ApartmentId | "all";
  isManager?: boolean;
  onAddService: (type: ServiceType, apt?: ApartmentId, date?: Date) => void;
  onAddReservation: (apt: ApartmentId, date?: Date) => void;
  highlight?: "current" | "upcoming" | null;
}

const ModalDayDetails: React.FC<ModalDayDetailsProps> = ({
  isOpen,
  onClose,
  date,
  reservations,
  services,
  onEditReservation,
  onEditService,
  filterApartmentId,
  isManager,
  onAddService,
  onAddReservation,
  highlight,
}) => {
  if (!isOpen || !date) return null;

  const dayReservations = reservations.filter((r) => {
    if (
      filterApartmentId &&
      filterApartmentId !== "all" &&
      r.apartmentId !== filterApartmentId
    )
      return false;
    const d = new Date(date);
    const start = new Date(r.checkIn);
    const end = new Date(r.checkOut);
    d.setHours(0, 0, 0, 0);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return d >= start && d <= end;
  });

  const dayServices = services.filter((s) => {
    if (
      filterApartmentId &&
      filterApartmentId !== "all" &&
      s.apartmentId !== filterApartmentId
    )
      return false;
    const sDate = new Date(s.date);
    const d = new Date(date);
    return (
      sDate.getDate() === d.getDate() &&
      sDate.getMonth() === d.getMonth() &&
      sDate.getFullYear() === d.getFullYear()
    );
  });

  const isEmpty = dayReservations.length === 0 && dayServices.length === 0;

  const getServiceStyles = (type: ServiceType) => {
    switch (type) {
      case ServiceType.CLEANING:
        return "bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 text-amber-300";
      case ServiceType.POOL:
        return "bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20 text-blue-300";
      default:
        return "bg-slate-800/50 border-slate-700 hover:bg-slate-700 text-slate-300";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-[2.5rem] shadow-2xl p-6 animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-4">
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10"
          >
            <X className="w-6 h-6 text-slate-400" />
          </button>
          <div className="text-center">
            {highlight && (
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 inline-block ${highlight === "current" ? "bg-green-500/20 text-green-400" : "bg-blue-500/20 text-blue-400"}`}
              >
                {highlight === "current" ? "Reserva Atual" : "Próxima Reserva"}
              </span>
            )}
            <h2 className="text-lg font-extrabold text-white">
              {date.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
              })}
            </h2>
          </div>
          <div className="w-10"></div>
        </div>

        {isEmpty ? (
          <div className="py-8 text-center">
            <Calendar className="w-12 h-12 text-slate-500 mx-auto mb-2" />
            <p className="text-slate-400 font-medium">
              Nenhum evento neste dia.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto no-scrollbar">
            {dayReservations.map((res) => {
              const nights = Math.ceil(
                Math.abs(
                  new Date(res.checkOut).getTime() -
                    new Date(res.checkIn).getTime(),
                ) /
                  (1000 * 60 * 60 * 24),
              );
              const linen =
                res.apartmentId === ApartmentId.COSTA
                  ? getCostaEspanaLinen(res.guests, nights)
                  : [];

              return (
                <div
                  key={res.id}
                  className={`p-4 rounded-2xl border flex flex-col gap-3 transition-all ${res.apartmentId === ApartmentId.COSTA ? "bg-slate-800/80 border-slate-700" : "bg-slate-800/80 border-slate-700"}`}
                >
                  <div
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => onEditReservation(res)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${res.apartmentId === ApartmentId.COSTA ? "text-red-400" : "text-green-400"}`}
                        >
                          {res.apartmentId === ApartmentId.COSTA
                            ? "Costa España"
                            : "Praia do Forte"}
                        </span>
                        <span className="text-[9px] font-bold bg-white/10 px-2 py-0.5 rounded text-slate-300 border border-white/10">
                          {res.platform}
                        </span>
                      </div>
                      <p className="font-bold text-white">{res.guestName}</p>
                      <div className="flex flex-col gap-1 mt-1 text-[11px] text-slate-400 font-medium">
                        <div className="flex items-center gap-1.5">
                          <span className="w-10 uppercase text-[9px]">
                            Entrada:
                          </span>
                          <span className="flex items-center gap-1 font-bold text-slate-300">
                            {new Date(res.checkIn).toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                            })}
                            <Clock className="w-3 h-3 opacity-60" />{" "}
                            {res.checkInTime}h
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-10 uppercase text-[9px]">
                            Saída:
                          </span>
                          <span className="flex items-center gap-1 font-bold text-slate-300">
                            {new Date(res.checkOut).toLocaleDateString(
                              "pt-BR",
                              { day: "2-digit", month: "2-digit" },
                            )}
                            <Clock className="w-3 h-3 opacity-60" />{" "}
                            {res.checkOutTime}h
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white/10 p-2 rounded-full shadow-sm ml-2 self-start">
                      <Edit2 className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>

                  {linen.length > 0 && (
                    <div className="bg-white/5 p-3 rounded-xl border border-red-500/20 mt-1">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-red-400 mb-2">
                        <Package className="w-3 h-3" /> Roupas de Cama
                        Necessárias
                      </div>
                      <ul className="grid grid-cols-1 gap-1">
                        {linen.map((item, idx) => (
                          <li
                            key={idx}
                            className="text-[10px] font-medium text-slate-300 flex items-center gap-1.5"
                          >
                            <span className="w-1 h-1 rounded-full bg-red-400"></span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}

            {dayServices.map((serv) => {
              const styles = getServiceStyles(serv.type);
              return (
                <div
                  key={serv.id}
                  onClick={() => onEditService(serv)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all active:scale-95 flex items-center justify-between ${styles}`}
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                      Serviço • {serv.type}
                    </span>
                    <p className="font-bold text-white leading-tight">
                      {serv.description}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded text-white ${serv.apartmentId === ApartmentId.COSTA ? "bg-red-500" : "bg-green-500"}`}
                      >
                        {serv.apartmentId === ApartmentId.COSTA
                          ? "COSTA"
                          : "FORTE"}
                      </span>
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {serv.time}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white/10 p-2 rounded-full shadow-sm">
                    <Edit2 className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center mb-1">
            Ações Rápidas
          </p>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => {
                onClose();
                onAddService(
                  ServiceType.CLEANING,
                  filterApartmentId !== "all" ? filterApartmentId : undefined,
                  date,
                );
              }}
              className="p-3 rounded-full bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-all shadow-sm"
            >
              <SprayCan className="w-5 h-5" />
            </button>
            {(!filterApartmentId ||
              filterApartmentId === "all" ||
              filterApartmentId === ApartmentId.COSTA) && (
              <button
                onClick={() => {
                  onClose();
                  onAddService(ServiceType.POOL, ApartmentId.COSTA, date);
                }}
                className="p-3 rounded-full bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 transition-all shadow-sm"
              >
                <WavesLadder className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                onAddService(
                  ServiceType.MAINTENANCE,
                  filterApartmentId !== "all" ? filterApartmentId : undefined,
                  date,
                );
              }}
              className="p-3 rounded-full bg-slate-700/50 text-slate-300 hover:bg-slate-700 transition-all shadow-sm"
            >
              <Wrench className="w-5 h-5" />
            </button>
            {isManager && (
              <button
                onClick={() => {
                  onClose();
                  onAddReservation(
                    filterApartmentId !== "all"
                      ? (filterApartmentId as ApartmentId)
                      : ApartmentId.COSTA,
                    date,
                  );
                }}
                className="p-3 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-all shadow-sm relative"
              >
                <Building className="w-5 h-5" />
                <PlusCircle className="w-3 h-3 absolute -bottom-0.5 -right-0.5 text-white bg-slate-900 rounded-full" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalDayDetails;
