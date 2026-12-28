import * as XLSX from 'xlsx';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  HeadingLevel,
  PageOrientation,
  BorderStyle,
} from 'docx';
import { COMPANY_HEADER } from './pdfExportUtils';

export interface ExportSheet {
  name: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  numericCols?: number[];
}

export interface MultiFormatExportDataset {
  fileBaseName: string;
  title: string;
  subtitle?: string;
  filtersText?: string;
  orientation?: 'portrait' | 'landscape';
  sheets: ExportSheet[];
}

/** Sanitize string for Windows-safe filenames */
export const sanitizeExportFilename = (raw: string): string => {
  return raw
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 120);
};

/** Protect Excel cells against spreadsheet formula injection */
const sanitizeExcelCell = (val: string | number | null | undefined): string | number => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
};

/** Export native Microsoft Excel (.xlsx) workbook with one or more sheets */
export const exportDatasetToExcel = (dataset: MultiFormatExportDataset): string => {
  const wb = XLSX.utils.book_new();
  const generatedAt = new Date().toLocaleString('en-GB');

  for (const sheet of dataset.sheets) {
    const safeName = (sheet.name || 'Sheet').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet';
    const metaRows: (string | number)[][] = [
      [COMPANY_HEADER.name],
      [dataset.title],
      [`Generated: ${generatedAt}${dataset.filtersText ? ` | Filters: ${dataset.filtersText}` : ''}`],
      [],
      sheet.headers,
      ...sheet.rows.map((row) => row.map(sanitizeExcelCell)),
    ];

    const ws = XLSX.utils.aoa_to_sheet(metaRows);

    // Compute readable column widths
    const colWidths = sheet.headers.map((h, colIdx) => {
      let maxLen = String(h || '').length;
      for (const r of sheet.rows.slice(0, 200)) {
        const len = String(r[colIdx] ?? '').length;
        if (len > maxLen) maxLen = len;
      }
      return { wch: Math.min(48, Math.max(10, maxLen + 3)) };
    });
    ws['!cols'] = colWidths;

    // AutoFilter on header row (row index 4 => Excel row 5)
    if (sheet.headers.length > 0 && sheet.rows.length > 0) {
      const lastCol = XLSX.utils.encode_col(sheet.headers.length - 1);
      const lastRow = 5 + sheet.rows.length;
      ws['!autofilter'] = { ref: `A5:${lastCol}${lastRow}` };
    }

    // Freeze header rows (supports Excel & SheetJS viewers)
    (ws as any)['!freeze'] = { xSplit: 0, ySplit: 5 };
    (ws as any)['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 5 }];

    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }

  const filename = `${sanitizeExportFilename(dataset.fileBaseName)}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
};

/** Export native editable Microsoft Word (.docx) document */
export const exportDatasetToWord = async (dataset: MultiFormatExportDataset): Promise<string> => {
  const generatedAt = new Date().toLocaleString('en-GB');
  const isLandscape = dataset.orientation !== 'portrait';

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: COMPANY_HEADER.name,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `${COMPANY_HEADER.address} | Tel: ${COMPANY_HEADER.phones}`, size: 16, color: '475569' }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      text: dataset.title,
      heading: HeadingLevel.HEADING_2,
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Generated: ${generatedAt}${dataset.subtitle ? ` | ${dataset.subtitle}` : ''}${dataset.filtersText ? ` | Filters: ${dataset.filtersText}` : ''}`,
          size: 16,
          color: '64748B',
        }),
      ],
      spacing: { after: 200 },
    }),
  ];

  const thinBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  for (const sheet of dataset.sheets) {
    children.push(
      new Paragraph({
        text: sheet.name,
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 160, after: 80 },
      })
    );

    if (sheet.rows.length === 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: 'No records match the selected filters.', italics: true, color: '64748B', size: 18 })],
          spacing: { after: 120 },
        })
      );
      continue;
    }

    const numericSet = new Set(sheet.numericCols || []);

    const headerRow = new TableRow({
      tableHeader: true,
      children: sheet.headers.map(
        (h, idx) =>
          new TableCell({
            shading: { fill: '0F172A' },
            borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
            children: [
              new Paragraph({
                alignment: numericSet.has(idx) ? AlignmentType.RIGHT : AlignmentType.LEFT,
                children: [new TextRun({ text: String(h), bold: true, color: 'FFFFFF', size: 15 })],
              }),
            ],
          })
      ),
    });

    const dataRows = sheet.rows.map(
      (r, rIdx) =>
        new TableRow({
          children: sheet.headers.map((_, cIdx) => {
            const val = r[cIdx];
            const txt = val === null || val === undefined ? '' : typeof val === 'number' ? val.toLocaleString() : String(val);
            return new TableCell({
              shading: rIdx % 2 === 1 ? { fill: 'F8FAFC' } : undefined,
              borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
              children: [
                new Paragraph({
                  alignment: numericSet.has(cIdx) ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  children: [new TextRun({ text: txt, size: 14, color: '0F172A' })],
                }),
              ],
            });
          }),
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `${sanitizeExportFilename(dataset.fileBaseName)}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
};
