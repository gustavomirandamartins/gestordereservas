import React, { useState, useRef, useEffect } from "react";
import { AppView, ServiceType, ApartmentId } from "../types";
import {
  MoreVertical,
  Home,
  WavesLadder,
  Wrench,
  Building,
  House,
  PlusCircle,
  Bell,
} from "lucide-react";
import { BroomIcon } from "./FooterNav";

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
  onAddService,
  onAddReservation,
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

  return (
    <div className="relative pointer-events-auto" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-white/10 transition-colors"
        aria-label="Mais opções"
      >
        <MoreVertical className="w-6 h-6 text-white" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-slate-800/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
          {isManager ? (
            <div className="flex flex-col py-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView(AppView.HOME);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Home className="w-4 h-4 text-slate-200" /> Início
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddReservation(ApartmentId.COSTA);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <span className="relative inline-flex">
                  <Building className="w-4 h-4 text-red-400" />
                  <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
                </span>
                Reserva CE
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddReservation(ApartmentId.FORTE);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <span className="relative inline-flex">
                  <House className="w-4 h-4 text-green-400" />
                  <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
                </span>
                Reserva PF
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddService(ServiceType.CLEANING, ApartmentId.COSTA);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Wrench className="w-4 h-4 text-red-300" /> Serviço CE
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddService(ServiceType.CLEANING, ApartmentId.FORTE);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Wrench className="w-4 h-4 text-green-300" /> Serviço PF
              </button>
              {onOpenNotificationsModal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationsModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-sm font-medium transition-colors border-t border-white/10 text-indigo-300"
                >
                  <Bell className="w-4 h-4 text-indigo-400" /> Notificações &
                  Lembretes
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col py-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView(AppView.HOME);
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Home className="w-4 h-4 text-slate-200" /> Início
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddReservation(
                    isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
                  );
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <span className="relative inline-flex">
                  {isCosta ? (
                    <Building className="w-4 h-4 text-red-400" />
                  ) : (
                    <House className="w-4 h-4 text-green-400" />
                  )}
                  <PlusCircle className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-white bg-slate-900 rounded-full" />
                </span>
                Reserva
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddService(
                    ServiceType.CLEANING,
                    isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
                  );
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <BroomIcon className="w-4 h-4 text-amber-300" /> Faxina
              </button>
              {isCosta && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onAddService(ServiceType.POOL, ApartmentId.COSTA);
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
                >
                  <WavesLadder className="w-4 h-4 text-sky-300" /> Piscina
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddService(
                    ServiceType.MAINTENANCE,
                    isCosta ? ApartmentId.COSTA : ApartmentId.FORTE,
                  );
                }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <Wrench className="w-4 h-4 text-slate-200" /> Manutenção
              </button>
              {onOpenNotificationsModal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationsModal();
                  }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-sm font-medium transition-colors border-t border-white/10 text-indigo-300"
                >
                  <Bell className="w-4 h-4 text-indigo-400" /> Notificações &
                  Lembretes
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
