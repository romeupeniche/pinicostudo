import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  CAR_VEHICLE,
  CAR_VEHICLE_HEADLINE,
} from "../constants/car";
import {
  getCarAttachmentUrl,
  getCarEntryGroupKey,
  getCarEntryLabelEn,
  isInspectionEntry,
  resolveCarServiceType,
  type CarHistoryEntry,
} from "./car";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface CarReportService extends CarHistoryEntry {
  attachment_path?: string | null;
  attachment_name?: string | null;
}

interface CarReportInput {
  services: CarReportService[];
  currentOdometer: number;
  onProgress?: (message: string) => void;
}

interface ReceiptPageImage {
  dataUrl: string;
  width: number;
  height: number;
}

interface RenderedReceipt {
  service: CarReportService;
  pages: ReceiptPageImage[];
}

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const RECEIPT_CONTENT_TOP = 41;
const RECEIPT_CONTENT_BOTTOM = 283;
const RECEIPT_CONTENT_HEIGHT = RECEIPT_CONTENT_BOTTOM - RECEIPT_CONTENT_TOP;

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

const drawPinicoStudo = (doc: jsPDF): void => {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text("PinicoStudo", MARGIN, 16);
};

const renderPdfToImages = async (data: Uint8Array): Promise<ReceiptPageImage[]> => {
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;

  try {
    const images: ReceiptPageImage[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await page.render({ canvas, viewport }).promise;

      images.push({
        dataUrl: canvas.toDataURL("image/jpeg", 0.78),
        width: canvas.width,
        height: canvas.height,
      });

      page.cleanup();
    }

    return images;
  } finally {
    await loadingTask.destroy();
  }
};

const renderImageToJpeg = async (blob: Blob): Promise<ReceiptPageImage> => {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("Canvas is not supported");
  }

  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.82),
    width: canvas.width,
    height: canvas.height,
  };
};

const loadReceiptPages = async (
  service: CarReportService,
): Promise<ReceiptPageImage[]> => {
  if (!service.attachment_path) return [];

  const response = await fetch(getCarAttachmentUrl(service.attachment_path));

  if (!response.ok) {
    throw new Error(`Could not download receipt (${response.status})`);
  }

  const data = await response.blob();

  const isPdf =
    data.type === "application/pdf" ||
    service.attachment_path.toLowerCase().endsWith(".pdf") ||
    (service.attachment_name ?? "").toLowerCase().endsWith(".pdf");

  if (isPdf) {
    const buffer = new Uint8Array(await data.arrayBuffer());
    return renderPdfToImages(buffer);
  }

  return [await renderImageToJpeg(data)];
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

const ensurePageWatermark = (
  doc: jsPDF,
  watermarkedPages: Set<number>,
  pageNumber: number,
): void => {
  if (watermarkedPages.has(pageNumber)) return;
  watermarkedPages.add(pageNumber);
  drawPinicoStudo(doc);
};

const drawReceiptHeader = (
  doc: jsPDF,
  service: CarReportService,
  pageIndex: number,
  totalPages: number,
): void => {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 24);
  doc.text(getCarEntryLabelEn(service), MARGIN, 27);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 90);
  doc.text(
    `${formatReportDate(service.service_date)} • ${formatKm(service.odometer)}`,
    MARGIN,
    33,
  );

  doc.setFontSize(8.5);
  doc.setTextColor(120, 120, 130);
  doc.text(
    `Page ${pageIndex + 1} of ${totalPages}`,
    PAGE_WIDTH - MARGIN,
    27,
    { align: "right" },
  );

  doc.setDrawColor(224, 224, 228);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, 37, PAGE_WIDTH - MARGIN, 37);
};

