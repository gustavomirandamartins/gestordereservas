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

export const BG_HOME = "https://lh3.googleusercontent.com/aida-public/AB6AXuCxW-VVQ94rEz_DZc7q50KZxkGv1OGExxetz2hTR7eriOh7WGj-j6IPAbwOA4Z7v8vA6yK0eEgEuPdIMtyas8YEZ98L0A3by0CtxQhpI7KaWkg5S7aKLQEjtypK2cPQ7qBry6klkt0KRGMzmiI8UDijiSWdNgKDlQ-5HGsKy7qpFw1v41nvxWhBMChi37mXcR9W0mau6rMhXUBdKyApycbxWZ_vaZw81ziE8flwOJ9k5VxbLCBFoaf7dLKKdSIADqyDHZQ-JnDsbZWo";