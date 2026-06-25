import React, { useState } from "react";
import { ApartmentId, Reservation, Service, ServiceType } from "../types";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarProps {
  apartmentId?: ApartmentId | "all";
  reservations: Reservation[];
  services: Service[];
  compact?: boolean;
  hideHeader?: boolean;
  hideLegend?: boolean;
  onDateClick?: (date: Date) => void;
}

const Calendar: React.FC<CalendarProps> = ({
  apartmentId,
  reservations,
  services,
  compact,
  hideHeader,
  hideLegend,
  onDateClick,
}) => {
  const [viewDate, setViewDate] = useState(new Date());

  const currentMonthName = viewDate.toLocaleString("pt-BR", { month: "long" });
  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDay = new Date(currentYear, currentMonth, 1).getDay();

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: startDay }, (_, i) => i);

  // Data de hoje para identificar reserva atual
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const COLORS = {
    COSTA: "#ef4444", // red-500
    COSTA_LIGHT: "#f87171", // red-400 (Tom mais claro para reserva atual)
    FORTE: "#22c55e", // green-500
    FORTE_LIGHT: "#4ade80", // green-400 (Tom mais claro para reserva atual)
    CLEANING: "#fbbf24", // amber-400
    POOL: "#3b82f6", // blue-500
    MAINTENANCE: "#64748b", // slate-500
  };

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const getDayDetails = (day: number) => {
    const current = new Date(currentYear, currentMonth, day);
    current.setHours(0, 0, 0, 0);

    let startColor: string | null = null;
    let endColor: string | null = null;
    let middleColor: string | null = null;
    const serviceColors: string[] = [];

    reservations.forEach((r) => {
      if (apartmentId !== "all" && r.apartmentId !== apartmentId) return;
      const start = new Date(r.checkIn);
      const end = new Date(r.checkOut);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      // Verifica se a reserva está ativa HOJE
      const rStart = new Date(r.checkIn);
      rStart.setHours(0, 0, 0, 0);
      const rEnd = new Date(r.checkOut);
      rEnd.setHours(0, 0, 0, 0);
      const isActiveNow = today >= rStart && today <= rEnd;

      // Define a cor base dependendo se é a reserva atual (mais claro) ou outra (normal)
      let colorToUse;
      if (r.apartmentId === ApartmentId.COSTA) {
        colorToUse = isActiveNow ? COLORS.COSTA_LIGHT : COLORS.COSTA;
      } else {
        colorToUse = isActiveNow ? COLORS.FORTE_LIGHT : COLORS.FORTE;
      }

      if (current.getTime() === start.getTime()) {
        startColor = colorToUse;
      }

      if (current.getTime() === end.getTime()) {
        endColor = colorToUse;
      }

      if (current > start && current < end) {
        middleColor = colorToUse;
      }
    });

    services.forEach((s) => {
      if (apartmentId !== "all" && s.apartmentId !== apartmentId) return;
      const sDate = new Date(s.date);
      if (
        sDate.getDate() === day &&
        sDate.getMonth() === currentMonth &&
        sDate.getFullYear() === currentYear
      ) {
        if (s.type === ServiceType.CLEANING)
          serviceColors.push(COLORS.CLEANING);
        else if (s.type === ServiceType.POOL) serviceColors.push(COLORS.POOL);
        else serviceColors.push(COLORS.MAINTENANCE);
      }
    });

    return {
      startColor,
      endColor,
      middleColor,
      serviceColors,
    };
  };

  const handleDayClick = (day: number) => {
    if (onDateClick) {
      const date = new Date(currentYear, currentMonth, day);
      onDateClick(date);
    }
  };

  return (
    <div className={`p-2 ${compact ? "text-xs" : ""}`}>
      {!hideHeader && (
        <div
          className={`flex items-center justify-between ${compact ? "mb-1" : "mb-4"}`}
        >
          <button
            onClick={handlePrevMonth}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3
            className={`${compact ? "text-sm" : "text-base"} font-bold text-white capitalize`}
          >
            {currentMonthName} {currentYear}
          </h3>
          <button
            onClick={handleNextMonth}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className={`grid grid-cols-7 ${compact ? "mb-1" : "mb-2"}`}>
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
          <div
            key={i}
            className="text-center text-[10px] font-semibold text-slate-400"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {blanks.map((_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {days.map((day) => {
          const { startColor, endColor, middleColor, serviceColors } =
            getDayDetails(day);

          const isToday =
            new Date().toDateString() ===
            new Date(currentYear, currentMonth, day).toDateString();
          const hasService = serviceColors.length > 0;

          // Lógica da Faixa de Fundo (The Strip)
          let backgroundStyle: React.CSSProperties = {};
          let barClass = `absolute ${compact ? "h-4" : "h-9"} top-1/2 -translate-y-1/2 z-0 `;

          if (middleColor) {
            // Dia do meio: Faixa completa
            barClass += "left-[-1px] right-[-1px] bg-[var(--bg)]";
            backgroundStyle["--bg" as any] = middleColor;
          } else if (startColor && endColor) {
            // Check-in e Check-out no mesmo dia (Overlap): Gradiente dividido
            barClass +=
              "left-[-1px] right-[-1px] bg-gradient-to-r from-[var(--end)] from-50% to-[var(--start)] to-50%";
            backgroundStyle["--start" as any] = startColor;
            backgroundStyle["--end" as any] = endColor;
          } else if (startColor) {
            // Apenas Check-in: Começa no meio, vai até o fim
            barClass += "left-1/2 right-[-1px] bg-[var(--bg)]";
            backgroundStyle["--bg" as any] = startColor;
          } else if (endColor) {
            // Apenas Check-out: Começa no início, vai até o meio
            barClass += "left-[-1px] right-1/2 bg-[var(--bg)]";
            backgroundStyle["--bg" as any] = endColor;
          } else {
            barClass = "hidden";
          }

          // Lógica do Círculo (The Button/Day)
          let buttonClass = `relative z-10 ${compact ? "size-5 text-[9px]" : "size-9 text-sm"} flex items-center justify-center rounded-full transition-all font-bold mx-auto `;
          let buttonStyle: React.CSSProperties = {};

          if (startColor || endColor || middleColor) {
            // Se tem reserva, o texto é branco
            buttonClass += "text-white shadow-sm ";

            // Overlap e outros estados
            if (startColor && !endColor) {
              buttonStyle.backgroundColor = startColor;
            } else if (endColor && !startColor) {
              buttonStyle.backgroundColor = endColor;
            } else if (middleColor) {
              buttonStyle.backgroundColor = middleColor;
            } else if (startColor && endColor) {
              // Mantemos o anel apenas para overlaps (dois eventos no mesmo dia)
              buttonClass += "ring-2 ring-white ";
              buttonStyle.background = `linear-gradient(135deg, ${endColor} 50%, ${startColor} 50%)`;
            }
          } else {
            // Sem reserva
            buttonClass += "text-slate-300 hover:bg-white/10 ";
            if (isToday) buttonClass += "ring-1 ring-primary text-primary ";
          }

          // Indicadores de Serviço (pontinhos)
          const renderServiceDots = () => {
            if (!hasService) return null;
            return (
              <div
                className={`absolute ${compact ? "-bottom-0.5" : "-bottom-1"} left-1/2 -translate-x-1/2 flex gap-[1px] z-20`}
              >
                {serviceColors.map((c, i) => (
                  <div
                    key={i}
                    className={`${compact ? "w-1 h-1" : "w-2 h-2"} rounded-full shadow-md`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            );
          };

          return (
            <div
              key={day}
              className={`relative ${compact ? "h-6" : "h-10"} flex items-center justify-center cursor-pointer`}
              onClick={() => handleDayClick(day)}
            >
              {/* Camada da Faixa Contínua */}
              <div className={barClass} style={backgroundStyle} />

              {/* Botão do Dia */}
              <div className={buttonClass} style={buttonStyle}>
                {day}
              </div>

              {renderServiceDots()}
            </div>
          );
        })}
      </div>

      {!hideLegend && (
        <div
          className={`flex gap-3 ${compact ? "mt-3" : "mt-6"} justify-center flex-wrap px-2`}
        >
          {(apartmentId === "all" || apartmentId === ApartmentId.COSTA) && (
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-red-500 shadow-sm"></span>
              <span className="text-[9px] font-bold text-slate-400 uppercase">
                {apartmentId === ApartmentId.COSTA ? "Reserva" : "Costa"}
              </span>
            </div>
          )}
          {(apartmentId === "all" || apartmentId === ApartmentId.FORTE) && (
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-green-500 shadow-sm"></span>
              <span className="text-[9px] font-bold text-slate-400 uppercase">
                {apartmentId === ApartmentId.FORTE ? "Reserva" : "Forte"}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm"></span>
            <span className="text-[9px] font-bold text-slate-400 uppercase">
              Faxina
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm"></span>
            <span className="text-[9px] font-bold text-slate-400 uppercase">
              Piscina
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shadow-sm"></span>
            <span className="text-[9px] font-bold text-slate-400 uppercase">
              Serviço
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;
