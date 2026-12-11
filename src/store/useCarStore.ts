import { create } from "zustand";
import { CAR_ATTACHMENT_BUCKET } from "../constants/car";
import { supabase } from "../services/supabase";
import {
  getCurrentMileageInfo,
  type CarEntryType,
  type CarHistoryEntry,
  type CarMileageEntry,
} from "../utils/car";

export interface CarService extends CarHistoryEntry {
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
}

export interface CarMileage extends CarMileageEntry {
  created_at: string;
}

export interface NewCarService {
  service_name: string;
  service_key: string | null;
  service_date: string;
  odometer: number;
  entry_type?: CarEntryType;
}

interface CarState {
  services: CarService[];
  mileages: CarMileage[];
  loading: boolean;
  error: string | null;
  fetchCarData: () => Promise<void>;
  addService: (newService: NewCarService, file?: File | null) => Promise<boolean>;
  addMileage: (odometer: number, recordedDate: string) => Promise<boolean>;
  deleteService: (service: CarService) => Promise<boolean>;
  deleteMileage: (id: number) => Promise<boolean>;
  clearError: () => void;
}

const sortServices = (services: CarService[]): CarService[] =>
  [...services].sort(
    (a, b) =>
      b.odometer - a.odometer ||
      b.service_date.localeCompare(a.service_date) ||
      b.id - a.id,
  );

const sortMileages = (mileages: CarMileage[]): CarMileage[] =>
  [...mileages].sort(
    (a, b) =>
      b.odometer - a.odometer ||
      b.recorded_date.localeCompare(a.recorded_date) ||
      b.id - a.id,
  );

const sanitizeFileName = (fileName: string): string =>
  fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const useCarStore = create<CarState>((set, get) => ({
  services: [],
  mileages: [],
  loading: false,
  error: null,

  fetchCarData: async () => {
    set({ loading: true });

    try {
      const [servicesResult, mileagesResult] = await Promise.all([
        supabase
          .from("car_services")
          .select("*")
          .order("odometer", { ascending: false })
          .order("service_date", { ascending: false })
          .order("id", { ascending: false }),
        supabase
          .from("car_mileage_updates")
          .select("*")
          .order("odometer", { ascending: false })
          .order("recorded_date", { ascending: false })
          .order("id", { ascending: false }),
      ]);

      if (servicesResult.error || mileagesResult.error) {
        console.error(
          "Erro ao buscar dados do carro:",
          servicesResult.error?.message || mileagesResult.error?.message,
        );
      }

      set({
        services: sortServices((servicesResult.data as CarService[] | null) ?? []),
        mileages: sortMileages((mileagesResult.data as CarMileage[] | null) ?? []),
        error:
          servicesResult.error || mileagesResult.error
            ? "Não foi possível carregar todos os dados do carro. Verifique se a migração do Supabase foi aplicada."
            : null,
      });
    } catch (error) {
      console.error("Erro ao buscar dados do carro:", error);
      set({ error: "Não foi possível carregar os dados do carro." });
    } finally {
      set({ loading: false });
    }
  },

  addService: async (newService, file = null) => {
    try {
      const currentMileage = getCurrentMileageInfo(get().services, get().mileages);

      if (newService.odometer < currentMileage.odometer) {
        return false;
      }

      let attachmentPath: string | null = null;

      if (file) {
        const safeName = sanitizeFileName(file.name) || "anexo";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(CAR_ATTACHMENT_BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type || undefined,
          });

        if (uploadError) {
          console.error("Erro ao enviar anexo:", uploadError.message);
          return false;
        }

        attachmentPath = path;
      }

      const { data, error } = await supabase
        .from("car_services")
        .insert([
          {
            ...newService,
            attachment_path: attachmentPath,
            attachment_name: file?.name ?? null,
          },
        ])
        .select()
        .single();

      if (error || !data) {
        console.error("Erro ao adicionar serviço:", error?.message);

        if (attachmentPath) {
          await supabase.storage
            .from(CAR_ATTACHMENT_BUCKET)
            .remove([attachmentPath]);
        }

        return false;
      }

      set({
        services: sortServices([...get().services, data as CarService]),
        error: null,
      });
      return true;
    } catch (error) {
      console.error("Erro ao adicionar serviço:", error);
      return false;
    }
  },

  addMileage: async (odometer, recordedDate) => {
    try {
      const currentMileage = getCurrentMileageInfo(get().services, get().mileages);

      if (odometer < currentMileage.odometer) {
        return false;
      }

      const { data, error } = await supabase
        .from("car_mileage_updates")
        .insert([{ odometer, recorded_date: recordedDate }])
        .select()
        .single();

      if (error || !data) {
        console.error("Erro ao atualizar quilometragem:", error?.message);
        return false;
      }

      set({
        mileages: sortMileages([...get().mileages, data as CarMileage]),
        error: null,
      });
      return true;
    } catch (error) {
      console.error("Erro ao atualizar quilometragem:", error);
      return false;
    }
  },

  deleteService: async (service) => {
    try {
      const { error } = await supabase
        .from("car_services")
        .delete()
        .eq("id", service.id);

      if (error) {
        console.error("Erro ao excluir serviço:", error.message);
        return false;
      }

      if (service.attachment_path) {
        const { error: removeError } = await supabase.storage
          .from(CAR_ATTACHMENT_BUCKET)
          .remove([service.attachment_path]);

        if (removeError) {
          console.error("Erro ao excluir anexo:", removeError.message);
        }
      }

      set({
        services: get().services.filter((item) => item.id !== service.id),
      });
      return true;
    } catch (error) {
      console.error("Erro ao excluir serviço:", error);
      return false;
    }
  },

  deleteMileage: async (id) => {
    try {
      const { error } = await supabase
        .from("car_mileage_updates")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Erro ao excluir atualização de quilometragem:", error.message);
        return false;
      }

      set({
        mileages: get().mileages.filter((mileage) => mileage.id !== id),
      });
      return true;
    } catch (error) {
      console.error("Erro ao excluir atualização de quilometragem:", error);
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));
