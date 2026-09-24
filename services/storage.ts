import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
  query,
  Timestamp,
  enableIndexedDbPersistence,
} from "firebase/firestore";
import { Reservation, Service, Expense } from "../types";
import { INITIAL_RESERVATIONS, INITIAL_SERVICES } from "../constants";

// --- CONFIGURAÇÃO FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyB_-YkON6Axu8cTnSeJWr32D6MgZUXolEM",
  authDomain: "gestor-de-reservas-final.firebaseapp.com",
  projectId: "gestor-de-reservas-final",
  storageBucket: "gestor-de-reservas-final.firebasestorage.app",
  messagingSenderId: "1078932241518",
  appId: "1:1078932241518:web:a144a960bac27db0693a7f",
  measurementId: "G-NGXSD083C2",
};

// Inicialização
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Ativa persistência offline nativa do Firestore
try {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === "failed-precondition") {
      console.warn("Persistência falhou: múltiplas abas abertas.");
    } else if (err.code === "unimplemented") {
      console.warn("Persistência não suportada pelo navegador.");
    }
  });
} catch (e) {
  // Ignorar erros de inicialização de persistência
}

const RESERVATIONS_COL = "reservations";
const SERVICES_COL = "services";
const EXPENSES_COL = "expenses";

// Chaves para o LocalStorage (Fallback para erros de permissão/offline)
const LOCAL_RES_KEY = "bahia_gestor_reservations";
const LOCAL_SERV_KEY = "bahia_gestor_services";
const LOCAL_EXP_KEY = "bahia_gestor_expenses";
const DELETED_RES_KEY = "bahia_gestor_deleted_reservation_ids";

