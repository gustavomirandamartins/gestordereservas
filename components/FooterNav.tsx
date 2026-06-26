import React from "react";
import { AppView, ServiceType, ApartmentId } from "../types";
import {
  Home,
  SprayCan,
  WavesLadder,
  Wrench,
  CalendarCheck,
  Building,
  Building2,
  PlusCircle,
} from "lucide-react";

interface FooterNavProps {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  status: any;
  handleViewReservation: (
    date: Date | string,
    highlight?: "current" | "upcoming",
    apartmentId?: ApartmentId,
  ) => void;
  onAddService: (type: ServiceType, apt?: ApartmentId) => void;
  onAddReservation: (apt: ApartmentId) => void;
}

export default function FooterNav({
  currentView,
  setCurrentView,
  status,
  handleViewReservation,
  onAddService,
  onAddReservation,
}: FooterNavProps) {
  if (currentView === AppView.HOME) return null;

  const isCosta = currentView === AppView.COSTA_ESPANA;
  const isManager = currentView === AppView.MANAGER;

  const navBaseClasses =
    "fixed bottom-6 left-1/2 -translate-x-1/2 glass-card rounded-full flex items-center p-2 gap-2 z-50 shadow-2xl border border-white/10";
  const btnClasses =
    "p-3 rounded-full hover:bg-white/10 transition-all text-slate-300 flex items-center justify-center relative group";
  const activeBtnClasses =
    "p-3 rounded-full bg-white/20 text-white transition-all shadow-lg flex items-center justify-center relative";

  if (isManager) {
    return (
      <nav className={navBaseClasses}>
        <button
          onClick={() => setCurrentView(AppView.HOME)}
          className={btnClasses}
        >
          <Home className="w-6 h-6 text-slate-300" />
        </button>
        <button
          onClick={() => onAddReservation(ApartmentId.COSTA)}
          className={btnClasses}
        >
          <div className="relative">
            <Building className="w-6 h-6 text-red-400" />
            <PlusCircle className="w-3 h-3 absolute -bottom-1 -right-1 text-white bg-slate-900 rounded-full" />
          </div>
        </button>
        <button
          onClick={() => onAddReservation(ApartmentId.FORTE)}
          className={btnClasses}
        >
          <div className="relative">
            <Building2 className="w-6 h-6 text-green-400" />
            <PlusCircle className="w-3 h-3 absolute -bottom-1 -right-1 text-white bg-slate-900 rounded-full" />
          </div>
        </button>
        <button
          onClick={() =>
            status.costa.upcoming &&
            handleViewReservation(status.costa.upcoming.checkIn, "upcoming", ApartmentId.COSTA)
          }
          className={`${btnClasses} ${!status.costa.upcoming ? "opacity-30 cursor-not-allowed" : ""}`}
        >
          <CalendarCheck className="w-6 h-6 text-blue-400" />
        </button>
        <button
          onClick={() =>
            status.forte.upcoming &&
            handleViewReservation(status.forte.upcoming.checkIn, "upcoming", ApartmentId.FORTE)
          }
          className={`${btnClasses} ${!status.forte.upcoming ? "opacity-30 cursor-not-allowed" : ""}`}
        >
          <CalendarCheck className="w-6 h-6 text-blue-400" />
        </button>
      </nav>
    );
  }

  const currentStatus = isCosta ? status.costa : status.forte;

  return (
    <nav className={navBaseClasses}>
      <button
        onClick={() => setCurrentView(AppView.HOME)}
        className={btnClasses}
      >
        <Home className="w-6 h-6 text-slate-300" />
      </button>
      <button
        onClick={() =>
          onAddService(
            ServiceType.CLEANING,
            isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
          )
        }
        className={btnClasses}
      >
        <SprayCan className="w-6 h-6 text-slate-300" />
      </button>
      {isCosta && (
        <button
          onClick={() => onAddService(ServiceType.POOL, ApartmentId.COSTA)}
          className={btnClasses}
        >
          <WavesLadder className="w-6 h-6 text-slate-300" />
        </button>
      )}
      <button
        onClick={() =>
          onAddService(
            ServiceType.MAINTENANCE,
            isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
          )
        }
        className={btnClasses}
      >
        <Wrench className="w-6 h-6 text-slate-300" />
      </button>
      <button
        onClick={() =>
          currentStatus.upcoming &&
          handleViewReservation(currentStatus.upcoming.checkIn, "upcoming", isCosta ? ApartmentId.COSTA : ApartmentId.FORTE)
        }
        className={`${btnClasses} ${!currentStatus.upcoming ? "opacity-30 cursor-not-allowed" : ""}`}
      >
        <CalendarCheck className="w-6 h-6 text-blue-400" />
      </button>
      <button
        onClick={() =>
          currentStatus.current &&
          handleViewReservation(currentStatus.current.checkIn, "current", isCosta ? ApartmentId.COSTA : ApartmentId.FORTE)
        }
        className={`${currentStatus.current ? activeBtnClasses : btnClasses} ${!currentStatus.current ? "opacity-30 cursor-not-allowed" : ""}`}
      >
        <CalendarCheck
          className={`w-6 h-6 ${currentStatus.current ? "text-green-400" : "text-slate-300"}`}
        />
        {currentStatus.current && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        )}
      </button>
    </nav>
  );
}
