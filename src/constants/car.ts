export interface CarServiceType {
  key: string;
  label: string;
  labelEn: string;
  interval: number;
  aliases: string[];
  /** Types sharing a group are treated as the same physical service (e.g. spark plug variants). */
  group?: string;
  /** When false, this is a reminder only and must not appear in the PDF report. */
  reportable?: boolean;
}

export const CAR_ATTACHMENT_BUCKET = "car-receipts";

export const MAX_CAR_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const CAR_ATTACHMENT_ACCEPT = "application/pdf,.pdf";

export const isPdfFile = (file: File): boolean =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

export const CAR_VEHICLE = {
  make: "Kia",
  model: "Rio LX",
  year: "2015",
  engine: "1.6L GDI Automatic",
  vin: "KNADM4A30F6517663",
} as const;

export const CAR_VEHICLE_HEADLINE = `${CAR_VEHICLE.make} ${CAR_VEHICLE.model} ${CAR_VEHICLE.year}`;

export const CAR_SERVICE_TYPES: CarServiceType[] = [
  {
    key: "engine_oil_filter",
    label: "Óleo e Filtro do Motor",
    labelEn: "Engine Oil and Filter",
    interval: 7000,
    aliases: [
      "oleo",
      "oleo do motor",
      "oleo motor",
      "filtro de oleo",
      "motor oil",
      "engine oil",
      "oil",
      "oil filter",
    ],
  },
  {
    key: "transmission_fluid",
    label: "Fluido de Transmissão",
    labelEn: "Transmission Fluid",
    interval: 45000,
    aliases: [
      "transmissao",
      "fluido de transmissao",
      "oleo de transmissao",
      "transmission",
      "atf",
    ],
  },
  {
    key: "spark_plugs_iridium",
    group: "spark_plugs",
    label: "Velas (Iridium)",
    labelEn: "Spark Plugs (Iridium)",
    interval: 90000,
    aliases: [
      "vela iridium",
      "velas iridium",
      "iridium",
      "spark plug iridium",
      "iridium spark plug",
    ],
  },
  {
    key: "spark_plugs_copper_nickel",
    group: "spark_plugs",
    label: "Velas (Cobre/Níquel)",
    labelEn: "Spark Plugs (Copper/Nickel)",
    interval: 35000,
    aliases: [
      "vela cobre",
      "velas cobre",
      "vela niquel",
      "velas niquel",
      "cobre",
      "niquel",
      "copper",
      "nickel",
      "spark plug copper",
      "copper spark plug",
    ],
  },
  {
    key: "pcv_valve",
    label: "Válvula PCV",
    labelEn: "PCV Valve",
    interval: 45000,
    aliases: ["pcv", "valvula pcv", "pcv valve"],
  },
  {
    key: "engine_air_filter",
    label: "Filtro de Ar do Motor",
    labelEn: "Engine Air Filter",
    interval: 20000,
    aliases: [
      "filtro ar motor",
      "filtro de ar motor",
      "filtro do motor",
      "engine air filter",
      "air filter",
    ],
  },
  {
    key: "cabin_air_filter",
    label: "Filtro de Ar da Cabine",
    labelEn: "Cabin Air Filter",
    interval: 20000,
    aliases: [
      "filtro cabine",
      "filtro de cabine",
      "filtro ar cabine",
      "filtro de ar da cabine",
      "cabin filter",
      "cabin air filter",
    ],
  },
  {
    key: "brake_fluid",
    label: "Fluido de Freio",
    labelEn: "Brake Fluid",
    interval: 40000,
    aliases: ["freio", "oleo de freio", "brake", "brake fluid"],
  },
  {
    key: "engine_coolant",
    label: "Fluido de Arrefecimento",
    labelEn: "Engine Coolant",
    interval: 60000,
    aliases: [
      "arrefecimento",
      "fluido de arrefecimento",
      "oleo de arrefecimento",
      "coolant",
      "antifreeze",
      "radiador",
    ],
  },
  {
    key: "tire_rotation",
    label: "Rodízio de Pneus",
    labelEn: "Tire Rotation",
    interval: 10000,
    reportable: false,
    aliases: ["pneu", "pneus", "rodizio", "rodizio de pneus", "tire", "tyre", "tire rotation"],
  },
];

export const getCarServiceTypeByKey = (key: string | null): CarServiceType | null =>
  key ? CAR_SERVICE_TYPES.find((type) => type.key === key) ?? null : null;

export const getCarServiceGroupKey = (type: CarServiceType): string =>
  type.group ?? type.key;

/** Service types that describe the same physical item, keyed by group. */
export const CAR_SERVICE_TYPE_GROUPS: CarServiceType[][] = (() => {
  const groups = new Map<string, CarServiceType[]>();

  for (const type of CAR_SERVICE_TYPES) {
    const groupKey = getCarServiceGroupKey(type);
    const existing = groups.get(groupKey);

    if (existing) existing.push(type);
    else groups.set(groupKey, [type]);
  }

  return Array.from(groups.values());
})();
