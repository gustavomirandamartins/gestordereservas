import React from "react";
import { AppView, ServiceType, ApartmentId } from "../types";
import {
  Home,
  WavesLadder,
  Wrench,
  Building,
  House,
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

/**
 * Ícone de Vassoura (Faxina) no mesmo traço minimalista do conjunto Lucide / iOS
 */
export const BroomIcon: React.FC<{ className?: string }> = ({
  className = "w-5 h-5",
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M19.5 3.5L11.5 11.5" />
    <path d="M9.5 9.5L14.5 14.5" />
    <path d="M11.5 11.5L9 10.5C7.2 12.2 5.4 13.8 3.5 15.8C4.4 17.5 6.5 19.6 8.2 20.5C10.2 18.6 11.8 16.8 13.5 15L12.5 12.5" />
    <path d="M6.5 18.5L9 16" />
    <path d="M4.8 16.8L7.2 14.5" />
  </svg>
);

export default function FooterNav({
  currentView,
  setCurrentView,
  onAddService,
  onAddReservation,
}: FooterNavProps) {
  if (currentView === AppView.HOME) return null;

  const isCosta = currentView === AppView.COSTA_ESPANA;
  const isManager = currentView === AppView.MANAGER;

  const navBaseClasses =
    "fixed safe-bottom-nav left-1/2 -translate-x-1/2 ios-liquid-nav rounded-[28px] flex items-center justify-center p-1.5 gap-1 z-50 max-w-[calc(100vw-20px)]";

  const itemClasses =
    "flex flex-col items-center justify-center gap-1 min-w-[56px] sm:min-w-[66px] min-h-[48px] px-2 sm:px-2.5 py-1.5 rounded-[22px] text-slate-200/90 hover:text-white hover:bg-white/10 active:scale-95 active:bg-white/15 transition-all duration-150 select-none";

  const labelClasses =
    "text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap";

  if (isManager) {
    const adminItemClasses =
      "flex flex-col items-center justify-center gap-1 min-w-[58px] sm:min-w-[70px] min-h-[48px] px-2 sm:px-3 py-1.5 rounded-[22px] text-slate-200/90 hover:text-white hover:bg-white/10 active:scale-95 active:bg-white/15 transition-all duration-150 select-none";

    return (
      <nav className={navBaseClasses} aria-label="Navegação Admin">
        <button
          type="button"
          onClick={() => setCurrentView(AppView.HOME)}
          className={adminItemClasses}
        >
          <Home className="w-[20px] h-[20px] text-slate-200" />
          <span className={labelClasses}>Início</span>
        </button>

        <button
          type="button"
          onClick={() => onAddReservation(ApartmentId.COSTA)}
          className={adminItemClasses}
        >
          <div className="relative">
            <Building className="w-[20px] h-[20px] text-red-400" />
            <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
          </div>
          <span className={labelClasses}>Reserva CE</span>
        </button>

        <button
          type="button"
          onClick={() => onAddReservation(ApartmentId.FORTE)}
          className={adminItemClasses}
        >
          <div className="relative">
            <House className="w-[20px] h-[20px] text-green-400" />
            <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
          </div>
          <span className={labelClasses}>Reserva PF</span>
        </button>

        <button
          type="button"
          onClick={() => onAddService(ServiceType.CLEANING, ApartmentId.COSTA)}
          className={adminItemClasses}
        >
          <Wrench className="w-[20px] h-[20px] text-red-300" />
          <span className={labelClasses}>Serviço CE</span>
        </button>

        <button
          type="button"
          onClick={() => onAddService(ServiceType.CLEANING, ApartmentId.FORTE)}
          className={adminItemClasses}
        >
          <Wrench className="w-[20px] h-[20px] text-green-300" />
          <span className={labelClasses}>Serviço PF</span>
        </button>
      </nav>
    );
  }

  return (
    <nav className={navBaseClasses} aria-label="Navegação do Apartamento">
      <button
        type="button"
        onClick={() => setCurrentView(AppView.HOME)}
        className={itemClasses}
      >
        <Home className="w-[20px] h-[20px] text-slate-200" />
        <span className={labelClasses}>Início</span>
      </button>

      <button
        type="button"
        onClick={() =>
          onAddReservation(isCosta ? ApartmentId.COSTA : ApartmentId.FORTE)
        }
        className={itemClasses}
      >
        <div className="relative">
          {isCosta ? (
            <Building className="w-[20px] h-[20px] text-red-400" />
          ) : (
            <House className="w-[20px] h-[20px] text-green-400" />
          )}
          <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
        </div>
        <span className={labelClasses}>Reserva</span>
      </button>

      <button
        type="button"
        onClick={() =>
          onAddService(
            ServiceType.CLEANING,
            isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
          )
        }
        className={itemClasses}
      >
        <BroomIcon className="w-[20px] h-[20px] text-amber-300" />
        <span className={labelClasses}>Faxina</span>
      </button>

      {isCosta && (
        <button
          type="button"
          onClick={() => onAddService(ServiceType.POOL, ApartmentId.COSTA)}
          className={itemClasses}
        >
          <WavesLadder className="w-[20px] h-[20px] text-sky-300" />
          <span className={labelClasses}>Piscina</span>
        </button>
      )}

      <button
        type="button"
        onClick={() =>
          onAddService(
            ServiceType.MAINTENANCE,
            isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
          )
        }
        className={itemClasses}
      >
        <Wrench className="w-[20px] h-[20px] text-slate-200" />
        <span className={labelClasses}>Manutenção</span>
      </button>
    </nav>
  );
}
