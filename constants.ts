import { ApartmentId, Platform, Reservation, Service, ServiceType } from "./types";

export const INITIAL_RESERVATIONS: Reservation[] = [];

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