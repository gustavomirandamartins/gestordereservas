import { ApartmentId, Platform, Reservation, Service, ServiceType } from "./types";

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: '1',
    apartmentId: ApartmentId.COSTA,
    guestName: 'Mariana Silva',
    platform: Platform.BOOKING,
    checkIn: new Date(new Date().setDate(new Date().getDate() + 2)),
    checkInTime: '14:00',
    checkOut: new Date(new Date().setDate(new Date().getDate() + 5)),
    checkOutTime: '11:00',
    guests: 4,
    price: 1200
  },
  {
    id: '2',
    apartmentId: ApartmentId.FORTE,
    guestName: 'Ricardo Mendes',
    platform: Platform.AIRBNB,
    checkIn: new Date(new Date().setDate(new Date().getDate() + 2)),
    checkInTime: '14:00',
    checkOut: new Date(new Date().setDate(new Date().getDate() + 6)),
    checkOutTime: '11:00',
    guests: 2,
    price: 2500
  },
  {
    id: '3',
    apartmentId: ApartmentId.COSTA,
    guestName: 'João Pedro',
    platform: Platform.MAMAES,
    checkIn: new Date(new Date().setDate(new Date().getDate() + 10)),
    checkInTime: '14:00',
    checkOut: new Date(new Date().setDate(new Date().getDate() + 15)),
    checkOutTime: '11:00',
    guests: 3,
    price: 1800
  }
];

export const INITIAL_SERVICES: Service[] = [
  {
    id: '1',
    apartmentId: ApartmentId.COSTA,
    type: ServiceType.CLEANING,
    description: 'Limpeza pós check-out',
    date: new Date(new Date().setDate(new Date().getDate() + 5)),
    time: '11:30',
    completed: false
  },
  {
    id: '2',
    apartmentId: ApartmentId.FORTE,
    type: ServiceType.POOL,
    description: 'Limpeza e Cloro',
    date: new Date(),
    time: '08:00',
    completed: true
  }
];

export const BG_HOME = "https://i.ibb.co/MwyrWTg/gestordereservas-background.avif";