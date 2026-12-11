import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { CAR_VEHICLE, CAR_VEHICLE_HEADLINE } from "../constants/car";
import {
  getCarEntryGroupKey,
  getCarEntryLabelEn,
  isInspectionEntry,
  resolveCarServiceType,
  type CarHistoryEntry,
} from "./car";

export interface CarReportService extends CarHistoryEntry {
  attachment_path?: string | null;
  attachment_name?: string | null;
}

interface CarReportInput {
  services: CarReportService[];
  currentOdometer: number;
}

const PAGE_WIDTH = 210;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const formatKm = (value: number): string =>
  `${Math.round(value).toLocaleString("en-US")} km`;

const formatReportDate = (date: string): string => {
  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) return date;

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const compareEntriesAscending = (a: CarHistoryEntry, b: CarHistoryEntry): number =>
  a.service_date.localeCompare(b.service_date) ||
  a.odometer - b.odometer ||
  a.id - b.id;

const drawWatermark = (doc: jsPDF): void => {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(236, 236, 236);
  doc.text("PinicoStudo", MARGIN, 24);
};

const buildServiceRows = (services: CarReportService[]) => {
  const actualServices = services.filter((service) => !isInspectionEntry(service));
  const ascending = [...actualServices].sort(compareEntriesAscending);

  const lastChangeByGroup = new Map<string, number>();

  const rowsAscending = ascending.map((service) => {
    const groupKey = getCarEntryGroupKey(service);
    const lastChange = lastChangeByGroup.get(groupKey);
    lastChangeByGroup.set(groupKey, service.odometer);

    const type = resolveCarServiceType(service);

    return {
      service,
      lastChange,
      nextChange: type ? service.odometer + type.interval : null,
    };
  });

  return {
    actualServices,
    rows: rowsAscending.reverse(),
  };
};

export const generateCarReportPdf = ({
  services,
  currentOdometer,
}: CarReportInput): void => {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const watermarkedPages = new Set<number>();

  const ensureWatermark = (target: jsPDF, pageNumber: number): void => {
    if (watermarkedPages.has(pageNumber)) return;
    watermarkedPages.add(pageNumber);
    drawWatermark(target);
  };

  const emittedAt = new Date();
  const generatedLabel = emittedAt.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const { actualServices, rows } = buildServiceRows(services);

  ensureWatermark(doc, 1);

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 28);
  doc.text(
    "Vehicle Maintenance & Service History Report",
    PAGE_WIDTH / 2,
    34,
    { align: "center" },
  );

  // Vehicle header (left)
  doc.setFontSize(12);
  doc.setTextColor(20, 20, 24);
  doc.text(CAR_VEHICLE_HEADLINE, MARGIN, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(70, 70, 78);
  doc.text(CAR_VEHICLE.engine, MARGIN, 54);
  doc.text(`VIN: ${CAR_VEHICLE.vin}`, MARGIN, 60);

  // Emission info (right)
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 120);
  doc.text("Generated", PAGE_WIDTH - MARGIN, 48, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 28);
  doc.text(generatedLabel, PAGE_WIDTH - MARGIN, 53, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 120);
  doc.text("Current odometer", PAGE_WIDTH - MARGIN, 59, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 28);
  doc.text(formatKm(currentOdometer), PAGE_WIDTH - MARGIN, 64, { align: "right" });

  // Divider + summary
  doc.setDrawColor(224, 224, 228);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, 68, PAGE_WIDTH - MARGIN, 68);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 120);
  doc.text(
    `Registered services: ${actualServices.length}`,
    MARGIN,
    73,
  );

  const body =
    rows.length > 0
      ? rows.map(({ service, lastChange, nextChange }) => [
          getCarEntryLabelEn(service),
          lastChange !== undefined ? formatKm(lastChange) : "-",
          formatKm(service.odometer),
          formatReportDate(service.service_date),
          nextChange !== null ? formatKm(nextChange) : "-",
        ])
      : [["No services registered yet.", "-", "-", "-", "-"]];

  autoTable(doc, {
    startY: 78,
    head: [["Item", "Last Change", "Registered KM", "Date Done", "Next Change"]],
    body,
    theme: "grid",
    margin: { left: MARGIN, right: MARGIN },
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 2.5,
      textColor: [30, 30, 36],
      lineColor: [224, 224, 228],
      lineWidth: 0.1,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [24, 24, 28],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "left",
    },
    alternateRowStyles: { fillColor: [246, 247, 249] },
    columnStyles: {
      0: { cellWidth: CONTENT_WIDTH * 0.34 },
      1: { cellWidth: CONTENT_WIDTH * 0.155, halign: "right" },
      2: { cellWidth: CONTENT_WIDTH * 0.165, halign: "right" },
      3: { cellWidth: CONTENT_WIDTH * 0.165, halign: "center" },
      4: { cellWidth: CONTENT_WIDTH * 0.175, halign: "right" },
    },
    willDrawPage: (data) => {
      const pageDoc = data.doc as unknown as jsPDF;
      ensureWatermark(pageDoc, pageDoc.getCurrentPageInfo().pageNumber);
    },
  });

  const receipts = [...actualServices]
    .filter((service) => !!service.attachment_path)
    .sort(compareEntriesAscending)
    .reverse();

  const tableEnd =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 80;

  if (receipts.length > 0) {
    doc.addPage();
    ensureWatermark(doc, doc.getCurrentPageInfo().pageNumber);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(24, 24, 28);
    doc.text("Receipts", PAGE_WIDTH / 2, 24, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 120);
    doc.text(
      "Proof documents attached to each registered service.",
      PAGE_WIDTH / 2,
      30,
      { align: "center" },
    );

    autoTable(doc, {
      startY: 36,
      head: [["Service", "Date Done", "Odometer"]],
      body: receipts.map((service) => [
        getCarEntryLabelEn(service),
        formatReportDate(service.service_date),
        formatKm(service.odometer),
      ]),
      theme: "grid",
      margin: { left: MARGIN, right: MARGIN },
      styles: {
        font: "helvetica",
        fontSize: 9,
        cellPadding: 2.5,
        textColor: [30, 30, 36],
        lineColor: [224, 224, 228],
        lineWidth: 0.1,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [24, 24, 28],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "left",
      },
      alternateRowStyles: { fillColor: [246, 247, 249] },
      columnStyles: {
        0: { cellWidth: CONTENT_WIDTH * 0.5 },
        1: { cellWidth: CONTENT_WIDTH * 0.25, halign: "center" },
        2: { cellWidth: CONTENT_WIDTH * 0.25, halign: "right" },
      },
      willDrawPage: (data) => {
        const pageDoc = data.doc as unknown as jsPDF;
        ensureWatermark(pageDoc, pageDoc.getCurrentPageInfo().pageNumber);
      },
    });
  } else {
    let noteY = tableEnd + 8;

    if (noteY > 278) {
      doc.addPage();
      ensureWatermark(doc, doc.getCurrentPageInfo().pageNumber);
      noteY = 24;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 120);
    doc.text("No receipts attached to the registered services.", MARGIN, noteY);
  }

  // Footer + page numbering on every page
  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 150);
    doc.text(`PinicoStudo • ${CAR_VEHICLE_HEADLINE}`, MARGIN, 289);
    doc.text(`Page ${page} of ${totalPages}`, PAGE_WIDTH - MARGIN, 289, {
      align: "right",
    });
  }

  const fileName = `${CAR_VEHICLE_HEADLINE.replace(/\s+/g, "-")}-Maintenance-Report-${emittedAt
    .toISOString()
    .slice(0, 10)}.pdf`;

  doc.save(fileName);
};
