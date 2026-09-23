
export enum AppView {
  HOME = 'HOME',
  COSTA_ESPANA = 'COSTA_ESPANA',
  PRAIA_DO_FORTE = 'PRAIA_DO_FORTE',
  MANAGER = 'MANAGER',
}

export enum Platform {
  AIRBNB = 'Airbnb',
  BOOKING = 'Booking',
  MAMAES = 'Mamães',
  DIRECT = 'Contrato',
}

export enum ServiceType {
  CLEANING = 'Faxina',
  POOL = 'Piscina',
  MAINTENANCE = 'Manutenção',
  OTHER = 'Outro',
}

export enum ApartmentId {
  COSTA = 'costa',
  FORTE = 'forte',
}

export interface ReservationChecklist {
  cleaning?: boolean;
  pool?: boolean;
  checkInSent?: boolean;
  namesRegistered?: boolean;
  checkOutSent?: boolean;
  depositPayment?: boolean;
  finalPayment?: boolean;
}

export interface Reservation {
  id: string;
  apartmentId: ApartmentId;
  guestName: string;
  platform: Platform;
  checkIn: Date;
  checkInTime: string;
  checkOut: Date;
  checkOutTime: string;
  guests: number;
  price?: number;
  checklist?: ReservationChecklist;
}

export interface Service {
  id: string;
  apartmentId: ApartmentId;
  type: ServiceType;
  description: string;
  date: Date;
  time: string;
  completed: boolean;
}

export interface Expense {
  id: string;
  apartmentId: ApartmentId;
  description: string;
  value?: number;
  date?: Date; // Data do pagamento
  type: 'fixed' | 'manual' | 'service';
  serviceId?: string; // Para referenciar o serviço associado, se houver
  status: 'pending' | 'paid';
}

export const APARTMENTS = {
  [ApartmentId.COSTA]: {
    name: 'Costa España',
    location: 'Salvador',
    color: 'text-red-500',
    bgColor: 'bg-red-500',
    bgImage: 'https://i.ibb.co/hxcFfpJ9/costaespana.jpg'
  },
  [ApartmentId.FORTE]: {
    name: 'Praia do Forte',
    location: 'Mata de São João',
    color: 'text-green-500',
    bgColor: 'bg-green-500',
    bgImage: 'https://i.ibb.co/4gwgT1Pm/praiadoforte.jpg'
  }
};
