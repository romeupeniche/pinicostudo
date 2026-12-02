import { HOURLY_RATE } from "../constants/job";
import {
  formatClockTime,
  formatCurrency,
  formatHours,
  roundHours,
  roundMoney,
} from "./job";

export interface HoursShift {
  id: number;
  work_date: string;
  clock_in: string;
  clock_out: string;
  hours_worked: number;
}

export interface HoursPayment {
  id: number;
  amount: number;
  received_date: string;
}

export interface ShiftValue {
  shift: HoursShift;
  value: number;
}

export interface PaymentBreakdown {
  totalHours: number;
  totalValue: number;
  totalPaid: number;
  remainingValue: number;
  fullUnpaid: ShiftValue[];
  partial: (ShiftValue & { remainingValue: number }) | null;
}

const getShiftValue = (shift: HoursShift): number =>
  roundMoney(Number(shift.hours_worked) * HOURLY_RATE);

const getPaymentTotal = (payments: HoursPayment[]): number =>
  roundMoney(
    payments.reduce((total, payment) => total + Number(payment.amount), 0),
  );

// Payments are applied to the oldest shifts first (FIFO). The first shift that
// cannot be covered completely becomes the partial remainder, and every newer
// shift stays fully unpaid.
export const getPaymentBreakdown = (
  shifts: HoursShift[],
  payments: HoursPayment[],
): PaymentBreakdown => {
  const totalHours = roundHours(
    shifts.reduce((total, shift) => total + Number(shift.hours_worked), 0),
  );
  const totalValue = roundMoney(
    shifts.reduce((total, shift) => total + getShiftValue(shift), 0),
  );
  const totalPaid = getPaymentTotal(payments);

  const oldestFirst = [...shifts].sort(
    (a, b) =>
      a.work_date.localeCompare(b.work_date) ||
      a.clock_in.localeCompare(b.clock_in) ||
      a.id - b.id,
  );

  const fullUnpaid: ShiftValue[] = [];
  let partial: PaymentBreakdown["partial"] = null;
  let paidLeft = totalPaid;

  for (const shift of oldestFirst) {
    const value = getShiftValue(shift);

    if (paidLeft <= 0) {
      fullUnpaid.push({ shift, value });
      continue;
    }

    if (paidLeft >= value) {
      paidLeft = roundMoney(paidLeft - value);
      continue;
    }

    partial = {
      shift,
      value,
      remainingValue: roundMoney(value - paidLeft),
    };
    paidLeft = 0;
  }

  fullUnpaid.sort(
    (a, b) =>
      b.shift.work_date.localeCompare(a.shift.work_date) ||
      b.shift.clock_in.localeCompare(a.shift.clock_in) ||
      b.shift.id - a.shift.id,
  );

  const remainingValue = roundMoney(
    fullUnpaid.reduce((total, item) => total + item.value, 0) +
      (partial?.remainingValue ?? 0),
  );

  return {
    totalHours,
    totalValue,
    totalPaid,
    remainingValue,
    fullUnpaid,
    partial,
  };
};

const ENGLISH_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const formatCopyDate = (date: string): string => {
  const [year, month, day] = date.split("-").map(Number);
  return `${String(day).padStart(2, "0")}/${ENGLISH_MONTHS[month - 1]}/${String(year).slice(-2)}`;
};

const formatPaymentsForNote = (payments: HoursPayment[]): string =>
  [...payments]
    .sort(
      (a, b) =>
        a.received_date.localeCompare(b.received_date) || a.id - b.id,
    )
    .map(
      (payment) =>
        `${formatCurrency(Number(payment.amount))} on ${formatCopyDate(payment.received_date)}`,
    )
    .join(", ");

export const buildUnpaidHoursText = (
  shifts: HoursShift[],
  payments: HoursPayment[],
  includePrices = false,
): string => {
  const breakdown = getPaymentBreakdown(shifts, payments);

  if (breakdown.remainingValue <= 0) return "";

  const lines = breakdown.fullUnpaid.map(({ shift, value }) => {
    const price = includePrices ? ` | ${formatCurrency(value)}` : "";
    return `(${formatCopyDate(shift.work_date)}) ${formatClockTime(shift.clock_in)} - ${formatClockTime(shift.clock_out)} | ${formatHours(Number(shift.hours_worked))}${price}`;
  });

  if (breakdown.partial) {
    const paidText = formatPaymentsForNote(payments);

    lines.push(
      `Not paid remaining: ${formatCurrency(breakdown.partial.remainingValue)} for day ${formatCopyDate(breakdown.partial.shift.work_date)}${paidText ? ` (paid ${paidText})` : ""}`,
    );
  }

  return lines.join("\n");
};