export const generateCarReportPdf = async ({
  services,
  currentOdometer,
  onProgress,
}: CarReportInput): Promise<void> => {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const watermarkedPages = new Set<number>();

  const ensureWatermark = (pageNumber: number): void =>
    ensurePageWatermark(doc, watermarkedPages, pageNumber);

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

  ensureWatermark(1);

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 28);
  doc.text(
    "Vehicle Maintenance & Service History Report",
    PAGE_WIDTH / 2,
    30,
    { align: "center" },
  );

  // Vehicle header (left)
  doc.setFontSize(12);
  doc.setTextColor(20, 20, 24);
  doc.text(CAR_VEHICLE_HEADLINE, MARGIN, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(70, 70, 78);
  doc.text(CAR_VEHICLE.engine, MARGIN, 50);
  doc.text(`VIN: ${CAR_VEHICLE.vin}`, MARGIN, 56);

  // Emission info (right)
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 120);
  doc.text("Generated", PAGE_WIDTH - MARGIN, 44, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 28);
  doc.text(generatedLabel, PAGE_WIDTH - MARGIN, 49, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 120);
  doc.text("Current odometer", PAGE_WIDTH - MARGIN, 55, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 28);
  doc.text(formatKm(currentOdometer), PAGE_WIDTH - MARGIN, 60, { align: "right" });

  // Divider + summary
  doc.setDrawColor(224, 224, 228);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, 64, PAGE_WIDTH - MARGIN, 64);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 120);
  doc.text(`Registered services: ${actualServices.length}`, MARGIN, 69);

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
    startY: 74,
    head: [["Item", "Last Change", "Registered KM", "Date Done", "Next Change"]],
    body,
    theme: "grid",
    margin: { top: 22, left: MARGIN, right: MARGIN, bottom: 16 },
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
      ensurePageWatermark(
        pageDoc,
        watermarkedPages,
        pageDoc.getCurrentPageInfo().pageNumber,
      );
    },
  });

  const tableEnd =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 80;

  const receiptServices = [...actualServices]
    .filter((service) => !!service.attachment_path)
    .sort(compareEntriesAscending)
    .reverse();

  if (receiptServices.length > 0) {
    const renderedReceipts: RenderedReceipt[] = [];

    for (let index = 0; index < receiptServices.length; index += 1) {
      const service = receiptServices[index];
      onProgress?.(
        `Carregando comprovante ${index + 1} de ${receiptServices.length}...`,
      );

      try {
        const pages = await loadReceiptPages(service);
        renderedReceipts.push({ service, pages });
      } catch (error) {
        console.error("Erro ao carregar comprovante:", error);
        renderedReceipts.push({ service, pages: [] });
      }
    }

    onProgress?.("Montando páginas dos comprovantes...");

    // Receipts index page
    doc.addPage();
    ensureWatermark(doc.getCurrentPageInfo().pageNumber);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(24, 24, 28);
    doc.text("Receipts", PAGE_WIDTH / 2, 30, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 120);
    doc.text(
      "The attached receipt documents are reproduced on the pages below.",
      PAGE_WIDTH / 2,
      36,
      { align: "center" },
    );

    let indexY = 46;

    for (const { service, pages } of renderedReceipts) {
      if (indexY > 274) {
        doc.addPage();
        ensureWatermark(doc.getCurrentPageInfo().pageNumber);
        indexY = 46;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(24, 24, 28);
      doc.text(getCarEntryLabelEn(service), MARGIN, indexY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(90, 90, 100);
      doc.text(
        `${formatReportDate(service.service_date)} • ${formatKm(service.odometer)}${pages.length === 0 ? " • could not be loaded" : ""}`,
        MARGIN,
        indexY + 4.5,
      );

      indexY += 11;
    }

    // One page per rendered receipt page
    for (const { service, pages } of renderedReceipts) {
      if (pages.length === 0) {
        doc.addPage();
        ensureWatermark(doc.getCurrentPageInfo().pageNumber);
        drawReceiptHeader(doc, service, 0, 1);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(120, 120, 130);
        doc.text("Could not load this receipt file.", MARGIN, 50);
        continue;
      }

      pages.forEach((pageImage, pageIndex) => {
        doc.addPage();
        ensureWatermark(doc.getCurrentPageInfo().pageNumber);
        drawReceiptHeader(doc, service, pageIndex, pages.length);

        let width = CONTENT_WIDTH;
        let height = width * (pageImage.height / pageImage.width);

        if (height > RECEIPT_CONTENT_HEIGHT) {
          height = RECEIPT_CONTENT_HEIGHT;
          width = height * (pageImage.width / pageImage.height);
        }

        const x = (PAGE_WIDTH - width) / 2;
        doc.addImage(
          pageImage.dataUrl,
          "JPEG",
          x,
          RECEIPT_CONTENT_TOP,
          width,
          height,
          undefined,
          "FAST",
        );
      });
    }
  } else {
    let noteY = tableEnd + 8;

    if (noteY > 278) {
      doc.addPage();
      ensureWatermark(doc.getCurrentPageInfo().pageNumber);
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
    doc.text(`PinicoStudo • ${CAR_VEHICLE_HEADLINE}`, MARGIN, PAGE_HEIGHT - 8);
    doc.text(
      `Page ${page} of ${totalPages}`,
      PAGE_WIDTH - MARGIN,
      PAGE_HEIGHT - 8,
      { align: "right" },
    );
  }

  const fileName = `${CAR_VEHICLE_HEADLINE.replace(/\s+/g, "-")}-Maintenance-Report-${emittedAt
    .toISOString()
    .slice(0, 10)}.pdf`;

  doc.save(fileName);
};
