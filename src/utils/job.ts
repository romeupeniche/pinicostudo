import { format } from "date-fns";

export const toDateInputValue = (date: Date = new Date()): string =>
  format(date, "yyyy-MM-dd");

export const formatCurrency = (value: number): string =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatHours = (hours: number): string => {
  const totalMinutes = Math.round(Math.max(0, hours) * 60);
  const fullHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (minutes === 0) return `${fullHours}h`;
  return `${fullHours}h ${minutes}min`;
};

export const formatClockTime = (time: string): string => time.slice(0, 5);

export const formatShiftDate = (date: string): string => {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
};

export const roundMoney = (value: number): number =>
  Math.round(value * 100) / 100;

export const roundHours = (value: number): number =>
  Math.round(value * 100) / 100;
