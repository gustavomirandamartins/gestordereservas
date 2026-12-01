import React, { useState, useMemo, useEffect } from "react";
import {
  AppView,
  ApartmentId,
  APARTMENTS,
  Reservation,
  Service,
  ServiceType,
  ReservationChecklist,
  Expense,
  Platform,
} from "./types";
import { BG_HOME, INITIAL_RESERVATIONS, INITIAL_SERVICES } from "./constants";
import { storage } from "./services/storage";
import { getCostaEspanaLinen } from "./services/linen";
import Calendar from "./components/Calendar";
import WeeklyCalendar from "./components/WeeklyCalendar";
import DetailedAgenda from "./components/DetailedAgenda";
import ModalService from "./components/ModalService";
import ModalReservation from "./components/ModalReservation";
import ModalAuth from "./components/ModalAuth";
import ModalDayDetails from "./components/ModalDayDetails";
import ModalReport from "./components/ModalReport";
import ModalExpenses from "./components/ModalExpenses";
import { ModalSyncData } from "./components/ModalSyncData";
import { ModalNotifications } from "./components/ModalNotifications";
import { PlatformBadge } from "./components/PlatformBrand";
import { notificationService } from "./services/notificationService";
import FooterNav from "./components/FooterNav";
import HeaderMenu from "./components/HeaderMenu";
import {
  ArrowLeft,
  Plus,
  LogOut,
  Users,
  MapPin,
  ChevronRight,
  LayoutDashboard,
  Maximize2,
  AlertTriangle,
  RefreshCw,
  X,
  Info,
  Clock,
  Activity,
  Package,
  CheckCircle2,
  Circle,
  Sparkles,
  DollarSign,
  Bell,
} from "lucide-react";

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(AppView.HOME);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoaded(false);
    let resDataLocal = [];
    let servDataLocal = [];
    let expDataLocal = [];
    try {
      const [resData, servData, expData] = await Promise.all([
        storage.getReservations(),
        storage.getServices(),
        storage.getExpenses(),
      ]);
      setReservations(resData);
      setServices(servData);
      setExpenses(expData);
      setFirebaseError(null);
    } catch (e: any) {
      console.warn("Modo Híbrido: Falha na conexão Firestore.");

      // Carregar localmente em caso de falha
      const localRes = localStorage.getItem("bahia_gestor_reservations");
      if (localRes) {
        let parsed = JSON.parse(localRes);
        try {
          const rawDel = localStorage.getItem("bahia_gestor_deleted_reservation_ids");
          const delIds = new Set(rawDel ? JSON.parse(rawDel) : []);
          parsed = parsed.filter((r: any) => !delIds.has(r.id) && r.guestName !== "Mariana Silva");
        } catch (_) {}
        resDataLocal = parsed.map((r: any) => ({
          ...r,
          checkIn: new Date(r.checkIn),
          checkOut: new Date(r.checkOut),
        }));
      } else {
        resDataLocal = [];
      }

      const localServ = localStorage.getItem("bahia_gestor_services");
      if (localServ)
        servDataLocal = JSON.parse(localServ).map((s: any) => ({
          ...s,
          date: new Date(s.date),
        }));
      else servDataLocal = INITIAL_SERVICES;

      const localExp = localStorage.getItem("bahia_gestor_expenses");
      if (localExp)
        expDataLocal = JSON.parse(localExp).map((e: any) => ({
          ...e,
          date: e.date ? new Date(e.date) : undefined,
        }));

      setReservations(resDataLocal);
      setServices(servDataLocal);
      setExpenses(expDataLocal);

      if (e.code === "permission-denied") {
        setFirebaseError("Permissão negada no Firestore.");
      }
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      touchEndX = e.changedTouches[0].screenX;
      touchEndY = e.changedTouches[0].screenY;
      handleSwipe();
    };

    const handleSwipe = () => {
      // Check if it's a right swipe starting from the left edge (e.g., within first 50px)
      // and swipe distance is at least 100px. Also ensure it's mostly horizontal.
      if (touchStartX < 50 && touchEndX - touchStartX > 100) {
        if (Math.abs(touchEndY - touchStartY) < 50) {
          if (currentView !== AppView.HOME) {
            setCurrentView(AppView.HOME);
          }
        }
      }
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [currentView]);

  const [isServiceModalOpen, setServiceModalOpen] = useState(false);
  const [isReservationModalOpen, setReservationModalOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAuthAction, setPendingAuthAction] = useState<
    (() => void) | null
  >(null);
  const [authPromptSubtitle, setAuthPromptSubtitle] = useState<
    string | undefined
  >(undefined);
  const [adminUnlockedUntil, setAdminUnlockedUntil] = useState<number | null>(
    null,
  );
  const ADMIN_SESSION_MS = 30 * 60 * 1000; // 30 minutos ou até fechar o app

  const requireAdminAuth = (action: () => void, subtitle?: string) => {
    if (adminUnlockedUntil && Date.now() < adminUnlockedUntil) {
      setAdminUnlockedUntil(Date.now() + ADMIN_SESSION_MS);
      action();
    } else {
      setPendingAuthAction(() => action);
      setAuthPromptSubtitle(subtitle);
      setAuthModalOpen(true);
    }
  };

  const handleOpenAdmin = () => {
    requireAdminAuth(() => {
      setCurrentView(AppView.MANAGER);
    }, "Acesse o Gestor Geral");
  };

  const handleRequestAddReservation = (apt: ApartmentId, date?: Date) => {
    requireAdminAuth(() => {
      setDefaultReservationApt(apt);
      setDefaultActionDate(date || null);
      setEditingReservation(null);
      setReservationModalOpen(true);
    }, "Confirme sua identidade para criar uma reserva");
  };
  const [isReportOpen, setReportOpen] = useState(false);
  const [reportAptId, setReportAptId] = useState<ApartmentId | null>(null);
  const [isExpensesOpen, setExpensesOpen] = useState(false);
  const [expensesAptId, setExpensesAptId] = useState<ApartmentId | null>(null);
  const [adminSelectedApt, setAdminSelectedApt] = useState<ApartmentId>(
    ApartmentId.COSTA,
  );
  const [isDayDetailsOpen, setDayDetailsOpen] = useState(false);
  const [dayDetailsFilterApt, setDayDetailsFilterApt] =
    useState<ApartmentId | null>(null);
  const [dayDetailsHighlight, setDayDetailsHighlight] = useState<
    "current" | "upcoming" | null
  >(null);
  const [isCalendarExpanded, setCalendarExpanded] = useState(false);
  const [showPermissionGuide, setShowPermissionGuide] = useState(false);
  const [isSyncModalOpen, setSyncModalOpen] = useState(false);
  const [isNotificationsModalOpen, setNotificationsModalOpen] = useState(false);

  // Iniciar verificação automática de notificações em segundo plano para lembretes de Check-in e Check-out
  useEffect(() => {
    if (reservations.length > 0) {
      notificationService.startPeriodicCheck(() => reservations, 15);
    }
  }, [reservations]);

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingReservation, setEditingReservation] =
    useState<Reservation | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [defaultServiceType, setDefaultServiceType] =
    useState<ServiceType | null>(null);
  const [fixedServiceContext, setFixedServiceContext] = useState(false);
  const [defaultReservationApt, setDefaultReservationApt] =
    useState<ApartmentId | null>(null);

  const [defaultActionDate, setDefaultActionDate] = useState<Date | null>(null);

  const activeApartmentId =
    currentView === AppView.COSTA_ESPANA
      ? ApartmentId.COSTA
      : currentView === AppView.PRAIA_DO_FORTE
        ? ApartmentId.FORTE
        : "all";

  const getAptStatus = (aptId: ApartmentId) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const aptRes = reservations.filter((r) => r.apartmentId === aptId);

    const current = aptRes.find((r) => {
      const start = new Date(r.checkIn);
      const end = new Date(r.checkOut);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      return today >= start && today <= end;
    });

    const upcoming = aptRes
      .filter((r) => {
        const start = new Date(r.checkIn);
        start.setHours(0, 0, 0, 0);
        return start > today;
      })
      .sort(
        (a, b) => new Date(a.checkIn).getTime() - new Date(b.checkIn).getTime(),
      )[0];

    return { current, upcoming };
  };

  const costaStatus = useMemo(
    () => getAptStatus(ApartmentId.COSTA),
    [reservations],
  );
  const forteStatus = useMemo(
    () => getAptStatus(ApartmentId.FORTE),
    [reservations],
  );

  const handleToggleChecklistItem = async (
    reservationId: string,
    itemKey: keyof ReservationChecklist,
  ) => {
    const reservation = reservations.find((r) => r.id === reservationId);
    if (!reservation) return;

    const updatedChecklist = {
      ...(reservation.checklist || {}),
      [itemKey]: !reservation.checklist?.[itemKey],
    };

    const updatedRes: Reservation = {
      ...reservation,
      checklist: updatedChecklist,
    };

    // Atualização otimista do estado
    setReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? updatedRes : r)),
    );

    try {
      await storage.saveReservation(updatedRes);
    } catch (e) {
      console.error("Erro ao salvar checklist:", e);
    }
  };

  const handleSaveService = async (
    serviceData: Omit<Service, "id" | "completed">,
  ) => {
    const newService: Service = editingService
      ? { ...editingService, ...serviceData }
      : { ...serviceData, id: Date.now().toString(), completed: false };
    try {
      await storage.saveService(newService);
    } catch (e) {}
    if (editingService)
      setServices((prev) =>
        prev.map((s) => (s.id === editingService.id ? newService : s)),
      );
    else setServices((prev) => [...prev, newService]);
    setEditingService(null);
    setServiceModalOpen(false);
  };

  const handleDeleteService = async (id: string) => {
    try {
      await storage.deleteService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      setEditingService(null);
      setServiceModalOpen(false);
    } catch (e) {
      console.error("Erro ao excluir serviço:", e);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    try {
      await storage.deleteExpense(id);
    } catch (e) {
      console.error("Erro ao excluir despesa no Firebase:", e);
    }
  };

  const handleSaveExpense = async (expense: Expense) => {
    setExpenses((prev) => {
      const index = prev.findIndex((e) => e.id === expense.id);
      if (index >= 0) {
        const newArray = [...prev];
        newArray[index] = expense;
        return newArray;
      }
      return [...prev, expense];
    });
    try {
      await storage.saveExpense(expense);
    } catch (e) {
      console.error("Erro ao salvar despesa no Firebase:", e);
    }
  };

  const handleSaveReservation = async (resData: Omit<Reservation, "id">) => {
    const newRes: Reservation = editingReservation
      ? { ...editingReservation, ...resData }
      : { ...resData, id: Date.now().toString() };
    try {
      await storage.saveReservation(newRes);
    } catch (e) {}
    if (editingReservation)
      setReservations((prev) =>
        prev.map((r) => (r.id === editingReservation.id ? newRes : r)),
      );
    else setReservations((prev) => [...prev, newRes]);
    setEditingReservation(null);
    setReservationModalOpen(false);
    
    if (currentView === AppView.MANAGER) {
      setAdminSelectedApt(resData.apartmentId);
    }
  };

  const handleDeleteReservation = async (id: string) => {
    try {
      await storage.deleteReservation(id);
      setReservations((prev) => prev.filter((r) => r.id !== id));
      setEditingReservation(null);
      setReservationModalOpen(false);
    } catch (e) {
      console.error("Erro ao excluir reserva:", e);
    }
  };

  const handleEditReservation = (res: Reservation) => {
    requireAdminAuth(() => {
      setEditingReservation(res);
      setReservationModalOpen(true);
      setCalendarExpanded(false); // Fecha o calendário expandido se estiver aberto
    }, "Confirme sua identidade para alterar esta reserva");
  };

  const handleEditService = (serv: Service) => {
    setEditingService(serv);
    setServiceModalOpen(true);
    setCalendarExpanded(false);
  };

  const renderChecklist = (res: Reservation) => {
    const isContract =
      res.platform === Platform.DIRECT ||
      res.platform === ("Contrato" as any) ||
      (typeof res.platform === "string" &&
        res.platform.toLowerCase() === "contrato");

    const items: { key: keyof ReservationChecklist; label: string }[] = [
      { key: "cleaning", label: "Faxina realizada" },
      { key: "pool", label: "Piscina limpa" },
      ...(isContract
        ? [
            { key: "depositPayment" as const, label: "Pagamento Entrada" },
            { key: "finalPayment" as const, label: "Pagamento Quitação" },
          ]
        : []),
      { key: "checkInSent", label: "Orientações check-in enviadas" },
      { key: "namesRegistered", label: "Nomes cadastrados" },
      { key: "checkOutSent", label: "Orientações check-out enviadas" },
    ];

    return (
      <div className="mt-4 grid grid-cols-1 gap-2">
        {items.map((item) => {
          // Lógica para remover Piscina Limpa se for Praia do Forte
          if (item.key === "pool" && res.apartmentId === ApartmentId.FORTE) {
            return null;
          }

          const isDone = !!res.checklist?.[item.key];
          return (
            <button
              key={item.key}
              onClick={() => handleToggleChecklistItem(res.id, item.key)}
              className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all text-left ${
                isDone
                  ? "bg-primary/20 border-primary/30 text-primary shadow-sm"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Circle className="w-4 h-4 opacity-40" />
              )}
              <span
                className={`text-[11px] font-bold ${isDone ? "opacity-100" : "opacity-80"}`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderStatusCards = (aptId: ApartmentId) => {
    const status = aptId === ApartmentId.COSTA ? costaStatus : forteStatus;
    const { current, upcoming } = status;

    return (
      <div className="space-y-4">
        {current && (
          <section className="glass-panel rounded-[2rem] p-5 shadow-xl border-l-4 border-l-green-500">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-100 px-3 py-1 rounded-full inline-flex items-center gap-1">
                <Activity className="w-3 h-3 animate-pulse" /> Reserva Atual
              </span>
              <PlatformBadge platform={current.platform} size="md" />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
              <h2 className="text-2xl font-black text-white">
                {current.guestName}
              </h2>
              <div className="flex items-center gap-1 bg-green-400/10 px-2 py-0.5 rounded-lg border border-green-400/20 text-green-400">
                <Users className="w-3.5 h-3.5" />
                <span className="text-xs font-bold">
                  {current.guests}{" "}
                  {current.guests === 1 ? "hóspede" : "hóspedes"}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm font-bold text-slate-200">
              <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                <p className="text-[10px] uppercase text-slate-400 mb-1">
                  Check-in
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="font-bold tabular-nums whitespace-nowrap">
                    {new Date(current.checkIn).toLocaleDateString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 whitespace-nowrap tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{current.checkInTime || "14:00"}h</span>
                  </span>
                </div>
              </div>
              <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                <p className="text-[10px] uppercase text-slate-400 mb-1">
                  Check-out
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="font-bold tabular-nums whitespace-nowrap">
                    {new Date(current.checkOut).toLocaleDateString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 whitespace-nowrap tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{current.checkOutTime || "11:00"}h</span>
                  </span>
                </div>
              </div>
            </div>

            {renderChecklist(current)}

            {current.apartmentId === ApartmentId.COSTA && (
              <div className="mt-4 bg-slate-800/40 border border-slate-700/50 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-red-400 mb-2">
                  <Package className="w-3 h-3" /> Enxoval Necessário
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                  {getCostaEspanaLinen(
                    current.guests,
                    Math.ceil(
                      Math.abs(
                        new Date(current.checkOut).getTime() -
                          new Date(current.checkIn).getTime(),
                      ) /
                        (1000 * 60 * 60 * 24),
                    ),
                  ).map((item, idx) => (
                    <li
                      key={idx}
                      className="text-[10px] font-bold text-slate-300 flex items-center gap-1.5"
                    >
                      <div className="w-1 h-1 rounded-full bg-red-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {upcoming && (
          <section className="glass-panel rounded-[2rem] p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full inline-block">
                Próxima Reserva
              </span>
              <PlatformBadge platform={upcoming.platform} size="md" />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
              <h2 className="text-2xl font-black text-white">
                {upcoming.guestName}
              </h2>
              <div className="flex items-center gap-1 bg-slate-700/30 px-2 py-0.5 rounded-lg border border-slate-600/30 text-slate-300">
                <Users className="w-3.5 h-3.5" />
                <span className="text-xs font-bold">
                  {upcoming.guests}{" "}
                  {upcoming.guests === 1 ? "hóspede" : "hóspedes"}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm font-bold text-slate-200">
              <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                <p className="text-[10px] uppercase text-slate-400 mb-1">
                  Check-in
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="font-bold tabular-nums whitespace-nowrap">
                    {new Date(upcoming.checkIn).toLocaleDateString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 whitespace-nowrap tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{upcoming.checkInTime || "14:00"}h</span>
                  </span>
                </div>
              </div>
              <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                <p className="text-[10px] uppercase text-slate-400 mb-1">
                  Check-out
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="font-bold tabular-nums whitespace-nowrap">
                    {new Date(upcoming.checkOut).toLocaleDateString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 whitespace-nowrap tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{upcoming.checkOutTime || "11:00"}h</span>
                  </span>
                </div>
              </div>
            </div>

            {renderChecklist(upcoming)}

            {upcoming.apartmentId === ApartmentId.COSTA && (
              <div className="mt-4 bg-slate-800/40 border border-slate-700/50 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-red-400 mb-2">
                  <Package className="w-3 h-3" /> Enxoval Necessário
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                  {getCostaEspanaLinen(
                    upcoming.guests,
                    Math.ceil(
                      Math.abs(
                        new Date(upcoming.checkOut).getTime() -
                          new Date(upcoming.checkIn).getTime(),
                      ) /
                        (1000 * 60 * 60 * 24),
                    ),
                  ).map((item, idx) => (
                    <li
                      key={idx}
                      className="text-[10px] font-bold text-slate-300 flex items-center gap-1.5"
                    >
                      <div className="w-1 h-1 rounded-full bg-red-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    );
  };

  if (!isLoaded)
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white gap-4">
        <RefreshCw className="w-12 h-12 text-primary animate-spin" />
        <p className="font-bold tracking-widest uppercase text-xs">
          Acessando Nuvem...
        </p>
      </div>
    );

  return (
    <div className="relative h-screen w-full overflow-y-auto overflow-x-hidden flex flex-col no-scrollbar">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-transparent backdrop-blur-[1px]"></div>
        <div
          className={`absolute inset-0 transition-colors duration-700 pointer-events-none ${
            currentView === AppView.COSTA_ESPANA ||
            (currentView === AppView.MANAGER &&
              adminSelectedApt === ApartmentId.COSTA)
              ? "bg-red-900/20"
              : currentView === AppView.PRAIA_DO_FORTE ||
                  (currentView === AppView.MANAGER &&
                    adminSelectedApt === ApartmentId.FORTE)
                ? "bg-green-900/20"
                : "bg-transparent"
          }`}
        ></div>
        <div
          className={`absolute inset-0 transition-opacity duration-700 pointer-events-none ${
            currentView === AppView.COSTA_ESPANA ||
            (currentView === AppView.MANAGER &&
              adminSelectedApt === ApartmentId.COSTA)
              ? "bg-gradient-to-br from-red-600/20 via-red-900/10 to-slate-900/80 opacity-100"
              : currentView === AppView.PRAIA_DO_FORTE ||
                  (currentView === AppView.MANAGER &&
                    adminSelectedApt === ApartmentId.FORTE)
                ? "bg-gradient-to-br from-green-600/20 via-green-900/10 to-slate-900/80 opacity-100"
                : "opacity-0"
          }`}
        ></div>
      </div>

      {firebaseError && currentView === AppView.HOME && (
        <div className="relative z-50 p-3 bg-amber-500/90 backdrop-blur-md text-white flex items-center justify-between shadow-2xl">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span className="text-[10px] font-bold uppercase tracking-tight">
              Firebase: Acesso Negado (Regras de Segurança)
            </span>
          </div>
          <button
            onClick={() => setSyncModalOpen(true)}
            className="px-3 py-1 bg-white/20 hover:bg-white/30 active:scale-95 rounded-full text-[10px] font-black uppercase tracking-wide transition-all"
          >
            Arrumar / Sincronizar
          </button>
        </div>
      )}

      {currentView === AppView.HOME ? (
        <div className="relative z-10 w-full h-full flex items-center justify-center p-4">
          <div className="glass-panel rounded-[2.5rem] p-6 flex flex-col gap-6 w-full max-w-sm">
            <div className="flex flex-col items-center text-center pt-2">
              <div className="w-16 h-16 mb-2 rounded-2xl overflow-hidden shadow-xl border border-white/15 bg-slate-800/80 p-0.5 flex items-center justify-center">
                <img
                  src="/icon-192.png"
                  alt="Gestor de Reservas"
                  className="w-full h-full object-cover rounded-[14px]"
                />
              </div>
              <h1 className="text-3xl font-extrabold text-white leading-tight drop-shadow-sm">
                Gestor de Reservas
              </h1>
              <p className="text-slate-400 text-sm font-medium mt-1">
                Selecione a unidade desejada
              </p>
            </div>
            <div className="flex flex-col gap-4">
              <button
                onClick={() => setCurrentView(AppView.COSTA_ESPANA)}
                className="glass-card group flex items-center p-3 rounded-2xl text-left hover:bg-white/10 transition-all active:scale-95 border border-white/5 bg-red-500/5 hover:bg-red-500/10"
              >
                <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-800">
                  <img
                    src={APARTMENTS[ApartmentId.COSTA].bgImage}
                    className="h-full w-full object-cover opacity-80"
                    alt="Costa"
                  />
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="font-bold text-white text-lg">Costa España</h3>
                  <p className="text-red-300 text-xs font-semibold flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Salvador
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-red-400" />
              </button>
              <button
                onClick={() => setCurrentView(AppView.PRAIA_DO_FORTE)}
                className="glass-card group flex items-center p-3 rounded-2xl text-left hover:bg-white/10 transition-all active:scale-95 border border-white/5 bg-green-500/5 hover:bg-green-500/10"
              >
                <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-800">
                  <img
                    src={APARTMENTS[ApartmentId.FORTE].bgImage}
                    className="h-full w-full object-cover opacity-80"
                    alt="Forte"
                  />
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="font-bold text-white text-lg">
                    Praia do Forte
                  </h3>
                  <p className="text-green-300 text-xs font-semibold flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Mata de São João
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-green-400" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleOpenAdmin}
                className="flex-1 rounded-2xl bg-white/10 border border-white/10 p-3.5 text-center transition-all hover:bg-white/20 active:scale-95 flex items-center justify-center gap-2.5"
              >
                <LayoutDashboard className="w-4 h-4 text-primary" />
                <span className="text-white text-sm font-bold">Painel Admin</span>
              </button>
              <button
                onClick={() => setNotificationsModalOpen(true)}
                className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3.5 text-center transition-all hover:bg-white/20 active:scale-95 flex items-center justify-center gap-2 text-indigo-300 hover:text-white"
                title="Configurar Notificações de Check-in e Check-out"
              >
                <Bell className="w-4 h-4" />
                <span className="text-sm font-bold">Alertas</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="sticky top-0 z-30 pointer-events-none">
            <div className="pointer-events-auto bg-slate-900/30 backdrop-blur-xl border-b border-white/10 shadow-2xl pb-2 rounded-b-[2rem]">
              <header className="relative flex items-center px-4 pb-3 safe-header-top gap-3">
                <div className="w-10 flex-shrink-0">
                  <button
                    onClick={() => setCurrentView(AppView.HOME)}
                    className="size-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-white" />
                  </button>
                </div>

                <h1 className="flex-1 text-center text-white drop-shadow-md text-xl font-extrabold tracking-tight truncate">
                  {currentView === AppView.MANAGER
                    ? "Admin"
                    : APARTMENTS[activeApartmentId as ApartmentId]?.name}
                </h1>

                <div className="flex-shrink-0 flex items-center justify-end gap-1.5">
                  <button
                    onClick={() => setNotificationsModalOpen(true)}
                    className="p-2 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 active:scale-95 transition-all text-indigo-300 hover:text-white"
                    title="Lembretes e Notificações Push"
                  >
                    <Bell className="w-5 h-5" />
                  </button>
                  {firebaseError && (
                    <button
                      onClick={() => setSyncModalOpen(true)}
                      className="p-1 hover:scale-110 active:scale-95 transition-all text-amber-400"
                      title="Firebase com permissão negada. Clique para sincronizar."
                    >
                      <AlertTriangle className="w-6 h-6 drop-shadow-lg" />
                    </button>
                  )}
                  <HeaderMenu
                    currentView={currentView}
                    setCurrentView={setCurrentView}
                    status={{ costa: costaStatus, forte: forteStatus }}
                    onOpenSyncModal={() => setSyncModalOpen(true)}
                    onOpenNotificationsModal={() => setNotificationsModalOpen(true)}
                    handleViewReservation={(date, highlight, aptId) => {
                      setSelectedDate(
                        typeof date === "string" ? new Date(date) : date,
                      );
                      setDayDetailsFilterApt(aptId || null);
                      setDayDetailsHighlight(highlight || null);
                      setDayDetailsOpen(true);
                    }}
                    onAddService={(type, apt) => {
                      setDefaultServiceType(type);
                      if (apt) setDefaultReservationApt(apt);
                      setEditingService(null);
                      setFixedServiceContext(currentView !== AppView.MANAGER);
                      setServiceModalOpen(true);
                    }}
                    onAddReservation={(apt) => {
                      handleRequestAddReservation(apt);
                    }}
                  />
                </div>
              </header>

              <div className="px-4">
                {currentView === AppView.MANAGER ? (
                  <div className="flex flex-row gap-2 p-2 pt-0">
                    <div className="flex-1 border-r border-white/5 pr-2">
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                        <h3 className="text-[9px] font-bold text-slate-300 uppercase tracking-wider">
                          Costa España
                        </h3>
                      </div>
                      <Calendar
                        apartmentId={ApartmentId.COSTA}
                        reservations={reservations}
                        services={services}
                        onDateClick={(d) => {
                          setSelectedDate(d);
                          setDayDetailsFilterApt(ApartmentId.COSTA);
                          setDayDetailsOpen(true);
                        }}
                        compact={true}
                        hideLegend={true}
                      />
                    </div>
                    <div className="flex-1 pl-1">
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                        <h3 className="text-[9px] font-bold text-slate-300 uppercase tracking-wider">
                          Praia do Forte
                        </h3>
                      </div>
                      <Calendar
                        apartmentId={ApartmentId.FORTE}
                        reservations={reservations}
                        services={services}
                        onDateClick={(d) => {
                          setSelectedDate(d);
                          setDayDetailsFilterApt(ApartmentId.FORTE);
                          setDayDetailsOpen(true);
                        }}
                        compact={true}
                        hideLegend={true}
                      />
                    </div>
                  </div>
                ) : (
                  <Calendar
                    apartmentId={activeApartmentId}
                    reservations={reservations}
                    services={services}
                    onDateClick={(d) => {
                      setSelectedDate(d);
                      setDayDetailsFilterApt(
                        activeApartmentId === "all" ? null : activeApartmentId,
                      );
                      setDayDetailsOpen(true);
                    }}
                    compact={true}
                  />
                )}
              </div>
            </div>
          </div>

          <main className="relative z-10 flex-1 px-4 space-y-8 pb-32 pt-6">
            {currentView !== AppView.MANAGER ? (
              <>
                {renderStatusCards(activeApartmentId as ApartmentId)}
                <section>
                  <div className="flex items-center justify-between mb-3 px-1 text-white">
                    <h2 className="text-lg font-bold">Semana</h2>
                    <button
                      onClick={() => setCalendarExpanded(true)}
                      className="text-sm flex items-center gap-1 opacity-80"
                    >
                      <Maximize2 className="w-4 h-4" /> Expandir Agenda
                    </button>
                  </div>
                  <WeeklyCalendar
                    apartmentId={activeApartmentId as ApartmentId}
                    reservations={reservations}
                    services={services}
                    hidePrice={true}
                    onEditReservation={handleEditReservation}
                    onEditService={handleEditService}
                  />
                </section>
              </>
            ) : (
              <>
                <div className="flex bg-white/10 p-1 rounded-xl mb-4 shadow-inner border border-white/5">
                  <button
                    onClick={() => setAdminSelectedApt(ApartmentId.COSTA)}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${adminSelectedApt === ApartmentId.COSTA ? "bg-red-500 text-white shadow-md" : "text-slate-300 hover:bg-white/5"}`}
                  >
                    Costa España
                  </button>
                  <button
                    onClick={() => setAdminSelectedApt(ApartmentId.FORTE)}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${adminSelectedApt === ApartmentId.FORTE ? "bg-green-500 text-white shadow-md" : "text-slate-300 hover:bg-white/5"}`}
                  >
                    Praia do Forte
                  </button>
                </div>

                {adminSelectedApt === ApartmentId.COSTA ? (
                  <section className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center justify-between px-1 text-white">
                      <h2 className="text-xl font-black tracking-tight border-b-2 border-red-500 pb-1">
                        Costa España
                      </h2>
                      <button
                        onClick={() => setCalendarExpanded(true)}
                        className="text-xs bg-white/20 px-3 py-1 rounded-full flex items-center gap-1 hover:bg-white/30 transition-colors"
                      >
                        <Maximize2 className="w-3 h-3" /> Expandir Agenda
                      </button>
                    </div>
                    <div className="px-1 flex flex-col md:flex-row gap-2">
                      <button
                        onClick={() => {
                          setReportAptId(ApartmentId.COSTA);
                          setReportOpen(true);
                        }}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <Activity className="w-4 h-4 text-red-400" />
                        Gerar Relatório Mensal
                      </button>
                      <button
                        onClick={() => {
                          setExpensesAptId(ApartmentId.COSTA);
                          setExpensesOpen(true);
                        }}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <DollarSign className="w-4 h-4 text-green-400" />
                        Despesas
                      </button>
                      <button
                        onClick={() => setNotificationsModalOpen(true)}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <Bell className="w-4 h-4 text-indigo-400" />
                        Lembretes
                      </button>
                    </div>
                    {renderStatusCards(ApartmentId.COSTA)}
                    <WeeklyCalendar
                      apartmentId={ApartmentId.COSTA}
                      reservations={reservations}
                      services={services}
                      onEditReservation={handleEditReservation}
                      onEditService={handleEditService}
                    />
                  </section>
                ) : (
                  <section className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center justify-between px-1 text-white">
                      <h2 className="text-xl font-black tracking-tight border-b-2 border-green-500 pb-1">
                        Praia do Forte
                      </h2>
                      <button
                        onClick={() => setCalendarExpanded(true)}
                        className="text-xs bg-white/20 px-3 py-1 rounded-full flex items-center gap-1 hover:bg-white/30 transition-colors"
                      >
                        <Maximize2 className="w-3 h-3" /> Expandir Agenda
                      </button>
                    </div>
                    <div className="px-1 flex flex-col md:flex-row gap-2">
                      <button
                        onClick={() => {
                          setReportAptId(ApartmentId.FORTE);
                          setReportOpen(true);
                        }}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <Activity className="w-4 h-4 text-green-400" />
                        Gerar Relatório Mensal
                      </button>
                      <button
                        onClick={() => {
                          setExpensesAptId(ApartmentId.FORTE);
                          setExpensesOpen(true);
                        }}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <DollarSign className="w-4 h-4 text-green-400" />
                        Despesas
                      </button>
                      <button
                        onClick={() => setNotificationsModalOpen(true)}
                        className="flex-1 glass-panel flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-white/10 active:scale-95 transition-all"
                      >
                        <Bell className="w-4 h-4 text-indigo-400" />
                        Lembretes
                      </button>
                    </div>
                    {renderStatusCards(ApartmentId.FORTE)}
                    <WeeklyCalendar
                      apartmentId={ApartmentId.FORTE}
                      reservations={reservations}
                      services={services}
                      onEditReservation={handleEditReservation}
                      onEditService={handleEditService}
                    />
                  </section>
                )}
              </>
            )}
          </main>

          <FooterNav
            currentView={currentView}
            setCurrentView={setCurrentView}
            status={{ costa: costaStatus, forte: forteStatus }}
            handleViewReservation={(d, highlight, aptId) => {
              setSelectedDate(new Date(d));
              setDayDetailsFilterApt(aptId || null);
              setDayDetailsHighlight(highlight || null);
              setDayDetailsOpen(true);
            }}
            onAddService={(type, apt) => {
              setDefaultServiceType(type);
              if (apt) setDefaultReservationApt(apt);
              setEditingService(null);
              setFixedServiceContext(currentView !== AppView.MANAGER);
              setServiceModalOpen(true);
            }}
            onAddReservation={(apt) => {
              handleRequestAddReservation(apt);
            }}
          />
        </>
      )}

      <ModalSyncData
        isOpen={isSyncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        onDataChanged={loadData}
        activeData={{
          reservations,
          services,
          expenses,
        }}
      />

      <ModalNotifications
        isOpen={isNotificationsModalOpen}
        onClose={() => setNotificationsModalOpen(false)}
        reservations={reservations}
      />

      {isCalendarExpanded && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setCalendarExpanded(false)}
          />
          <div className="relative w-full max-w-lg bg-white/20 p-2 rounded-[2.5rem] border border-white/20 overflow-y-auto no-scrollbar max-h-[90vh]">
            <DetailedAgenda
              apartmentId={
                currentView === AppView.MANAGER
                  ? "all"
                  : (activeApartmentId as ApartmentId)
              }
              reservations={reservations}
              services={services}
              onClose={() => setCalendarExpanded(false)}
              hidePrice={currentView !== AppView.MANAGER}
              onEditReservation={handleEditReservation}
              onEditService={handleEditService}
            />
          </div>
        </div>
      )}

      <ModalService
        isOpen={isServiceModalOpen}
        onClose={() => {
          setServiceModalOpen(false);
          setEditingService(null);
          setDefaultServiceType(null);
          setDefaultReservationApt(null);
          setFixedServiceContext(false);
          setDefaultActionDate(null);
        }}
        onSave={handleSaveService}
        onDelete={handleDeleteService}
        initialData={editingService}
        defaultApartment={
          defaultReservationApt ||
          (activeApartmentId === "all"
            ? ApartmentId.COSTA
            : (activeApartmentId as ApartmentId))
        }
        defaultType={defaultServiceType || undefined}
        defaultDate={defaultActionDate || undefined}
        fixedContext={fixedServiceContext}
      />
      <ModalReservation
        isOpen={isReservationModalOpen}
        onClose={() => {
          setReservationModalOpen(false);
          setEditingReservation(null);
          setDefaultReservationApt(null);
          setDefaultActionDate(null);
        }}
        onSave={handleSaveReservation}
        onDelete={handleDeleteReservation}
        initialData={editingReservation}
        defaultApartment={
          defaultReservationApt ||
          (activeApartmentId === "all"
            ? ApartmentId.COSTA
            : (activeApartmentId as ApartmentId))
        }
        defaultDate={defaultActionDate || undefined}
      />
      <ModalDayDetails
        isOpen={isDayDetailsOpen}
        onClose={() => {
          setDayDetailsOpen(false);
          setTimeout(() => setDayDetailsFilterApt(null), 300);
        }}
        date={selectedDate}
        highlight={dayDetailsHighlight}
        reservations={reservations}
        services={services}
        onEditReservation={(res) => {
          requireAdminAuth(() => {
            setDayDetailsOpen(false);
            setEditingReservation(res);
            setReservationModalOpen(true);
            setCalendarExpanded(false);
          }, "Confirme sua identidade para alterar esta reserva");
        }}
        onEditService={(serv) => {
          setDayDetailsOpen(false);
          handleEditService(serv);
        }}
        filterApartmentId={dayDetailsFilterApt || activeApartmentId}
        isManager={currentView === AppView.MANAGER}
        onAddService={(type, apt, date) => {
          setDefaultServiceType(type);
          if (apt) setDefaultReservationApt(apt);
          if (date) setDefaultActionDate(date);
          setEditingService(null);
          setFixedServiceContext(currentView !== AppView.MANAGER || !!apt);
          setServiceModalOpen(true);
        }}
        onAddReservation={(apt, date) => {
          requireAdminAuth(() => {
            setDayDetailsOpen(false);
            setDefaultReservationApt(apt);
            setDefaultActionDate(date || null);
            setEditingReservation(null);
            setReservationModalOpen(true);
          }, "Confirme sua identidade para criar uma reserva");
        }}
      />
      <ModalReport
        isOpen={isReportOpen}
        onClose={() => setReportOpen(false)}
        apartmentId={reportAptId}
        reservations={reservations}
        expenses={expenses}
      />
      <ModalExpenses
        isOpen={isExpensesOpen}
        onClose={() => setExpensesOpen(false)}
        apartmentId={expensesAptId}
        services={services}
        expenses={expenses}
        onSaveExpense={handleSaveExpense}
        onDeleteExpense={handleDeleteExpense}
      />
      <ModalAuth
        isOpen={isAuthModalOpen}
        subtitle={authPromptSubtitle}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAuthAction(null);
          setAuthPromptSubtitle(undefined);
        }}
        onSuccess={() => {
          setAdminUnlockedUntil(Date.now() + ADMIN_SESSION_MS);
          const action = pendingAuthAction;
          setPendingAuthAction(null);
          setAuthPromptSubtitle(undefined);
          if (action) {
            action();
          } else {
            setCurrentView(AppView.MANAGER);
          }
        }}
      />
    </div>
  );
}
