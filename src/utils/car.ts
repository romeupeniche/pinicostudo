import {
  CAR_ATTACHMENT_BUCKET,
  CAR_SERVICE_TYPES,
  CAR_SERVICE_TYPE_GROUPS,
  getCarServiceGroupKey,
  getCarServiceTypeByKey,
  type CarServiceType,
} from "../constants/car";
import { supabase } from "../services/supabase";

export type CarEntryType = "service" | "inspection";

export interface CarHistoryEntry {
  id: number;
  service_name: string;
  service_key: string | null;
  service_date: string;
  odometer: number;
  entry_type?: CarEntryType;
}

export interface CarMileageEntry {
  id: number;
  odometer: number;
  recorded_date: string;
}

export interface CurrentMileageInfo {
  odometer: number;
  date: string | null;
  hasRecords: boolean;
}

export interface CarDueInfo {
  type: CarServiceType;
  lastEntry: CarHistoryEntry | null;
  lastChange: CarHistoryEntry | null;
  baseOdometer: number;
  intervalApplied: number;
  dueOdometer: number;
  remaining: number;
  basedOnInspection: boolean;
  isReminder: boolean;
}

export type CarDueStatus = "overdue" | "soon" | "ok";

export const normalizeCarText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const SEARCH_VALUES = new Map<string, string[]>(
  CAR_SERVICE_TYPES.map((type) => [
    type.key,
    [type.label, type.labelEn, ...type.aliases].map(normalizeCarText),
  ]),
);

const matchesTokenPrefixes = (queryWords: string[], value: string): boolean => {
  const words = value.split(" ").filter(Boolean);
  let wordIndex = 0;

  for (const queryWord of queryWords) {
    let found = false;

    while (wordIndex < words.length) {
      const word = words[wordIndex];
      wordIndex += 1;

      if (word.startsWith(queryWord)) {
        found = true;
        break;
      }
    }

    if (!found) return false;
  }

  return true;
};

const scoreServiceType = (type: CarServiceType, normalizedQuery: string): number => {
  if (!normalizedQuery) return 0;

  const queryWords = normalizedQuery.split(" ").filter(Boolean);
  let score = 0;

  for (const value of SEARCH_VALUES.get(type.key) ?? []) {
    if (value === normalizedQuery) {
      score = Math.max(score, 1000);
    } else if (value.startsWith(normalizedQuery)) {
      score = Math.max(score, 800);
    } else if (matchesTokenPrefixes(queryWords, value)) {
      score = Math.max(score, 600);
    } else if (value.includes(normalizedQuery)) {
      score = Math.max(score, 400);
    }
  }

  return score;
};

export const searchCarServiceTypes = (query: string): CarServiceType[] => {
  const normalizedQuery = normalizeCarText(query);

  if (!normalizedQuery) return CAR_SERVICE_TYPES;

  return CAR_SERVICE_TYPES.map((type) => ({
    type,
    score: scoreServiceType(type, normalizedQuery),
  }))
    .filter((result) => result.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.type.interval - b.type.interval ||
        a.type.label.localeCompare(b.type.label),
    )
    .map((result) => result.type);
};

export const findCarServiceTypeByExactName = (value: string): CarServiceType | null => {
  const normalizedValue = normalizeCarText(value);

  if (!normalizedValue) return null;

  return (
    CAR_SERVICE_TYPES.find((type) =>
      [type.label, type.labelEn].some(
        (name) => normalizeCarText(name) === normalizedValue,
      ),
    ) ?? null
  );
};

