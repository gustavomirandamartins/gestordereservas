import React, { useState, useMemo } from "react";
import {
  X,
  Plus,
  DollarSign,
  CheckCircle2,
  Calendar as CalendarIcon,
  Clock,
  Edit2,
  Trash2,
} from "lucide-react";
import {
  ApartmentId,
  APARTMENTS,
  Service,
  Expense,
  ServiceType,
} from "../types";
import { formatCurrency } from "../utils/format";

interface ModalExpensesProps {
  isOpen: boolean;
  onClose: () => void;
  apartmentId: ApartmentId | null;
  services: Service[];
  expenses: Expense[];
  onSaveExpense: (expense: Expense) => void;
  onDeleteExpense?: (id: string) => void;
}

const ModalExpenses: React.FC<ModalExpensesProps> = ({
  isOpen,
  onClose,
  apartmentId,
  services,
  expenses,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [isPaymentFormOpen, setPaymentFormOpen] = useState(false);

  // Payment Form State
  const [payDesc, setPayDesc] = useState("");
  const [payValue, setPayValue] = useState("");
  const [payDate, setPayDate] = useState("");
  const [payType, setPayType] = useState<"manual" | "fixed" | "service">(
    "manual",
  );
  const [payServiceId, setPayServiceId] = useState<string | undefined>(
    undefined,
  );

  const [editExpenseId, setEditExpenseId] = useState<string | null>(null);

  const openPaymentForm = (
    desc: string,
    type: "manual" | "fixed" | "service",
    serviceId?: string,
    expenseToEdit?: Expense,
  ) => {
    if (expenseToEdit) {
      setEditExpenseId(expenseToEdit.id);
      setPayDesc(expenseToEdit.description);
      setPayValue(
        new Intl.NumberFormat("pt-BR", {
          style: "currency",
          currency: "BRL",
        }).format(expenseToEdit.value || 0),
      );
      setPayDate(
        expenseToEdit.date
          ? new Date(expenseToEdit.date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
      );
      setPayType(expenseToEdit.type || "manual");
      setPayServiceId(expenseToEdit.serviceId);
    } else {
      setEditExpenseId(null);
      setPayDesc(desc);
      setPayValue("");
      setPayDate(new Date().toISOString().split("T")[0]);
      setPayType(type);
      setPayServiceId(serviceId);
    }
    setPaymentFormOpen(true);
  };

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "");
    if (!value) {
      setPayValue("");
      return;
    }
    const numberValue = Number(value) / 100;
    setPayValue(
      new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(numberValue),
    );
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apartmentId) return;

    const parsedValue = Number(payValue.replace(/\D/g, "")) / 100;

    if (parsedValue < 0) {
      return; // Prevenir salvar com valor negativo
    }

    const newExpense: Expense = {
      id: editExpenseId || Math.random().toString(36).substring(2, 9),
      apartmentId,
      description: payDesc,
      value: parsedValue,
      date: new Date(`${payDate}T12:00:00`),
      type: payType,
      serviceId: payServiceId,
      status: "paid",
    };

    onSaveExpense(newExpense);
    setPaymentFormOpen(false);
  };

  const handleDeleteExpenseLocal = (id: string) => {
    onDeleteExpense?.(id);
  };

  const data = useMemo(() => {
    if (!apartmentId) return { pending: [], paid: [], total: 0 };

    const aptServices = services.filter((s) => s.apartmentId === apartmentId);
    const aptExpenses = expenses.filter((e) => e.apartmentId === apartmentId);

    // Paid in selected month
    const paid = aptExpenses.filter((e) => {
      if (!e.date || e.status !== "paid") return false;
      const d = new Date(e.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });

    const totalPaid = paid.reduce((acc, curr) => acc + (curr.value || 0), 0);

    // Pending Services
    // We find services (Cleaning, Maintenance) that don't have an associated paid expense.
    const pendingServices = aptServices.filter((s) => {
      if (s.type !== ServiceType.CLEANING && s.type !== ServiceType.MAINTENANCE)
        return false;
      // Has this service been paid?
      const isPaid = aptExpenses.some(
        (e) => e.serviceId === s.id && e.status === "paid",
      );
      return !isPaid;
    });

    // Pending Fixed
    const fixedCosts = ["Condomínio", "Energia", "Internet"];
    if (apartmentId === ApartmentId.COSTA) fixedCosts.push("Piscina");

    const monthNameFull = new Date(
      selectedYear,
      selectedMonth,
      1,
    ).toLocaleString("pt-BR", { month: "long" });
    const formattedMonth =
      monthNameFull.charAt(0).toUpperCase() + monthNameFull.slice(1);
    const referenceSuffix = ` - ${formattedMonth} ${selectedYear}`;

    const pendingFixed = fixedCosts.filter((name) => {
      const isPaidForThisMonth = aptExpenses.some((e) => {
        if (e.type !== "fixed" || e.status !== "paid") return false;

        const desc = e.description.trim();

        // Exact match with new standard
        if (desc === `${name}${referenceSuffix}`) return true;

        // Fuzzy match: e.g. "Energia março 2026"
        if (
          desc.toLowerCase().startsWith(name.toLowerCase()) &&
          desc.toLowerCase().includes(monthNameFull.toLowerCase()) &&
          desc.includes(selectedYear.toString())
        ) {
          return true;
        }

        // Fallback for legacy generic names (e.g., just "Energia")
        // We assume it belongs to the month it was actually paid
        if (desc === name) {
          if (!e.date) return false;
          const d = new Date(e.date);
          return (
            d.getMonth() === selectedMonth && d.getFullYear() === selectedYear
          );
        }

        return false;
      });
      return !isPaidForThisMonth;
    });

    return {
      pendingServices,
      pendingFixed,
      paid,
      total: totalPaid,
    };
  }, [apartmentId, services, expenses, selectedMonth, selectedYear]);

  if (!isOpen || !apartmentId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {!isPaymentFormOpen ? (
        <div className="relative w-full max-w-md glass-panel rounded-[2.5rem] p-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div className="absolute top-0 right-0 p-4 z-10">
            <button
              onClick={onClose}
              className="rounded-full p-2 bg-white/10 hover:bg-white/20 text-white transition-colors active:scale-95"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mb-4">
            <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-green-400" /> Despesas
            </h2>
            <p className="text-slate-300 font-medium">
              {APARTMENTS[apartmentId].name}
            </p>
          </div>

          <div className="mb-6 flex gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="glass-input rounded-xl py-2 px-3 text-sm font-bold text-white flex-1 appearance-none"
            >
              {Array.from({ length: 12 }).map((_, i) => {
                const date = new Date(2000, i, 1);
                return (
                  <option key={i} value={i} className="text-slate-900">
                    {date.toLocaleString("pt-BR", { month: "long" })}
                  </option>
                );
              })}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="glass-input rounded-xl py-2 px-3 text-sm font-bold text-white w-24 appearance-none"
            >
              {Array.from({ length: 5 }).map((_, i) => {
                const year = new Date().getFullYear() - 2 + i;
                return (
                  <option key={year} value={year} className="text-slate-900">
                    {year}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-20">
            {/* PENDENTES */}
            {(data.pendingServices.length > 0 ||
              data.pendingFixed.length > 0) && (
              <section>
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3">
                  Pendentes
                </h3>
                <div className="space-y-2">
                  {data.pendingFixed.map((name) => (
                    <div
                      key={name}
                      className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-white font-bold text-sm">{name}</p>
                        <p className="text-xs text-amber-300">
                          Custo Fixo Mensal
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const monthName = new Date(
                            selectedYear,
                            selectedMonth,
                            1,
                          ).toLocaleString("pt-BR", { month: "long" });
                          const desc = `${name} - ${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${selectedYear}`;
                          openPaymentForm(desc, "fixed");
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-bold px-3 py-1.5 rounded-full transition-colors"
                      >
                        Pagar
                      </button>
                    </div>
                  ))}

                  {data.pendingServices.map((s) => (
                    <div
                      key={s.id}
                      className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-white font-bold text-sm">
                          {s.type} {s.description ? `- ${s.description}` : ""}
                        </p>
                        <p className="text-xs text-amber-300 flex items-center gap-1">
                          <CalendarIcon className="w-3 h-3" />
                          {new Date(s.date).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          openPaymentForm(
                            `${s.type} - ${new Date(s.date).toLocaleDateString("pt-BR")}`,
                            "service",
                            s.id,
                          )
                        }
                        className="bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-bold px-3 py-1.5 rounded-full transition-colors"
                      >
                        Pagar
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* PAGOS NO MES */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-green-400 uppercase tracking-wider">
                  Pagos no Mês
                </h3>
                <span className="text-white font-black">
                  {formatCurrency(data.total)}
                </span>
              </div>

              {data.paid.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">
                  Nenhuma despesa registrada neste mês.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.paid.map((e) => (
                    <div
                      key={e.id}
                      className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center justify-between"
                    >
                      <div className="flex-1">
                        <p className="text-white font-bold text-sm">
                          {e.description}
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <CalendarIcon className="w-3 h-3" />
                          {e.date &&
                            new Date(e.date).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0 flex items-center gap-3">
                        <div className="flex gap-1.5 opacity-80">
                          <button
                            onClick={() =>
                              openPaymentForm(
                                e.description,
                                e.type,
                                e.serviceId,
                                e,
                              )
                            }
                            className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {onDeleteExpense && (
                            <button
                              onClick={() => handleDeleteExpenseLocal(e.id)}
                              className="p-1.5 rounded-full hover:bg-red-500/20 text-red-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div>
                          <p className="text-white font-bold">
                            {formatCurrency(e.value || 0)}
                          </p>
                          <p className="text-[10px] text-green-400 font-bold uppercase flex items-center gap-1 justify-end">
                            <CheckCircle2 className="w-3 h-3" /> Pago
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-900 via-slate-900 to-transparent">
            <button
              onClick={() => openPaymentForm("", "manual")}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg"
            >
              <Plus className="w-5 h-5" /> Registrar Pagamento Avulso
            </button>
          </div>
        </div>
      ) : (
        /* FORMULÁRIO DE PAGAMENTO */
        <div className="relative w-full max-w-sm glass-panel rounded-[2.5rem] p-6 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
          <div className="absolute top-0 right-0 p-4">
            <button
              onClick={() => setPaymentFormOpen(false)}
              className="rounded-full p-2 bg-white/10 hover:bg-white/20 text-white transition-colors active:scale-95"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <h2 className="text-xl font-black text-white mb-6">
            {editExpenseId ? "Editar Despesa" : "Registrar Pagamento"}
          </h2>

          <form onSubmit={handleSavePayment} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Descrição
              </label>
              <input
                type="text"
                required
                value={payDesc}
                onChange={(e) => setPayDesc(e.target.value)}
                className="glass-input w-full rounded-2xl py-3 px-4 text-sm font-bold text-white placeholder:text-slate-500"
                placeholder="Ex: Material de limpeza"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Valor (R$)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={payValue}
                onChange={handleValueChange}
                className="glass-input w-full rounded-2xl py-3 px-4 text-sm font-bold text-white placeholder:text-slate-500"
                placeholder="R$ 0,00"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-2 mb-2 block">
                Data de Pagamento
              </label>
              <input
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="glass-input w-full rounded-2xl py-3 px-4 text-sm font-bold text-white [color-scheme:dark]"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3.5 rounded-2xl mt-4 transition-all active:scale-95"
            >
              {editExpenseId ? "Salvar Alterações" : "Salvar Pagamento"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ModalExpenses;
