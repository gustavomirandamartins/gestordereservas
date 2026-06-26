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

export const storage = {
  getReservations: async (): Promise<Reservation[]> => {
    try {
      const q = query(collection(db, RESERVATIONS_COL));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // Tenta seed inicial se tiver permissão
        try {
          for (const res of INITIAL_RESERVATIONS) {
            await storage.saveReservation(res);
          }
        } catch (e) {}
        return INITIAL_RESERVATIONS;
      }

      const data = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          ...d,
          id: doc.id,
          checkIn: d.checkIn?.toDate ? d.checkIn.toDate() : new Date(d.checkIn),
          checkOut: d.checkOut?.toDate
            ? d.checkOut.toDate()
            : new Date(d.checkOut),
        } as Reservation;
      });

      localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(data));
      return data;
    } catch (e: any) {
      console.warn(
        "Firestore inacessível. Usando LocalStorage ou dados iniciais.",
      );
      const local = localStorage.getItem(LOCAL_RES_KEY);
      if (local) {
        const parsed = JSON.parse(local);
        return parsed.map((r: any) => ({
          ...r,
          checkIn: new Date(r.checkIn),
          checkOut: new Date(r.checkOut),
        }));
      }
      // Se for erro de permissão, lançamos para o App.tsx exibir o aviso
      if (e.code === "permission-denied") throw e;
      return INITIAL_RESERVATIONS;
    }
  },

  saveReservation: async (res: Reservation) => {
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
    try {
      const q = query(collection(db, SERVICES_COL));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        try {
          for (const s of INITIAL_SERVICES) await storage.saveService(s);
        } catch (e) {}
        return INITIAL_SERVICES;
      }

      const data = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          ...d,
          id: doc.id,
          date: d.date?.toDate ? d.date.toDate() : new Date(d.date),
        } as Service;
      });
      localStorage.setItem(LOCAL_SERV_KEY, JSON.stringify(data));
      return data;
    } catch (e: any) {
      const local = localStorage.getItem(LOCAL_SERV_KEY);
      if (local) {
        const parsed = JSON.parse(local);
        return parsed.map((s: any) => ({ ...s, date: new Date(s.date) }));
      }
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
        if (dataToSave[key] === undefined) {
          delete dataToSave[key];
        }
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
    try {
      const q = query(collection(db, EXPENSES_COL));
      const querySnapshot = await getDocs(q);

      const data = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          ...d,
          id: doc.id,
          date: d.date
            ? d.date.toDate
              ? d.date.toDate()
              : new Date(d.date)
            : undefined,
        } as Expense;
      });
      localStorage.setItem(LOCAL_EXP_KEY, JSON.stringify(data));
      return data;
    } catch (e: any) {
      const local = localStorage.getItem(LOCAL_EXP_KEY);
      if (local) {
        const parsed = JSON.parse(local);
        return parsed.map((e: any) => ({
          ...e,
          date: e.date ? new Date(e.date) : undefined,
        }));
      }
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

      // Firestore does not allow undefined values
      Object.keys(dataToSave).forEach((key) => {
        if (dataToSave[key] === undefined) {
          delete dataToSave[key];
        }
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
