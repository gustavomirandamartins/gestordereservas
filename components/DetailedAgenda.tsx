import React, { useState } from "react";
import { ApartmentId, Reservation, Service, ServiceType } from "../types";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Users,
  CheckCircle2,
  Home,
  Droplets,
  Wrench,
  Calendar as CalendarIcon,
  X,
  Edit2,
} from "lucide-react";
import { formatCurrency } from "../utils/format";

interface DetailedAgendaProps {
  apartmentId?: ApartmentId | "all";
  reservations: Reservation[];
  services: Service[];
  onClose?: () => void;
  hidePrice?: boolean;
  onEditReservation?: (res: Reservation) => void;
  onEditService?: (serv: Service) => void;
}

const DetailedAgenda: React.FC<DetailedAgendaProps> = ({
  apartmentId,
  reservations,
  services,
  onClose,
  hidePrice,
  onEditReservation,
  onEditService,
}) => {
  const [viewDate, setViewDate] = useState(new Date());

  const currentMonthName = viewDate.toLocaleString("pt-BR", { month: "long" });
  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const days = Array.from(
    { length: daysInMonth },
    (_, i) => new Date(currentYear, currentMonth, i + 1),
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear()
    );
  };

  const getDayContent = (day: Date) => {
    // Filter Reservations relevant to this day
    const dayReservations = reservations.filter((r) => {
      if (apartmentId !== "all" && r.apartmentId !== apartmentId) return false;

      const start = new Date(r.checkIn);
      const end = new Date(r.checkOut);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      const current = new Date(day);
      current.setHours(0, 0, 0, 0);

      return current >= start && current <= end;
    });

    // Filter Services for this day
    const dayServices = services.filter((s) => {
      if (apartmentId !== "all" && s.apartmentId !== apartmentId) return false;
      return isSameDay(new Date(s.date), day);
    });

    return { dayReservations, dayServices };
  };

  const getServiceIcon = (type: ServiceType) => {
    switch (type) {
      case ServiceType.CLEANING:
        return <Home className="w-3 h-3" />;
      case ServiceType.POOL:
        return <Droplets className="w-3 h-3" />;
      case ServiceType.MAINTENANCE:
        return <Wrench className="w-3 h-3" />;
      default:
        return <CheckCircle2 className="w-3 h-3" />;
    }
  };

  const getServiceColor = (type: ServiceType) => {
    switch (type) {
      case ServiceType.CLEANING:
        return "bg-amber-500/20 text-amber-300 border-amber-500/30";
      case ServiceType.POOL:
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case ServiceType.MAINTENANCE:
        return "bg-slate-500/20 text-slate-300 border-slate-500/30";
      default:
        return "bg-slate-800/50 text-slate-300 border-slate-700";
    }
  };

  return (
    <div className="w-full">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-white/40 backdrop-blur-md border-b border-white/20 p-4 flex items-center justify-between rounded-t-[2.5rem]">
        <button
          onClick={handlePrevMonth}
          className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="text-center">
          <h3 className="text-xl font-black text-white capitalize drop-shadow-sm">
            {currentMonthName} {currentYear}
          </h3>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleNextMonth}
            className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {days.map((day, idx) => {
          const { dayReservations, dayServices } = getDayContent(day);
          const isToday = isSameDay(day, new Date());
          const hasContent =
            dayReservations.length > 0 || dayServices.length > 0;

          return (
            <div
              key={idx}
              className={`relative flex gap-4 ${isToday ? "bg-white/40" : "bg-white/10"} rounded-xl p-3 transition-colors border border-white/10`}
            >
              {/* Date Column */}
              <div className="flex flex-col items-center min-w-[3.5rem] pt-1">
                <span className="text-[10px] font-bold uppercase text-white/60">
                  {day
                    .toLocaleDateString("pt-BR", { weekday: "short" })
                    .slice(0, 3)}
                </span>
                <span
                  className={`text-2xl font-black ${isToday ? "text-primary" : "text-white"}`}
                >
                  {day.getDate()}
                </span>
              </div>

              {/* Content Column */}
              <div className="flex-1 space-y-2 pb-1 min-h-[3rem] flex flex-col justify-center">
                {!hasContent && (
                  <span className="text-[10px] text-white/30 font-bold uppercase italic tracking-wider">
                    Sem agendamentos
                  </span>
                )}

                {/* Reservations */}
                {dayReservations.map((res) => {
                  const isCheckIn = isSameDay(new Date(res.checkIn), day);
                  const isCheckOut = isSameDay(new Date(res.checkOut), day);
                  const isCosta = res.apartmentId === ApartmentId.COSTA;

                  // Verifica se é a reserva atual
                  const rStart = new Date(res.checkIn);
                  rStart.setHours(0, 0, 0, 0);
                  const rEnd = new Date(res.checkOut);
                  rEnd.setHours(0, 0, 0, 0);
                  const isCurrentRes = today >= rStart && today <= rEnd;

                  return (
                    <div
                      key={res.id}
                      className={`rounded-xl p-3 border-l-4 shadow-sm relative group ${isCosta ? "bg-slate-800/80 border-l-red-500" : "bg-slate-800/80 border-l-green-500"} ${isCurrentRes ? "ring-2 ring-white" : ""}`}
                    >
                      {onEditReservation && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditReservation(res);
                          }}
                          className="absolute top-2 right-2 p-1.5 bg-white/5 hover:bg-white/20 rounded-full text-slate-400 transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      )}
                      <div className="flex justify-between items-start mb-1 pr-6">
                        <div>
                          <span
                            className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${isCosta ? "bg-red-500/20 text-red-300" : "bg-green-500/20 text-green-300"}`}
                          >
                            {isCosta ? "Costa España" : "Praia do Forte"}
                          </span>
                          <h4 className="text-sm font-bold text-white mt-1">
                            {res.guestName}
                          </h4>
                        </div>
                        <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md text-slate-300 uppercase border border-white/10">
                          {res.platform}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div
                          className={`flex items-center gap-1.5 p-1.5 rounded-lg ${isCheckIn ? "bg-white/10 shadow-sm border border-white/5" : "opacity-50"}`}
                        >
                          <div
                            className={`w-1.5 h-1.5 rounded-full ${isCheckIn ? "bg-green-400 animate-pulse" : "bg-slate-500"}`}
                          />
                          <div className="flex flex-col">
                            <span className="text-[8px] font-bold uppercase text-slate-400">
                              Entrada
                            </span>
                            <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                              {new Date(res.checkIn).toLocaleDateString(
                                "pt-BR",
                                { day: "2-digit", month: "2-digit" },
                              )}
                              {isCheckIn && (
                                <span className="text-white ml-1">
                                  {res.checkInTime}h
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        <div
                          className={`flex items-center gap-1.5 p-1.5 rounded-lg ${isCheckOut ? "bg-white/10 shadow-sm border border-white/5" : "opacity-50"}`}
                        >
                          <div
                            className={`w-1.5 h-1.5 rounded-full ${isCheckOut ? "bg-red-400 animate-pulse" : "bg-slate-500"}`}
                          />
                          <div className="flex flex-col">
                            <span className="text-[8px] font-bold uppercase text-slate-400">
                              Saída
                            </span>
                            <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                              {new Date(res.checkOut).toLocaleDateString(
                                "pt-BR",
                                { day: "2-digit", month: "2-digit" },
                              )}
                              {isCheckOut && (
                                <span className="text-white ml-1">
                                  {res.checkOutTime}h
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded text-[10px] font-bold text-slate-300">
                          <Users className="w-3 h-3" /> {res.guests}
                        </div>
                        {!hidePrice && res.price && (
                          <div className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded text-[10px] font-bold text-slate-300">
                            {formatCurrency(res.price)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Services */}
                {dayServices.map((serv) => (
                  <div
                    key={serv.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border relative ${getServiceColor(serv.type)}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-slate-900/50 rounded-lg">
                        {getServiceIcon(serv.type)}
                      </div>
                      <div>
                        <p className="text-xs font-bold leading-tight">
                          {serv.description}
                        </p>
                        <p className="text-[10px] font-semibold opacity-80 uppercase mt-0.5">
                          {serv.type} •{" "}
                          {serv.apartmentId === ApartmentId.COSTA
                            ? "Costa"
                            : "Forte"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-slate-900/50 px-2 py-1 rounded-lg text-[10px] font-bold">
                        <Clock className="w-3 h-3" /> {serv.time}
                      </div>
                      {onEditService && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditService(serv);
                          }}
                          className="p-1.5 bg-slate-900/50 hover:bg-slate-900 rounded-full text-white transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DetailedAgenda;
