
import React, { useState, useMemo, useEffect } from 'react';
import { AppView, ApartmentId, APARTMENTS, Reservation, Service, ReservationChecklist } from './types';
import { BG_HOME, INITIAL_RESERVATIONS, INITIAL_SERVICES } from './constants';
import { storage } from './services/storage';
import { getCostaEspanaLinen } from './services/linen';
import Calendar from './components/Calendar';
import WeeklyCalendar from './components/WeeklyCalendar';
import DetailedAgenda from './components/DetailedAgenda';
import ModalService from './components/ModalService';
import ModalReservation from './components/ModalReservation';
import ModalAuth from './components/ModalAuth';
import ModalDayDetails from './components/ModalDayDetails';
import { ArrowLeft, Plus, LogOut, Users, MapPin, ChevronRight, LayoutDashboard, Maximize2, AlertTriangle, RefreshCw, X, Info, Clock, Activity, Package, CheckCircle2, Circle, Sparkles } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(AppView.HOME);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoaded(false);
    try {
      const [resData, servData] = await Promise.all([
        storage.getReservations(),
        storage.getServices()
      ]);
      setReservations(resData);
      setServices(servData);
      setFirebaseError(null);
    } catch (e: any) {
      console.warn("Modo Híbrido: Falha na conexão Firestore.");
      if (e.code === 'permission-denied') {
        setFirebaseError("Permissão negada no Firestore.");
      }
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const [isServiceModalOpen, setServiceModalOpen] = useState(false);
  const [isReservationModalOpen, setReservationModalOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [isDayDetailsOpen, setDayDetailsOpen] = useState(false);
  const [isCalendarExpanded, setCalendarExpanded] = useState(false);
  const [showPermissionGuide, setShowPermissionGuide] = useState(false);

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const activeApartmentId = currentView === AppView.COSTA_ESPANA ? ApartmentId.COSTA : currentView === AppView.PRAIA_DO_FORTE ? ApartmentId.FORTE : 'all';

  const getAptStatus = (aptId: ApartmentId) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const aptRes = reservations.filter(r => r.apartmentId === aptId);
    
    const current = aptRes.find(r => {
      const start = new Date(r.checkIn);
      const end = new Date(r.checkOut);
      start.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      return today >= start && today <= end;
    });

    const upcoming = aptRes
      .filter(r => {
        const start = new Date(r.checkIn);
        start.setHours(0,0,0,0);
        return start > today;
      })
      .sort((a, b) => new Date(a.checkIn).getTime() - new Date(b.checkIn).getTime())[0];

    return { current, upcoming };
  };

  const costaStatus = useMemo(() => getAptStatus(ApartmentId.COSTA), [reservations]);
  const forteStatus = useMemo(() => getAptStatus(ApartmentId.FORTE), [reservations]);

  const handleToggleChecklistItem = async (reservationId: string, itemKey: keyof ReservationChecklist) => {
    const reservation = reservations.find(r => r.id === reservationId);
    if (!reservation) return;

    const updatedChecklist = { 
      ...(reservation.checklist || {}), 
      [itemKey]: !(reservation.checklist?.[itemKey]) 
    };

    const updatedRes: Reservation = { ...reservation, checklist: updatedChecklist };
    
    // Atualização otimista do estado
    setReservations(prev => prev.map(r => r.id === reservationId ? updatedRes : r));
    
    try {
      await storage.saveReservation(updatedRes);
    } catch (e) {
      console.error("Erro ao salvar checklist:", e);
    }
  };

  const handleSaveService = async (serviceData: Omit<Service, 'id' | 'completed'>) => {
    const newService: Service = editingService ? { ...editingService, ...serviceData } : { ...serviceData, id: Date.now().toString(), completed: false };
    try { await storage.saveService(newService); } catch (e) {}
    if (editingService) setServices(prev => prev.map(s => s.id === editingService.id ? newService : s)); else setServices(prev => [...prev, newService]);
    setEditingService(null);
    setServiceModalOpen(false);
  };

  const handleDeleteService = async (id: string) => {
    try { 
      await storage.deleteService(id); 
      setServices(prev => prev.filter(s => s.id !== id));
      setEditingService(null);
      setServiceModalOpen(false);
    } catch (e) {
      console.error("Erro ao excluir serviço:", e);
    }
  };

  const handleSaveReservation = async (resData: Omit<Reservation, 'id'>) => {
    const newRes: Reservation = editingReservation ? { ...editingReservation, ...resData } : { ...resData, id: Date.now().toString() };
    try { await storage.saveReservation(newRes); } catch (e) {}
    if (editingReservation) setReservations(prev => prev.map(r => r.id === editingReservation.id ? newRes : r)); else setReservations(prev => [...prev, newRes]);
    setEditingReservation(null);
    setReservationModalOpen(false);
  };

  const handleDeleteReservation = async (id: string) => {
    try { 
      await storage.deleteReservation(id); 
      setReservations(prev => prev.filter(r => r.id !== id));
      setEditingReservation(null);
      setReservationModalOpen(false);
    } catch (e) {
      console.error("Erro ao excluir reserva:", e);
    }
  };

  const handleEditReservation = (res: Reservation) => {
      setEditingReservation(res);
      setReservationModalOpen(true);
      setCalendarExpanded(false); // Fecha o calendário expandido se estiver aberto
  };

  const handleEditService = (serv: Service) => {
      setEditingService(serv);
      setServiceModalOpen(true);
      setCalendarExpanded(false);
  };

  const renderChecklist = (res: Reservation) => {
    const items: { key: keyof ReservationChecklist, label: string }[] = [
      { key: 'cleaning', label: 'Faxina realizada' },
      { key: 'pool', label: 'Piscina limpa' },
      { key: 'checkInSent', label: 'Orientações check-in enviadas' },
      { key: 'namesRegistered', label: 'Nomes cadastrados' },
      { key: 'checkOutSent', label: 'Orientações check-out enviadas' },
    ];

    return (
      <div className="mt-4 grid grid-cols-1 gap-2">
        {items.map((item) => {
          // Lógica para remover Piscina Limpa se for Praia do Forte
          if (item.key === 'pool' && res.apartmentId === ApartmentId.FORTE) {
            return null;
          }

          const isDone = !!res.checklist?.[item.key];
          return (
            <button
              key={item.key}
              onClick={() => handleToggleChecklistItem(res.id, item.key)}
              className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all text-left ${
                isDone 
                ? 'bg-blue-500 border-blue-400 text-white shadow-sm' 
                : 'bg-white/40 border-white/60 text-slate-600 hover:bg-white/60'
              }`}
            >
              {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4 opacity-40" />}
              <span className={`text-[11px] font-bold ${isDone ? 'opacity-100' : 'opacity-80'}`}>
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
                <span className="text-[10px] font-bold text-slate-400 uppercase">{current.platform}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
                <h2 className="text-2xl font-black text-slate-800">{current.guestName}</h2>
                <div className="flex items-center gap-1 bg-green-800/5 px-2 py-0.5 rounded-lg border border-green-800/10 text-green-700">
                  <Users className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">{current.guests} {current.guests === 1 ? 'hóspede' : 'hóspedes'}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm font-bold text-slate-700">
                <div className="bg-white/40 p-3 rounded-xl">
                  <p className="text-[10px] uppercase text-slate-500 mb-1">Check-in</p>
                  <span className="font-bold">{new Date(current.checkIn).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="bg-white/40 p-3 rounded-xl">
                  <p className="text-[10px] uppercase text-slate-500 mb-1">Check-out</p>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">{new Date(current.checkOut).toLocaleDateString('pt-BR')}</span>
                    <span className="text-[11px] opacity-75"><Clock className="w-3 h-3 inline" /> {current.checkOutTime}h</span>
                  </div>
                </div>
              </div>

              {renderChecklist(current)}

              {current.apartmentId === ApartmentId.COSTA && (
                <div className="mt-4 bg-white/40 p-4 rounded-2xl border border-white/50">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-red-500 mb-2">
                    <Package className="w-3 h-3" /> Enxoval Necessário
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                    {getCostaEspanaLinen(current.guests, Math.ceil(Math.abs(new Date(current.checkOut).getTime() - new Date(current.checkIn).getTime()) / (1000 * 60 * 60 * 24))).map((item, idx) => (
                      <li key={idx} className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-red-400" />{item}</li>
                    ))}
                  </ul>
                </div>
              )}
           </section>
        )}

        {upcoming && (
           <section className="glass-panel rounded-[2rem] p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                 <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full inline-block">Próxima Reserva</span>
                 <span className="text-[10px] font-bold text-slate-400 uppercase">{upcoming.platform}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
                <h2 className="text-2xl font-black text-slate-800">{upcoming.guestName}</h2>
                <div className="flex items-center gap-1 bg-slate-800/10 px-2 py-0.5 rounded-lg border border-slate-800/5 text-slate-600">
                  <Users className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">{upcoming.guests} {upcoming.guests === 1 ? 'hóspede' : 'hóspedes'}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm font-bold text-slate-700">
                <div className="bg-white/40 p-3 rounded-xl">
                  <p className="text-[10px] uppercase text-slate-500 mb-1">Check-in</p>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">{new Date(upcoming.checkIn).toLocaleDateString('pt-BR')}</span>
                    <span className="text-[11px] opacity-75"><Clock className="w-3 h-3 inline" /> {upcoming.checkInTime}h</span>
                  </div>
                </div>
                <div className="bg-white/40 p-3 rounded-xl">
                  <p className="text-[10px] uppercase text-slate-500 mb-1">Check-out</p>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">{new Date(upcoming.checkOut).toLocaleDateString('pt-BR')}</span>
                    <span className="text-[11px] opacity-75"><Clock className="w-3 h-3 inline" /> {upcoming.checkOutTime}h</span>
                  </div>
                </div>
              </div>

              {renderChecklist(upcoming)}

              {upcoming.apartmentId === ApartmentId.COSTA && (
                <div className="mt-4 bg-white/40 p-4 rounded-2xl border border-white/50">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-red-500 mb-2">
                    <Package className="w-3 h-3" /> Enxoval Necessário
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                    {getCostaEspanaLinen(upcoming.guests, Math.ceil(Math.abs(new Date(upcoming.checkOut).getTime() - new Date(upcoming.checkIn).getTime()) / (1000 * 60 * 60 * 24))).map((item, idx) => (
                      <li key={idx} className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-red-400" />{item}</li>
                    ))}
                  </ul>
                </div>
              )}
           </section>
        )}
      </div>
    );
  };

  if (!isLoaded) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white gap-4">
      <RefreshCw className="w-12 h-12 text-primary animate-spin" />
      <p className="font-bold tracking-widest uppercase text-xs">Acessando Nuvem...</p>
    </div>
  );

  return (
    <div className="relative h-screen w-full overflow-hidden flex flex-col">
      <div className="absolute inset-0 z-0">
        <img src={BG_HOME} alt="Background" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/60 backdrop-blur-[1px]"></div>
      </div>

      {firebaseError && currentView === AppView.HOME && (
        <div className="relative z-50 p-3 bg-amber-500/90 backdrop-blur-md text-white flex items-center justify-between shadow-2xl">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Firebase: Acesso Negado (Regras de Segurança)</span>
          </div>
          <button onClick={() => setShowPermissionGuide(true)} className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase">Como Fixar</button>
        </div>
      )}

      {currentView === AppView.HOME ? (
        <div className="relative z-10 w-full h-full flex items-center justify-center p-4">
          <div className="glass-panel rounded-[2.5rem] p-6 flex flex-col gap-6 shadow-2xl w-full max-sm">
             <div className="text-center pt-2">
                <h1 className="text-3xl font-extrabold text-slate-900 leading-tight">Gestor de Reservas</h1>
                <p className="text-slate-500 text-sm font-medium mt-1">Selecione a unidade desejada</p>
             </div>
             <div className="flex flex-col gap-4">
                <button onClick={() => setCurrentView(AppView.COSTA_ESPANA)} className="glass-card group flex items-center p-3 rounded-2xl text-left hover:bg-white transition-all active:scale-95">
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-gray-200">
                     <img src={APARTMENTS[ApartmentId.COSTA].bgImage} className="h-full w-full object-cover" alt="Costa" />
                  </div>
                  <div className="ml-4 flex-1"><h3 className="font-bold text-slate-900 text-lg">Costa España</h3><p className="text-slate-500 text-xs font-semibold flex items-center gap-1"><MapPin className="w-3 h-3" /> Salvador</p></div>
                  <ChevronRight className="w-5 h-5 text-red-500" />
                </button>
                <button onClick={() => setCurrentView(AppView.PRAIA_DO_FORTE)} className="glass-card group flex items-center p-3 rounded-2xl text-left hover:bg-white transition-all active:scale-95">
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-gray-200">
                     <img src={APARTMENTS[ApartmentId.FORTE].bgImage} className="h-full w-full object-cover" alt="Forte" />
                  </div>
                  <div className="ml-4 flex-1"><h3 className="font-bold text-slate-900 text-lg">Praia do Forte</h3><p className="text-slate-500 text-xs font-semibold flex items-center gap-1"><MapPin className="w-3 h-3" /> Mata de São João</p></div>
                  <ChevronRight className="w-5 h-5 text-green-500" />
                </button>
             </div>
             <button onClick={() => setAuthModalOpen(true)} className="w-full rounded-2xl bg-slate-900 p-4 text-center shadow-lg transition-all hover:bg-slate-800 active:scale-95 flex items-center justify-center gap-3">
                <LayoutDashboard className="w-5 h-5 text-white" /><span className="text-white font-bold">Painel Administrador</span>
             </button>
          </div>
        </div>
      ) : (
        <>
          <header className="relative z-20 flex items-center p-4 pt-10 gap-3">
             <div className="w-10 flex-shrink-0">
               <button onClick={() => setCurrentView(AppView.HOME)} className="size-10 rounded-full glass-panel flex items-center justify-center hover:bg-white transition-colors">
                 <ArrowLeft className="w-5 h-5 text-slate-800" />
               </button>
             </div>
             
             <h1 className="flex-1 text-center text-white drop-shadow-md text-xl font-extrabold tracking-tight truncate">
               {currentView === AppView.MANAGER ? 'Admin' : APARTMENTS[activeApartmentId as ApartmentId]?.name}
             </h1>
             
             <div className="flex-shrink-0 flex items-center justify-end gap-2">
               {firebaseError && <AlertTriangle className="w-6 h-6 text-amber-400 drop-shadow-lg" />}
               
               {/* Botão Novo Serviço */}
               <button 
                  onClick={() => { setEditingService(null); setServiceModalOpen(true); }}
                  className="h-9 px-3 rounded-xl bg-white/20 border border-white/20 text-white flex items-center gap-1.5 shadow-lg hover:bg-white/30 transition-all backdrop-blur-md active:scale-95"
               >
                  <Plus className="w-4 h-4 text-yellow-300" />
                  <span className="text-[10px] font-bold uppercase tracking-wide">Serviço</span>
               </button>

               {/* Botão Nova Reserva */}
               {currentView === AppView.MANAGER && (
                 <button 
                    onClick={() => { setEditingReservation(null); setReservationModalOpen(true); }} 
                    className="h-9 px-3 rounded-xl bg-white/20 border border-white/20 text-white flex items-center gap-1.5 shadow-lg hover:bg-white/30 transition-all backdrop-blur-md active:scale-95"
                 >
                   <Plus className="w-4 h-4 text-cyan-400" />
                   <span className="text-[10px] font-bold uppercase tracking-wide">Reserva</span>
                 </button>
               )}
             </div>
          </header>

          <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar p-4 space-y-8 pb-24">
             {currentView !== AppView.MANAGER ? (
               <>
                 {renderStatusCards(activeApartmentId as ApartmentId)}
                 <section>
                    <div className="flex items-center justify-between mb-3 px-1 text-white">
                       <h2 className="text-lg font-bold">Calendário</h2>
                       <button onClick={() => setCalendarExpanded(true)} className="text-sm flex items-center gap-1 opacity-80"><Maximize2 className="w-4 h-4" /> Expandir</button>
                    </div>
                    <Calendar apartmentId={activeApartmentId as ApartmentId} reservations={reservations} services={services} onDateClick={(d) => { setSelectedDate(d); setDayDetailsOpen(true); }} />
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
                 <section className="space-y-4">
                    <div className="flex items-center justify-between px-1 text-white">
                       <h2 className="text-xl font-black tracking-tight border-b-2 border-red-500 pb-1">Costa España</h2>
                       <button onClick={() => setCalendarExpanded(true)} className="text-xs bg-white/20 px-3 py-1 rounded-full flex items-center gap-1"><Maximize2 className="w-3 h-3" /> Expandir</button>
                    </div>
                    {renderStatusCards(ApartmentId.COSTA)}
                    <Calendar apartmentId={ApartmentId.COSTA} reservations={reservations} services={services} onDateClick={(d) => { setSelectedDate(d); setDayDetailsOpen(true); }} />
                    <WeeklyCalendar 
                      apartmentId={ApartmentId.COSTA} 
                      reservations={reservations} 
                      services={services}
                      onEditReservation={handleEditReservation}
                      onEditService={handleEditService}
                    />
                 </section>

                 <section className="space-y-4 pt-4 border-t border-white/10">
                    <div className="flex items-center justify-between px-1 text-white">
                       <h2 className="text-xl font-black tracking-tight border-b-2 border-green-500 pb-1">Praia do Forte</h2>
                    </div>
                    {renderStatusCards(ApartmentId.FORTE)}
                    <Calendar apartmentId={ApartmentId.FORTE} reservations={reservations} services={services} onDateClick={(d) => { setSelectedDate(d); setDayDetailsOpen(true); }} />
                    <WeeklyCalendar 
                      apartmentId={ApartmentId.FORTE} 
                      reservations={reservations} 
                      services={services}
                      onEditReservation={handleEditReservation}
                      onEditService={handleEditService}
                    />
                 </section>
               </>
             )}

             <section className="pb-10">
                <button onClick={() => setCalendarExpanded(true)} className="glass-panel w-full p-4 rounded-3xl flex items-center justify-center gap-3 transition-all hover:bg-white active:scale-95">
                   <Maximize2 className="w-5 h-5 text-blue-600" />
                   <span className="font-bold text-slate-800 text-sm">Expandir Agenda Completa</span>
                </button>
             </section>
          </main>
        </>
      )}

      {showPermissionGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowPermissionGuide(false)} />
          <div className="relative glass-panel w-full max-w-md p-8 rounded-[3rem] text-slate-800 animate-in fade-in slide-in-from-bottom-10">
            <Info className="w-12 h-12 text-primary mb-4 mx-auto" />
            <h2 className="text-2xl font-black text-center mb-6">Arrumar Permissões</h2>
            <div className="space-y-4 text-sm font-medium text-slate-600">
              <p>O app está salvando tudo no seu celular (**LocalStorage**), mas não está enviando para a Nuvem devido às regras do seu projeto Firebase.</p>
              <div className="bg-slate-100 p-4 rounded-2xl">
                <p className="font-bold text-slate-900 mb-2">Siga estes passos:</p>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Acesse <b>console.firebase.google.com</b></li>
                  <li>Vá em <b>Firestore Database</b></li>
                  <li>Clique na aba <b>Rules (Regras)</b></li>
                  <li>Altere para:<br/><code className="text-primary font-bold">allow read, write: if true;</code></li>
                  <li>Clique em <b>Publish (Publicar)</b></li>
                </ol>
              </div>
            </div>
            <button onClick={() => setShowPermissionGuide(false)} className="mt-8 w-full py-4 bg-primary text-white font-black rounded-2xl shadow-xl">Entendi, vou ajustar!</button>
          </div>
        </div>
      )}

      {isCalendarExpanded && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setCalendarExpanded(false)} />
          <div className="relative w-full max-w-lg bg-white/20 p-2 rounded-[2.5rem] border border-white/20 overflow-y-auto no-scrollbar max-h-[90vh]">
            <DetailedAgenda 
              apartmentId={currentView === AppView.MANAGER ? 'all' : activeApartmentId as ApartmentId}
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

      <ModalService isOpen={isServiceModalOpen} onClose={() => { setServiceModalOpen(false); setEditingService(null); }} onSave={handleSaveService} onDelete={handleDeleteService} initialData={editingService} defaultApartment={activeApartmentId === 'all' ? ApartmentId.COSTA : activeApartmentId as ApartmentId} />
      <ModalReservation isOpen={isReservationModalOpen} onClose={() => { setReservationModalOpen(false); setEditingReservation(null); }} onSave={handleSaveReservation} onDelete={handleDeleteReservation} initialData={editingReservation} />
      <ModalDayDetails isOpen={isDayDetailsOpen} onClose={() => setDayDetailsOpen(false)} date={selectedDate} reservations={reservations} services={services} onEditReservation={handleEditReservation} onEditService={handleEditService} filterApartmentId={activeApartmentId} />
      <ModalAuth isOpen={isAuthModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={() => setCurrentView(AppView.MANAGER)} />
    </div>
  );
}
