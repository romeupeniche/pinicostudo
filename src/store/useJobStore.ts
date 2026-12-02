import { create } from "zustand";
import { supabase } from "../services/supabase";

export interface WorkShift {
  id: number;
  work_date: string;
  clock_in: string;
  clock_out: string;
  hours_worked: number;
  created_at: string;
}

export interface WorkPayment {
  id: number;
  amount: number;
  received_date: string;
  created_at: string;
}

interface NewWorkShift {
  work_date: string;
  clock_in: string;
  clock_out: string;
}

interface NewWorkPayment {
  amount: number;
  received_date: string;
}

interface JobState {
  shifts: WorkShift[];
  payments: WorkPayment[];
  loading: boolean;
  fetchJobData: () => Promise<void>;
  addShift: (newShift: NewWorkShift) => Promise<boolean>;
  addPayment: (newPayment: NewWorkPayment) => Promise<boolean>;
  deleteShift: (id: number) => Promise<boolean>;
  deletePayment: (id: number) => Promise<boolean>;
}

const sortShifts = (shifts: WorkShift[]): WorkShift[] =>
  [...shifts].sort(
    (a, b) => b.work_date.localeCompare(a.work_date) || b.id - a.id,
  );

const sortPayments = (payments: WorkPayment[]): WorkPayment[] =>
  [...payments].sort(
    (a, b) => b.received_date.localeCompare(a.received_date) || b.id - a.id,
  );

export const useJobStore = create<JobState>((set, get) => ({
  shifts: [],
  payments: [],
  loading: false,

  fetchJobData: async () => {
    set({ loading: true });

    try {
      const [shiftsResult, paymentsResult] = await Promise.all([
        supabase
          .from("work_shifts")
          .select("*")
          .order("work_date", { ascending: false })
          .order("id", { ascending: false }),
        supabase
          .from("work_payments")
          .select("*")
          .order("received_date", { ascending: false })
          .order("id", { ascending: false }),
      ]);

      if (shiftsResult.error || paymentsResult.error) {
        console.error(
          "Erro ao buscar dados de trabalho:",
          shiftsResult.error?.message || paymentsResult.error?.message,
        );
      } else {
        set({
          shifts: shiftsResult.data || [],
          payments: paymentsResult.data || [],
        });
      }
    } catch (error) {
      console.error("Erro ao buscar dados de trabalho:", error);
    } finally {
      set({ loading: false });
    }
  },

  addShift: async (newShift) => {
    try {
      const { data, error } = await supabase
        .from("work_shifts")
        .insert([newShift])
        .select()
        .single();

      if (error || !data) {
        console.error("Erro ao adicionar horas:", error?.message);
        return false;
      }

      set({ shifts: sortShifts([...get().shifts, data]) });
      return true;
    } catch (error) {
      console.error("Erro ao adicionar horas:", error);
      return false;
    }
  },

  addPayment: async (newPayment) => {
    try {
      const { data, error } = await supabase
        .from("work_payments")
        .insert([newPayment])
        .select()
        .single();

      if (error || !data) {
        console.error("Erro ao adicionar pagamento:", error?.message);
        return false;
      }

      set({ payments: sortPayments([...get().payments, data]) });
      return true;
    } catch (error) {
      console.error("Erro ao adicionar pagamento:", error);
      return false;
    }
  },

  deleteShift: async (id) => {
    try {
      const { error } = await supabase
        .from("work_shifts")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Erro ao excluir horas:", error.message);
        return false;
      }

      set({ shifts: get().shifts.filter((shift) => shift.id !== id) });
      return true;
    } catch (error) {
      console.error("Erro ao excluir horas:", error);
      return false;
    }
  },

  deletePayment: async (id) => {
    try {
      const { error } = await supabase
        .from("work_payments")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Erro ao excluir pagamento:", error.message);
        return false;
      }

      set({
        payments: get().payments.filter((payment) => payment.id !== id),
      });
      return true;
    } catch (error) {
      console.error("Erro ao excluir pagamento:", error);
      return false;
    }
  },
}));
