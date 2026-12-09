import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  GeneratedReportData,
  GroundwaterRecord,
  StatisticalSummary,
} from '../types/groundwater';
import { formatDateDisplay, formatDateTimeDisplay, formatNumber } from './formatters';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCsv(
  records: GroundwaterRecord[],
  filename = 'groundwater-records.csv'
): void {
  const headers = [
    'Observation ID',
    'Observation Date',
    'Station Code',
    'Station Name',
    'State',
    'District',
    'Season',
    'Agency',
    'Measurement Source',
    'Mean Depth (m bgl)',
    'Min Depth (m bgl)',
    'Max Depth (m bgl)',
    'Raw Readings',
    'Condition Status',
  ];

  const rows = records.map((r) =>
    [
      r.id,
      r.observationDate,
      r.stationCode,
      r.stationName,
      r.stateName,
      r.districtName,
      r.season,
      r.agency ?? 'CGWB',
      r.measurementSource ?? 'Telemetry_6Hourly',
      r.waterLevelMbgl,
      r.minLevelMbgl,
      r.maxLevelMbgl,
      r.readingCount,
      r.status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRecordsToExcel(
  records: GroundwaterRecord[],
  summary?: StatisticalSummary,
  filename = 'groundwater-records.xlsx'
): void {
  const workbook = XLSX.utils.book_new();

  const dataRows = records.map((r) => ({
    'Observation ID': r.id,
    'Observation Date': r.observationDate,
    'Station Code': r.stationCode,
    'Station Name': r.stationName,
    State: r.stateName,
    District: r.districtName,
    Season: r.season,
    Agency: r.agency ?? 'CGWB',
    Source: r.measurementSource ?? 'Telemetry_6Hourly',
    'Mean Depth (m bgl)': r.waterLevelMbgl,
    'Min Depth (m bgl)': r.minLevelMbgl,
    'Max Depth (m bgl)': r.maxLevelMbgl,
    'Raw Readings': r.readingCount,
    Status: r.status,
  }));

  const dataSheet = XLSX.utils.json_to_sheet(dataRows);
  dataSheet['!cols'] = [
    { wch: 24 },
    { wch: 15 },
    { wch: 16 },
    { wch: 30 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 8 },
    { wch: 12 },
    { wch: 14 },
    { wch: 15 },
  ];
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Groundwater Data');

  if (summary) {
    const summaryRows = [
      { Metric: 'Record Count', Value: summary.count, Unit: 'observations' },
      { Metric: 'Minimum', Value: summary.min, Unit: summary.unit },
      { Metric: 'Maximum', Value: summary.max, Unit: summary.unit },
      { Metric: 'Mean (Average)', Value: summary.mean, Unit: summary.unit },
      { Metric: 'Median', Value: summary.median, Unit: summary.unit },
      { Metric: 'Standard Deviation', Value: summary.stdDev, Unit: summary.unit },
      {
        Metric: 'Dataset Notice',
        Value: 'Simulated Demonstration Dataset',
        Unit: 'Frontend Mock',
      },
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 24 }, { wch: 32 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Statistical Summary');
  }

  XLSX.writeFile(workbook, filename);
}

/**
 * Converts a mounted Recharts SVG inside a wrapper container into a PNG data URL
 * so PDF reports include actual visual hydrographs.
 */
async function captureChartSvgToPng(
  container: HTMLElement | null
): Promise<{ dataUrl: string; aspectRatio: number } | null> {
  if (!container) return null;
  const svgElement =
    container.querySelector('svg.recharts-surface') ||
    container.querySelector('.recharts-wrapper svg');
  if (!svgElement) return null;

  const rect = svgElement.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const cloned = svgElement.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(rect.width));
  cloned.setAttribute('height', String(rect.height));

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = rect.width * scale;
      canvas.height = rect.height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(null);
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, rect.width, rect.height);
      const dataUrl = canvas.toDataURL('image/png');
      URL.revokeObjectURL(url);
      resolve({ dataUrl, aspectRatio: rect.height / rect.width });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function exportReportToPdf(
  report: GeneratedReportData,
  chartContainer: HTMLElement | null
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(22, 58, 95); // #163A5F navy
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('HydroStrata — Groundwater Intelligence Platform', margin, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(report.title, margin, 18);

  doc.setFontSize(8.5);
  doc.text(`Report ID: ${report.reportId}`, pageWidth - margin, 11, {
    align: 'right',
  });
  doc.text(
    `Generated: ${formatDateTimeDisplay(report.generatedAt)}`,
    pageWidth - margin,
    18,
    { align: 'right' }
  );

  let cursorY = 34;

  // Dataset / Scope Notice
  doc.setFillColor(238, 248, 244);
  doc.setDrawColor(198, 229, 212);
  doc.roundedRect(margin, cursorY, contentWidth, 10, 1.5, 1.5, 'FD');
  doc.setTextColor(25, 89, 68);
  doc.setFontSize(8);
  doc.text(
    report.isMockData
      ? 'ML PREVIEW NOTICE: Observations derive from the 5-state CSV dataset; ML projection uses deterministic demo mode.'
      : 'DATASET BRIEFING: Figures compiled from groundwater_best_5states_3yrs.csv (2023-2025, 5 Indian states).',
    margin + 3,
    cursorY + 6.2
  );
  cursorY += 15;

  // Scope & Filter Summary
  doc.setTextColor(19, 35, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Scope & Selected Parameters', margin, cursorY);
  cursorY += 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2, textColor: [19, 35, 44] },
    headStyles: { fillColor: [242, 244, 241], textColor: [19, 35, 44], fontStyle: 'bold' },
    body: [
      ['Coverage Scope', report.scopeLabel, 'Stations Included', String(report.stationCount)],
      [
        'Observation Window',
        `${formatDateDisplay(report.filters.startDate)} to ${formatDateDisplay(report.filters.endDate)}`,
        'Total Observations',
        String(report.summary.count),
      ],
    ],
  });

  cursorY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Statistical Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Statistical Summary (Depth to Water Level)', margin, cursorY);
  cursorY += 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.4, halign: 'center' },
    headStyles: { fillColor: [22, 58, 95], textColor: [255, 255, 255] },
    head: [['Minimum', 'Average (Mean)', 'Median', 'Maximum', 'Std. Dev.', 'Pre/Post Recharge']],
    body: [
      [
        `${formatNumber(report.summary.min)} m bgl`,
        `${formatNumber(report.summary.mean)} m bgl`,
        `${formatNumber(report.summary.median)} m bgl`,
        `${formatNumber(report.summary.max)} m bgl`,
        `${formatNumber(report.summary.stdDev)} m`,
        report.rechargeDeltaMeters !== null
          ? `${report.rechargeDeltaMeters >= 0 ? '+' : ''}${formatNumber(report.rechargeDeltaMeters)} m`
          : 'N/A',
      ],
    ],
  });

  cursorY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Chart Snapshot
  const chartImg = await captureChartSvgToPng(chartContainer);
  if (chartImg) {
    const imgHeight = Math.min(68, contentWidth * chartImg.aspectRatio);
    if (cursorY + imgHeight + 14 > 278) {
      doc.addPage();
      cursorY = 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Analytical Visualization', margin, cursorY);
    cursorY += 3;
    doc.setDrawColor(226, 231, 228);
    doc.rect(margin, cursorY, contentWidth, imgHeight + 2);
    doc.addImage(
      chartImg.dataUrl,
      'PNG',
      margin + 1,
      cursorY + 1,
      contentWidth - 2,
      imgHeight
    );
    cursorY += imgHeight + 9;
  }

  // Key Findings
  if (cursorY + 34 > 278) {
    doc.addPage();
    cursorY = 16;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Key Analytical Findings', margin, cursorY);
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  report.keyFindings.forEach((finding) => {
    const lines = doc.splitTextToSize(`• ${finding}`, contentWidth - 2);
    if (cursorY + lines.length * 4.5 > 278) {
      doc.addPage();
      cursorY = 16;
    }
    doc.text(lines, margin + 1, cursorY);
    cursorY += lines.length * 4.5 + 1.5;
  });

  cursorY += 4;

  // ML Performance Summary (when ML Prediction report is selected)
  if (report.predictionResult) {
    if (cursorY + 28 > 278) {
      doc.addPage();
      cursorY = 16;
    }
    const pr = report.predictionResult;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      `4b. ML Forecast Summary (${pr.model.shortName} — ${pr.horizonMonths} Months)`,
      margin,
      cursorY
    );
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.2, halign: 'center' },
      headStyles: { fillColor: [86, 69, 150], textColor: [255, 255, 255] },
      head: [['Target Station', 'MAE', 'RMSE', 'R² Score', 'Projected End Level']],
      body: [
        [
          pr.station.name,
          `${formatNumber(pr.metrics.mae)} m`,
          `${formatNumber(pr.metrics.rmse)} m`,
          formatNumber(pr.metrics.rSquared, 3),
          `${formatNumber(pr.metrics.projectedEndLevelMbgl)} m bgl`,
        ],
      ],
    });

    cursorY =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY +
      8;
  }

  // Observation Records Sample Table (up to 40 rows for crisp PDF sizing)
  if (report.tableRows.length > 0) {
    if (cursorY + 30 > 278) {
      doc.addPage();
      cursorY = 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      `5. Observation Extract (Showing ${Math.min(40, report.tableRows.length)} of ${report.tableRows.length} records)`,
      margin,
      cursorY
    );
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 7.5, cellPadding: 1.8 },
      headStyles: { fillColor: [29, 120, 116], textColor: [255, 255, 255] },
      head: [['Date', 'Station', 'District', 'Season', 'Mean (m bgl)', 'Range (m)', 'Readings', 'Status']],
      body: report.tableRows.slice(0, 40).map((r) => [
        r.observationDate,
        r.stationName,
        r.districtName,
        r.season,
        formatNumber(r.waterLevelMbgl),
        `${formatNumber(r.minLevelMbgl, 1)}–${formatNumber(r.maxLevelMbgl, 1)}`,
        String(r.readingCount),
        r.status,
      ]),
    });
  }

  doc.save(`${report.reportId.toLowerCase()}.pdf`);
}