export const getUniqueCarServiceType = (value: string): CarServiceType | null => {
  const normalizedQuery = normalizeCarText(value);

  if (!normalizedQuery) return null;

  const results = CAR_SERVICE_TYPES.map((type) => ({
    type,
    score: scoreServiceType(type, normalizedQuery),
  }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score);

  if (results.length === 0) return null;

  const topResult = results[0];

  if (topResult.score < 600) return null;

  const topScoreCount = results.filter(
    (result) => result.score === topResult.score,
  ).length;

  return topScoreCount === 1 ? topResult.type : null;
};

export const resolveCarServiceType = (
  service: Pick<CarHistoryEntry, "service_key" | "service_name">,
): CarServiceType | null =>
  getCarServiceTypeByKey(service.service_key) ??
  findCarServiceTypeByExactName(service.service_name);

export const getCarEntryLabelEn = (entry: CarHistoryEntry): string =>
  resolveCarServiceType(entry)?.labelEn ?? entry.service_name;

export const getCarEntryGroupKey = (entry: CarHistoryEntry): string => {
  const type = resolveCarServiceType(entry);
  return type ? getCarServiceGroupKey(type) : normalizeCarText(entry.service_name);
};

export const formatOdometer = (value: number): string =>
  `${Math.round(value).toLocaleString("pt-BR")} km`;

export const formatCarDate = (date: string): string => {
  if (!date) return "";

  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;

  return `${day}/${month}/${year}`;
};

export const getCurrentMileageInfo = (
  services: CarHistoryEntry[],
  mileages: CarMileageEntry[],
): CurrentMileageInfo => {
  const records = [
    ...services.map((service) => ({
      odometer: service.odometer,
      date: service.service_date,
      id: service.id,
    })),
    ...mileages.map((mileage) => ({
      odometer: mileage.odometer,
      date: mileage.recorded_date,
      id: mileage.id,
    })),
  ];

  if (records.length === 0) {
    return { odometer: 0, date: null, hasRecords: false };
  }

  const best = records.reduce((current, record) => {
    if (record.odometer > current.odometer) return record;

    if (record.odometer === current.odometer) {
      if (record.date > current.date) return record;

      if (record.date === current.date && record.id > current.id) return record;
    }

    return current;
  });

  return { odometer: best.odometer, date: best.date, hasRecords: true };
};

export const isInspectionEntry = (
  entry: Pick<CarHistoryEntry, "entry_type">,
): boolean => entry.entry_type === "inspection";

export const isReminderCarServiceType = (
  type: CarServiceType | null,
): boolean => type?.reportable === false;

export const isReminderEntry = (entry: CarHistoryEntry): boolean =>
  isReminderCarServiceType(resolveCarServiceType(entry));

/** Actual services that belong in the maintenance report (excludes inspections/reminders). */
export const isReportableCarServiceEntry = (entry: CarHistoryEntry): boolean =>
  !isInspectionEntry(entry) && !isReminderEntry(entry);

const getLatestCarEntry = (
  entries: CarHistoryEntry[],
): CarHistoryEntry | null =>
  entries.reduce<CarHistoryEntry | null>((latest, entry) => {
    if (!latest) return entry;

    if (entry.odometer > latest.odometer) return entry;

    if (entry.odometer === latest.odometer) {
      if (entry.service_date > latest.service_date) return entry;

      if (entry.service_date === latest.service_date && entry.id > latest.id) {
        return entry;
      }
    }

    return latest;
  }, null);

const getCarEntryInterval = (
  type: CarServiceType,
  entry: CarHistoryEntry | null,
): number =>
  entry && isInspectionEntry(entry)
    ? Math.max(1, Math.round(type.interval / 2))
    : type.interval;

export const getCarDueServices = (
  services: CarHistoryEntry[],
  currentOdometer: number,
): CarDueInfo[] =>
  CAR_SERVICE_TYPE_GROUPS.map((typeGroup) => {
    const groupKeys = new Set(typeGroup.map((type) => type.key));
    const typeEntries = services.filter((service) => {
      const resolved = resolveCarServiceType(service);
      return resolved ? groupKeys.has(resolved.key) : false;
    });

    const lastEntry = getLatestCarEntry(typeEntries);
    const lastChange = getLatestCarEntry(
      typeEntries.filter((entry) => !isInspectionEntry(entry)),
    );

    // The interval follows the variant that was actually used most recently
    // (e.g. copper/nickel spark plugs vs. iridium spark plugs).
    const type =
      (lastEntry ? resolveCarServiceType(lastEntry) : null) ?? typeGroup[0];

    const baseOdometer = lastEntry?.odometer ?? 0;
    const intervalApplied = getCarEntryInterval(type, lastEntry);
    const dueOdometer = baseOdometer + intervalApplied;

    return {
      type,
      lastEntry,
      lastChange,
      baseOdometer,
      intervalApplied,
      dueOdometer,
      remaining: dueOdometer - currentOdometer,
      basedOnInspection: !!lastEntry && isInspectionEntry(lastEntry),
      isReminder: isReminderCarServiceType(type),
    };
  }).sort(
    (a, b) =>
      a.dueOdometer - b.dueOdometer ||
      a.type.interval - b.type.interval ||
      a.type.label.localeCompare(b.type.label),
  );

export const getCarDueStatus = (due: CarDueInfo): CarDueStatus => {
  if (due.remaining < 0) return "overdue";

  if (due.remaining <= Math.max(500, due.intervalApplied * 0.1)) return "soon";

  return "ok";
};

export const formatCarRemaining = (due: CarDueInfo): string => {
  if (due.remaining < 0) return `${formatOdometer(Math.abs(due.remaining))} em atraso`;
  if (due.remaining === 0) return "Vence agora";
  return `Faltam ${formatOdometer(due.remaining)}`;
};

export const getCarAttachmentUrl = (path: string): string =>
  supabase.storage.from(CAR_ATTACHMENT_BUCKET).getPublicUrl(path).data.publicUrl;