export const getDeletedReservationIds = (): Set<string> => {
  try {
    const raw = localStorage.getItem(DELETED_RES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
};

export const addDeletedReservationId = (id: string) => {
  try {
    const set = getDeletedReservationIds();
    set.add(id);
    localStorage.setItem(DELETED_RES_KEY, JSON.stringify(Array.from(set)));
  } catch (e) {}
};

const getLocalReservations = (): Reservation[] => {
  const local = localStorage.getItem(LOCAL_RES_KEY);
  if (!local) return [];
  try {
    const parsed = JSON.parse(local);
    const deletedIds = getDeletedReservationIds();
    return parsed
      .filter((r: any) => !deletedIds.has(r.id) && r.guestName !== "Mariana Silva")
      .map((r: any) => ({
        ...r,
        checkIn: new Date(r.checkIn),
        checkOut: new Date(r.checkOut),
      }));
  } catch (e) {
    return [];
  }
};

const getLocalServices = (): Service[] => {
  const local = localStorage.getItem(LOCAL_SERV_KEY);
  if (!local) return [];
  try {
    const parsed = JSON.parse(local);
    return parsed.map((s: any) => ({
      ...s,
      date: new Date(s.date),
    }));
  } catch (e) {
    return [];
  }
};

const getLocalExpenses = (): Expense[] => {
  const local = localStorage.getItem(LOCAL_EXP_KEY);
  if (!local) return [];
  try {
    const parsed = JSON.parse(local);
    return parsed.map((e: any) => ({
      ...e,
      date: e.date ? new Date(e.date) : undefined,
    }));
  } catch (e) {
    return [];
  }
};

export const storage = {
  getLocalCounts: () => {
    return {
      reservations: getLocalReservations().length,
      services: getLocalServices().length,
      expenses: getLocalExpenses().length,
    };
  },

  checkFirebaseConnection: async (): Promise<{ ok: boolean; code?: string; message?: string }> => {
    try {
      const q = query(collection(db, RESERVATIONS_COL));
      await getDocs(q);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, code: e.code, message: e.message };
    }
  },

  syncLocalToCloud: async (override?: {
    reservations?: Reservation[];
    services?: Service[];
    expenses?: Expense[];
  }): Promise<{ reservations: number; services: number; expenses: number }> => {
    const localRes =
      override?.reservations && override.reservations.length > 0
        ? override.reservations
        : getLocalReservations();
    const localServ =
      override?.services && override.services.length > 0
        ? override.services
        : getLocalServices();
    const localExp =
      override?.expenses && override.expenses.length > 0
        ? override.expenses
        : getLocalExpenses();

    if (localRes.length > 0) localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(localRes));
    if (localServ.length > 0) localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(localServ));
    if (localExp.length > 0) localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(localExp));

    let resCount = 0;
    for (const r of localRes) {
      const docRef = doc(db, RESERVATIONS_COL, r.id);
      const dataToSave: any = {
        ...r,
        checkIn: Timestamp.fromDate(new Date(r.checkIn)),
        checkOut: Timestamp.fromDate(new Date(r.checkOut)),
      };
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) delete dataToSave[key];
      });
      await setDoc(docRef, dataToSave);
      resCount++;
    }

    let servCount = 0;
    for (const s of localServ) {
      const docRef = doc(db, SERVICES_COL, s.id);
      const dataToSave: any = {
        ...s,
        date: Timestamp.fromDate(new Date(s.date)),
      };
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) delete dataToSave[key];
      });
      await setDoc(docRef, dataToSave);
      servCount++;
    }

    let expCount = 0;
    for (const e of localExp) {
      const docRef = doc(db, EXPENSES_COL, e.id);
      const dataToSave: any = {
        ...e,
        date: e.date ? Timestamp.fromDate(new Date(e.date)) : null,
      };
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) delete dataToSave[key];
      });
      await setDoc(docRef, dataToSave);
      expCount++;
    }

    return { reservations: resCount, services: servCount, expenses: expCount };
  },

  exportBackupData: (override?: {
    reservations?: Reservation[];
    services?: Service[];
    expenses?: Expense[];
  }): string => {
    const localRes =
      override?.reservations && override.reservations.length > 0
        ? override.reservations
        : getLocalReservations();
    const localServ =
      override?.services && override.services.length > 0
        ? override.services
        : getLocalServices();
    const localExp =
      override?.expenses && override.expenses.length > 0
        ? override.expenses
        : getLocalExpenses();

    const backup = {
      version: "1.0",
      app: "Gestor de Reservas - Costa España & Praia do Forte",
      exportedAt: new Date().toISOString(),
      counts: {
        reservations: localRes.length,
        services: localServ.length,
        expenses: localExp.length,
      },
      reservations: localRes,
      services: localServ,
      expenses: localExp,
    };

    return JSON.stringify(backup, null, 2);
  },

  importBackupData: async (jsonContent: string): Promise<{ reservations: number; services: number; expenses: number }> => {
    const data = JSON.parse(jsonContent);
    if (!data || (!Array.isArray(data.reservations) && !Array.isArray(data.services) && !Array.isArray(data.expenses))) {
      throw new Error("Formato de arquivo inválido. Deve conter dados de reservas, serviços ou despesas.");
    }

    const reservations: Reservation[] = Array.isArray(data.reservations)
      ? data.reservations.map((r: any) => ({
          ...r,
          checkIn: new Date(r.checkIn),
          checkOut: new Date(r.checkOut),
        }))
      : [];

    const services: Service[] = Array.isArray(data.services)
      ? data.services.map((s: any) => ({
          ...s,
          date: new Date(s.date),
        }))
      : [];

    const expenses: Expense[] = Array.isArray(data.expenses)
      ? data.expenses.map((e: any) => ({
          ...e,
          date: e.date ? new Date(e.date) : undefined,
        }))
      : [];

    localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(reservations));
    localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(services));
    localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(expenses));

    try {
      await storage.syncLocalToCloud();
    } catch (e) {
      console.warn("Importado para LocalStorage, mas o Firebase na nuvem não aceitou gravação.");
    }

    return {
      reservations: reservations.length,
      services: services.length,
      expenses: expenses.length,
    };
  },

  getReservations: async (): Promise<Reservation[]> => {
    const deletedIds = getDeletedReservationIds();
    const localData = getLocalReservations();

    try {
      const q = query(collection(db, RESERVATIONS_COL));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // Se o Firestore está vazio mas TEMOS dados locais, enviamos os dados locais para a nuvem
        if (localData.length > 0) {
          try {
            for (const res of localData) {
              await storage.saveReservation(res);
            }
          } catch (e) {}
          return localData;
        }

        // Se Firestore está vazio E não temos dados locais, não cria dados mockados
        localStorage.setItem(LOCAL_RES_KEY, JSON.stringify([]));
        return [];
      }

      // Firestore retornou dados
      const cloudData = querySnapshot.docs
        .map((doc) => {
          const d = doc.data();
          return {
            ...d,
            id: doc.id,
            checkIn: d.checkIn?.toDate ? d.checkIn.toDate() : new Date(d.checkIn),
            checkOut: d.checkOut?.toDate
              ? d.checkOut.toDate()
              : new Date(d.checkOut),
          } as Reservation;
        })
        .filter((r) => !deletedIds.has(r.id) && r.guestName !== "Mariana Silva");

      // Se temos itens que foram marcados como deletados mas ainda existem no Firestore, removemos do Firestore
      const deletedInCloud = querySnapshot.docs.filter(
        (doc) => deletedIds.has(doc.id) || doc.data().guestName === "Mariana Silva"
      );
      for (const dDoc of deletedInCloud) {
        try {
          await deleteDoc(doc(db, RESERVATIONS_COL, dDoc.id));
        } catch (e) {}
      }

      // Se temos dados locais que NÃO estão no Firestore, mesclamos e sincronizamos
      const cloudIds = new Set(cloudData.map((r) => r.id));
      const missingInCloud = localData.filter((r) => !cloudIds.has(r.id));

      if (missingInCloud.length > 0) {
        try {
          for (const res of missingInCloud) {
            await storage.saveReservation(res);
          }
        } catch (e) {}
      }

      const mergedMap = new Map<string, Reservation>();
      cloudData.forEach((r) => mergedMap.set(r.id, r));
      missingInCloud.forEach((r) => mergedMap.set(r.id, r));
      const finalData = Array.from(mergedMap.values()).filter(
        (r) => !deletedIds.has(r.id) && r.guestName !== "Mariana Silva"
      );

      localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(finalData));
      return finalData;
    } catch (e: any) {
      console.warn(
        "Firestore inacessível. Usando LocalStorage.",
      );
      if (localData.length > 0) {
        return localData;
      }
      if (e.code === "permission-denied") throw e;
      return [];
    }
  },

  saveReservation: async (res: Reservation) => {
    // Se estava na lista de deletados, remove da lista de deletados pois é nova ou editada intencionalmente
    const deletedIds = getDeletedReservationIds();
    if (deletedIds.has(res.id)) {
      deletedIds.delete(res.id);
      localStorage.setItem(DELETED_RES_KEY, JSON.stringify(Array.from(deletedIds)));
    }

    // Atualiza cache local para resposta instantânea
    const local = localStorage.getItem(LOCAL_RES_KEY);
    const list = local ? JSON.parse(local) : [];
    const index = list.findIndex((r: any) => r.id === res.id);
    if (index >= 0) list[index] = res;
    else list.push(res);
    localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(list));

    try {
      const docRef = doc(db, RESERVATIONS_COL, res.id);
      const dataToSave: any = {
        ...res,
        checkIn: Timestamp.fromDate(new Date(res.checkIn)),
        checkOut: Timestamp.fromDate(new Date(res.checkOut)),
      };

      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) {
          delete dataToSave[key];
        }
      });

      await setDoc(docRef, dataToSave);
    } catch (e: any) {
      console.error("Erro ao sincronizar reserva com Firebase:", e.message);
      if (e.code === "permission-denied") throw e;
    }
  },

  deleteReservation: async (id: string) => {
    // Registra na lista de IDs permanentemente deletados
    addDeletedReservationId(id);

    const local = localStorage.getItem(LOCAL_RES_KEY);
    if (local) {
      const list = JSON.parse(local).filter((r: any) => r.id !== id);
      localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(list));
    }
    try {
      await deleteDoc(doc(db, RESERVATIONS_COL, id));
    } catch (e: any) {
      if (e.code === "permission-denied") throw e;
    }
  },

  getServices: async (): Promise<Service[]> => {
    const localData = getLocalServices();

    try {
      const q = query(collection(db, SERVICES_COL));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        if (localData.length > 0) {
          try {
            for (const s of localData) await storage.saveService(s);
          } catch (e) {}
          return localData;
        }

        try {
          for (const s of INITIAL_SERVICES) await storage.saveService(s);
        } catch (e) {}
        localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(INITIAL_SERVICES));
        return INITIAL_SERVICES;
      }

      const cloudData = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          ...d,
          id: doc.id,
          date: d.date?.toDate ? d.date.toDate() : new Date(d.date),
        } as Service;
      });

      const cloudIds = new Set(cloudData.map((s) => s.id));
      const missingInCloud = localData.filter((s) => !cloudIds.has(s.id));

      if (missingInCloud.length > 0) {
        try {
          for (const s of missingInCloud) {
            await storage.saveService(s);
          }
        } catch (e) {}
      }

      const mergedMap = new Map<string, Service>();
      cloudData.forEach((s) => mergedMap.set(s.id, s));
      missingInCloud.forEach((s) => mergedMap.set(s.id, s));
      const finalData = Array.from(mergedMap.values());

      localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(finalData));
      return finalData;
    } catch (e: any) {
      console.warn("Firestore inacessível para serviços. Usando LocalStorage.");
      if (localData.length > 0) return localData;
      if (e.code === "permission-denied") throw e;
      return INITIAL_SERVICES;
    }
  },

  saveService: async (serv: Service) => {
    const local = localStorage.getItem(LOCAL_SERV_KEY);
    const list = local ? JSON.parse(local) : [];
    const index = list.findIndex((s: any) => s.id === serv.id);
    if (index >= 0) list[index] = serv;
    else list.push(serv);
    localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(list));

    try {
      const docRef = doc(db, SERVICES_COL, serv.id);
      const dataToSave: any = {
        ...serv,
        date: Timestamp.fromDate(new Date(serv.date)),
      };
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) delete dataToSave[key];
      });
      await setDoc(docRef, dataToSave);
    } catch (e: any) {
      if (e.code === "permission-denied") throw e;
    }
  },

  deleteService: async (id: string) => {
    const local = localStorage.getItem(LOCAL_SERV_KEY);
    if (local) {
      const list = JSON.parse(local).filter((s: any) => s.id !== id);
      localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(list));
    }
    try {
      await deleteDoc(doc(db, SERVICES_COL, id));
    } catch (e: any) {
      if (e.code === "permission-denied") throw e;
    }
  },

  getExpenses: async (): Promise<Expense[]> => {
    const localData = getLocalExpenses();

    try {
      const q = query(collection(db, EXPENSES_COL));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        if (localData.length > 0) {
          try {
            for (const e of localData) await storage.saveExpense(e);
          } catch (err) {}
          return localData;
        }
        return [];
      }

      const cloudData = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          ...d,
          id: doc.id,
          date: d.date?.toDate ? d.date.toDate() : d.date ? new Date(d.date) : undefined,
        } as Expense;
      });

      const cloudIds = new Set(cloudData.map((e) => e.id));
      const missingInCloud = localData.filter((e) => !cloudIds.has(e.id));

      if (missingInCloud.length > 0) {
        try {
          for (const exp of missingInCloud) {
            await storage.saveExpense(exp);
          }
        } catch (e) {}
      }

      const mergedMap = new Map<string, Expense>();
      cloudData.forEach((e) => mergedMap.set(e.id, e));
      missingInCloud.forEach((e) => mergedMap.set(e.id, e));
      const finalData = Array.from(mergedMap.values());

      localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(finalData));
      return finalData;
    } catch (e: any) {
      console.warn("Firestore inacessível para despesas. Usando LocalStorage.");
      if (localData.length > 0) return localData;
      if (e.code === "permission-denied") throw e;
      return [];
    }
  },

  saveExpense: async (exp: Expense) => {
    const local = localStorage.getItem(LOCAL_EXP_KEY);
    const list = local ? JSON.parse(local) : [];
    const index = list.findIndex((e: any) => e.id === exp.id);
    if (index >= 0) list[index] = exp;
    else list.push(exp);
    localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(list));

    try {
      const docRef = doc(db, EXPENSES_COL, exp.id);
      const dataToSave: any = {
        ...exp,
        date: exp.date ? Timestamp.fromDate(new Date(exp.date)) : null,
      };
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) delete dataToSave[key];
      });
      await setDoc(docRef, dataToSave);
    } catch (e: any) {
      if (e.code === "permission-denied") throw e;
    }
  },

  deleteExpense: async (id: string) => {
    const local = localStorage.getItem(LOCAL_EXP_KEY);
    if (local) {
      const list = JSON.parse(local).filter((e: any) => e.id !== id);
      localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(list));
    }
    try {
      await deleteDoc(doc(db, EXPENSES_COL, id));
    } catch (e: any) {
      if (e.code === "permission-denied") throw e;
    }
  },
};
