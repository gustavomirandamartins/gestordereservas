import React, { useState, useMemo } from "react";
import {
  X,
  TrendingUp,
  Calendar as CalendarIcon,
  DollarSign,
  Percent,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { Reservation, ApartmentId, APARTMENTS, Expense } from "../types";
import { formatCurrency } from "../utils/format";

interface ModalReportProps {
  isOpen: boolean;
  onClose: () => void;
  apartmentId: ApartmentId | null;
  reservations: Reservation[];
  expenses: Expense[];
}

const ModalReport: React.FC<ModalReportProps> = ({
  isOpen,
  onClose,
  apartmentId,
  reservations,
  expenses,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const report = useMemo(() => {
    if (!apartmentId) return null;

    const aptReservations = reservations.filter(
      (r) => r.apartmentId === apartmentId,
    );
    const aptExpenses = expenses.filter((e) => e.apartmentId === apartmentId);

    const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1);
    const lastDayOfMonth = new Date(selectedYear, selectedMonth + 1, 0);
    const totalDaysInMonth = lastDayOfMonth.getDate();

    let daysWithGuest = 0;
    let totalRevenue = 0;
    let totalExpenses = 0;
    let totalDailyRatesInMonth = 0; // Number of distinct nights in this month paid for

    aptExpenses.forEach((e) => {
      if (e.date && e.status === "paid") {
        const d = new Date(e.date);
        if (
          d.getMonth() === selectedMonth &&
          d.getFullYear() === selectedYear
        ) {
          totalExpenses += e.value || 0;
        }
      }
    });

    const toLocalYYYYMMDD = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    for (let day = 1; day <= totalDaysInMonth; day++) {
      const currentDate = new Date(selectedYear, selectedMonth, day);
      const currentDateString = toLocalYYYYMMDD(currentDate);

      // Check if this day is within any reservation
      const res = aptReservations.find((r) => {
        const checkInDate = new Date(r.checkIn);
        const checkOutDate = new Date(r.checkOut);

        const checkInStr = toLocalYYYYMMDD(checkInDate);
        const checkOutStr = toLocalYYYYMMDD(checkOutDate);

        return (
          currentDateString >= checkInStr && currentDateString < checkOutStr
        );
      });

      if (res) {
        daysWithGuest++;
      }
    }

    // Now calculate revenue. A reservation might cross months.
    // If it crosses months, we prorate the price based on days in this month?
    // Or do we just sum the price if the checkIn is in this month?
    // Let's prorate: total price / total nights * nights in this month.
    aptReservations.forEach((r) => {
      const checkIn =
        typeof r.checkIn === "string"
          ? new Date(r.checkIn)
          : new Date(r.checkIn);
      const checkOut =
        typeof r.checkOut === "string"
          ? new Date(r.checkOut)
          : new Date(r.checkOut);

      checkIn.setHours(0, 0, 0, 0);
      checkOut.setHours(0, 0, 0, 0);

      const totalNights = Math.max(
        1,
        Math.round(
          (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
        ),
      );
      const pricePerNight = r.price ? r.price / totalNights : 0;

      let nightsInThisMonth = 0;
      for (let i = 0; i < totalNights; i++) {
        const nightDate = new Date(checkIn);
        nightDate.setDate(checkIn.getDate() + i);
        if (
          nightDate.getMonth() === selectedMonth &&
          nightDate.getFullYear() === selectedYear
        ) {
          nightsInThisMonth++;
        }
      }

      totalRevenue += pricePerNight * nightsInThisMonth;
      totalDailyRatesInMonth += nightsInThisMonth;
    });

    const occupancyRate = (daysWithGuest / totalDaysInMonth) * 100;
    const avgDailyRate =
      totalDailyRatesInMonth > 0 ? totalRevenue / totalDailyRatesInMonth : 0;
    const avgPerDayOfMonth = totalRevenue / totalDaysInMonth;
    const fee15 = totalRevenue * 0.15;
    const saldoMes = totalRevenue - totalExpenses - fee15;

    return {
      daysWithGuest,
      totalDaysInMonth,
      occupancyRate,
      totalRevenue,
      totalExpenses,
      avgDailyRate,
      avgPerDayOfMonth,
      fee15,
      saldoMes,
    };
  }, [apartmentId, reservations, expenses, selectedMonth, selectedYear]);

  if (!isOpen || !apartmentId || !report) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm glass-panel rounded-[2.5rem] p-6 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="absolute top-0 right-0 p-4 z-10">
          <button
            onClick={onClose}
            className="rounded-full p-2 bg-white/10 hover:bg-white/20 text-white transition-colors active:scale-95"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-black text-white tracking-tight mb-1">
            Relatório
          </h2>
          <p className="text-slate-300 font-medium">
            {APARTMENTS[apartmentId].name}
          </p>
        </div>

        <div className="mb-6 flex gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="glass-input rounded-xl py-2 px-3 text-sm font-bold text-white flex-1"
          >
            {Array.from({ length: 12 }).map((_, i) => {
              const date = new Date(2000, i, 1);
              return (
                <option key={i} value={i} className="text-black">
                  {date.toLocaleString("pt-BR", { month: "long" })}
                </option>
              );
            })}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="glass-input rounded-xl py-2 px-3 text-sm font-bold text-white w-24"
          >
            {Array.from({ length: 5 }).map((_, i) => {
              const year = new Date().getFullYear() - 2 + i;
              return (
                <option key={year} value={year} className="text-black">
                  {year}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-2 max-h-[60vh] overflow-y-auto no-scrollbar pb-10">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/10 rounded-xl p-3 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-blue-400" />
                <p className="text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                  Ocupação
                </p>
              </div>
              <p className="text-white font-black text-sm">
                {report.daysWithGuest}{" "}
                <span className="text-xs font-medium text-slate-400">
                  / {report.totalDaysInMonth}d (
                  {report.occupancyRate.toFixed(0)}%)
                </span>
              </p>
            </div>

            <div className="bg-white/10 rounded-xl p-3 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-400" />
                <p className="text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                  Arrecadação
                </p>
              </div>
              <p className="text-white font-black text-sm">
                {formatCurrency(report.totalRevenue)}
              </p>
            </div>

            <div className="bg-white/10 rounded-xl p-3 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-amber-400" />
                <p className="text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                  Despesas
                </p>
              </div>
              <p className="text-white font-black text-sm">
                {formatCurrency(report.totalExpenses)}
              </p>
            </div>

            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Percent className="w-4 h-4 text-red-400" />
                <p className="text-[10px] text-red-300 uppercase tracking-wider font-bold">
                  Taxa Adm.
                </p>
              </div>
              <p className="text-red-400 font-black text-sm">
                {formatCurrency(report.fee15)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
              <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">
                Média / Diária
              </p>
              <p className="text-white font-bold text-xs">
                {formatCurrency(report.avgDailyRate)}
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
              <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">
                Média / Dia Mês
              </p>
              <p className="text-white font-bold text-xs">
                {formatCurrency(report.avgPerDayOfMonth)}
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-blue-500/30 to-indigo-500/30 border border-blue-400/30 rounded-xl p-4 flex items-center justify-between mt-2 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/40 flex items-center justify-center shadow-inner">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <p className="text-xs text-blue-200 uppercase tracking-wider font-bold">
                Saldo do Mês
              </p>
            </div>
            <p className="text-white font-black text-lg">
              {formatCurrency(report.saldoMes)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalReport;
