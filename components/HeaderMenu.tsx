import React, { useState, useRef, useEffect } from "react";
import { AppView, ServiceType, ApartmentId } from "../types";
import {
  MoreVertical,
  Home,
  SprayCan,
  WavesLadder,
  Wrench,
  CalendarCheck,
  Building,
  House,
  Database,
  Bell,
} from "lucide-react";

interface HeaderMenuProps {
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
  onOpenSyncModal?: () => void;
  onOpenNotificationsModal?: () => void;
}

export default function HeaderMenu({
  currentView,
  setCurrentView,
  status,
  handleViewReservation,
  onAddService,
  onAddReservation,
  onOpenSyncModal,
  onOpenNotificationsModal,
}: HeaderMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (currentView === AppView.HOME) return null;

  const isCosta = currentView === AppView.COSTA_ESPANA;
  const isManager = currentView === AppView.MANAGER;

  const currentStatus = isCosta ? status.costa : status.forte;

  return (
    <div className="relative pointer-events-auto" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-white/10 transition-colors"
      >
        <MoreVertical className="w-6 h-6 text-white" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-slate-800/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
          {isManager ? (
            <div className="flex flex-col py-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView(AppView.HOME);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Home className="w-4 h-4 text-slate-300" /> Início
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onAddReservation(ApartmentId.COSTA);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Building className="w-4 h-4 text-red-400" /> + Reserva Costa
                España
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onAddReservation(ApartmentId.FORTE);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <House className="w-4 h-4 text-green-400" /> + Reserva Praia
                do Forte
              </button>
              <button
                disabled={!status.costa.upcoming}
                onClick={() => {
                  setIsOpen(false);
                  status.costa.upcoming &&
                    handleViewReservation(
                      status.costa.upcoming.checkIn,
                      "upcoming",
                      ApartmentId.COSTA
                    );
                }}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors ${!status.costa.upcoming ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <CalendarCheck className="w-4 h-4 text-blue-400" /> Próxima
                Costa España
              </button>
              <button
                disabled={!status.forte.upcoming}
                onClick={() => {
                  setIsOpen(false);
                  status.forte.upcoming &&
                    handleViewReservation(
                      status.forte.upcoming.checkIn,
                      "upcoming",
                      ApartmentId.FORTE
                    );
                }}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors ${!status.forte.upcoming ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <CalendarCheck className="w-4 h-4 text-blue-400" /> Próxima
                Praia do Forte
              </button>
              {onOpenNotificationsModal && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationsModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors border-t border-white/10 text-indigo-300"
                >
                  <Bell className="w-4 h-4 text-indigo-400" /> Notificações & Lembretes
                </button>
              )}
              {onOpenSyncModal && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSyncModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors border-t border-white/10 text-sky-300"
                >
                  <Database className="w-4 h-4 text-sky-400" /> Banco de Dados & Nuvem
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col py-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView(AppView.HOME);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Home className="w-4 h-4 text-slate-300" /> Início
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onAddService(
                    ServiceType.CLEANING,
                    isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
                  );
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <SprayCan className="w-4 h-4 text-slate-300" /> Cadastrar Faxina
              </button>
              {isCosta && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onAddService(ServiceType.POOL, ApartmentId.COSTA);
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
                >
                  <WavesLadder className="w-4 h-4 text-slate-300" /> Cadastrar
                  Piscina
                </button>
              )}
              <button
                onClick={() => {
                  setIsOpen(false);
                  onAddService(
                    ServiceType.MAINTENANCE,
                    isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
                  );
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Wrench className="w-4 h-4 text-slate-300" /> Cadastrar
                Manutenção
              </button>
              <button
                disabled={!currentStatus.upcoming}
                onClick={() => {
                  setIsOpen(false);
                  currentStatus.upcoming &&
                    handleViewReservation(
                      currentStatus.upcoming.checkIn,
                      "upcoming",
                      isCosta ? ApartmentId.COSTA : ApartmentId.FORTE
                    );
                }}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors ${!currentStatus.upcoming ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <CalendarCheck className="w-4 h-4 text-blue-400" /> Próxima
                Reserva
              </button>
              <button
                disabled={!currentStatus.current}
                onClick={() => {
                  setIsOpen(false);
                  currentStatus.current &&
                    handleViewReservation(
                      currentStatus.current.checkIn,
                      "current",
                      isCosta ? ApartmentId.COSTA : ApartmentId.FORTE
                    );
                }}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors ${!currentStatus.current ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <CalendarCheck
                  className={`w-4 h-4 ${currentStatus.current ? "text-green-400" : "text-blue-400"}`}
                />{" "}
                Reserva Atual
              </button>
              {onOpenNotificationsModal && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationsModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors border-t border-white/10 text-indigo-300"
                >
                  <Bell className="w-4 h-4 text-indigo-400" /> Notificações & Lembretes
                </button>
              )}
              {onOpenSyncModal && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSyncModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors border-t border-white/10 text-sky-300"
                >
                  <Database className="w-4 h-4 text-sky-400" /> Banco de Dados & Nuvem
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
