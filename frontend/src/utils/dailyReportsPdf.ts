import { formatDateDMY } from './dateFormat';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { COMPANY_HEADER } from './pdfExportUtils';

const drawBanner = (doc: jsPDF, title: string, subtitle: string) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 26, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(COMPANY_HEADER.name, 14, 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`${COMPANY_HEADER.address} | Tel: ${COMPANY_HEADER.phones}`, 14, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(254, 240, 138);
  doc.text(title.toUpperCase(), 14, 22);

  const now = new Date();
  const printed = `${formatDateDMY(now)} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Printed: ${printed}`, pageWidth - 14, 12, { align: 'right' });
  doc.text(subtitle, pageWidth - 14, 18, { align: 'right' });
};

const drawFooter = (doc: jsPDF) => {
  const pageCount = (doc as any).internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('Rafiq Auto & Oil Traders POS Engine | Daily Operational Report', 14, pageHeight - 6);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 6, { align: 'right' });
  }
};

export const exportDailyCashFlowPDF = (
  todaySummary: any,
  transactions: any[],
  filterLabel: string = 'ALL TRANSACTIONS'
) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const dateLabel = todaySummary?.date ? formatDateDMY(todaySummary.date) : formatDateDMY(new Date());
  drawBanner(doc, `Daily Ledger Cash In / Out Report (${dateLabel})`, `Filter: ${filterLabel}`);

  const totalIn = transactions.filter((t) => t.direction === 'IN').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalOut = transactions.filter((t) => t.direction === 'OUT').reduce((s, t) => s + Number(t.amount || 0), 0);
  const net = totalIn - totalOut;

  // Summary box table
  autoTable(doc, {
    startY: 32,
    head: [['Metric', 'Counter / Shop', 'Delivery Van', 'Filtered Total']],
    body: [
      [
        'Cash In (Wasooli)',
        `Rs. ${Number(todaySummary?.counter?.received || 0).toLocaleString()}`,
        `Rs. ${Number(todaySummary?.van?.received || 0).toLocaleString()}`,
        `Rs. ${Math.round(totalIn).toLocaleString()}`,
      ],
      [
        'Cash Out (Adaiyigi)',
        `Rs. ${Number(todaySummary?.counter?.paid || 0).toLocaleString()}`,
        `Rs. ${Number(todaySummary?.van?.paid || 0).toLocaleString()}`,
        `Rs. ${Math.round(totalOut).toLocaleString()}`,
      ],
      [
        'Net Cash Flow',
        `Rs. ${Number(todaySummary?.counter?.net || 0).toLocaleString()}`,
        `Rs. ${Number(todaySummary?.van?.net || 0).toLocaleString()}`,
        `Rs. ${Math.round(net).toLocaleString()}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const nextY = ((doc as any).lastAutoTable?.finalY || 60) + 6;

  if (!transactions || transactions.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No cash in / out transactions found for the selected filter.', 14, nextY + 6);
  } else {
    autoTable(doc, {
      startY: nextY,
      head: [['#', 'Time', 'Receipt #', 'Party / Account', 'Type', 'Channel', 'Method', 'Cash In (Rs.)', 'Cash Out (Rs.)', 'Notes / Ref', 'Recorded By']],
      body: transactions.map((t, idx) => [
        idx + 1,
        t.paymentDate ? new Date(t.paymentDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-',
        t.receiptNumber || t.invoiceNumber || '-',
        t.partyName || '-',
        t.partyType || '-',
        t.channel === 'VAN' ? 'VAN' : 'SHOP',
        t.paymentMethod || 'CASH',
        t.direction === 'IN' ? `Rs. ${Number(t.amount || 0).toLocaleString()}` : '-',
        t.direction === 'OUT' ? `Rs. ${Number(t.amount || 0).toLocaleString()}` : '-',
        [t.reference, t.notes].filter(Boolean).join(' | ') || '-',
        t.recordedByName || 'Staff',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [217, 119, 6], textColor: [255, 255, 255], fontSize: 7.5, fontStyle: 'bold' },
      styles: { fontSize: 7.2, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        7: { halign: 'right', textColor: [21, 128, 61], fontStyle: 'bold' },
        8: { halign: 'right', textColor: [185, 28, 28], fontStyle: 'bold' },
      },
    });
  }

  drawFooter(doc);
  doc.save(`Daily_Ledger_CashFlow_${dateLabel}_${Date.now()}.pdf`);
};

export const exportTodayActivityReportPDF = (report: any) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const rangeText = report.fromDate === report.toDate ? formatDateDMY(report.fromDate) : `${formatDateDMY(report.fromDate)} to ${formatDateDMY(report.toDate)}`;
  const filterText = `Channel: ${report.filters?.channel || 'ALL'} | Pay: ${report.filters?.paymentType || 'ALL'}${report.filters?.search ? ` | Search: "${report.filters.search}"` : ''}`;

  drawBanner(doc, `Operator Daily Detailed Report (${rangeText})`, filterText);

  const s = report.summary || {};
  const cb = s.channelBreakdown || {};

  // 1. Executive Summary + Channel Breakdown
  autoTable(doc, {
    startY: 32,
    head: [['Channel / Summary', 'Bills', 'Sales (Rs.)', 'Received (Rs.)', 'Credit / Udhaar (Rs.)', 'Base Qty Sold']],
    body: [
      ['Counter Cash Sales', cb.counterCash?.count || 0, `Rs. ${Math.round(cb.counterCash?.netAmount || 0).toLocaleString()}`, `Rs. ${Math.round(cb.counterCash?.received || 0).toLocaleString()}`, `Rs. ${Math.round(cb.counterCash?.credit || 0).toLocaleString()}`, Number(cb.counterCash?.qtyBase || 0).toLocaleString()],
      ['Counter Credit (Udhaar)', cb.counterCredit?.count || 0, `Rs. ${Math.round(cb.counterCredit?.netAmount || 0).toLocaleString()}`, `Rs. ${Math.round(cb.counterCredit?.received || 0).toLocaleString()}`, `Rs. ${Math.round(cb.counterCredit?.credit || 0).toLocaleString()}`, Number(cb.counterCredit?.qtyBase || 0).toLocaleString()],
      ['Van Cash Sales', cb.vanCash?.count || 0, `Rs. ${Math.round(cb.vanCash?.netAmount || 0).toLocaleString()}`, `Rs. ${Math.round(cb.vanCash?.received || 0).toLocaleString()}`, `Rs. ${Math.round(cb.vanCash?.credit || 0).toLocaleString()}`, Number(cb.vanCash?.qtyBase || 0).toLocaleString()],
      ['Van Credit (Udhaar)', cb.vanCredit?.count || 0, `Rs. ${Math.round(cb.vanCredit?.netAmount || 0).toLocaleString()}`, `Rs. ${Math.round(cb.vanCredit?.received || 0).toLocaleString()}`, `Rs. ${Math.round(cb.vanCredit?.credit || 0).toLocaleString()}`, Number(cb.vanCredit?.qtyBase || 0).toLocaleString()],
      ['TOTAL SALES', s.totalInvoices || 0, `Rs. ${Math.round(s.totalSalesAmount || 0).toLocaleString()}`, `Rs. ${Math.round(s.totalReceivedOnSales || 0).toLocaleString()}`, `Rs. ${Math.round(s.totalCreditRemaining || 0).toLocaleString()}`, Number(s.totalQtyBase || 0).toLocaleString()],
      ['PREVIOUS RECOVERY', '', `Rs. ${Math.round(s.previousRecovery || 0).toLocaleString()}`, 'CASH IN (TOTAL):', `Rs. ${Math.round(s.totalCashIn ?? s.totalPaymentsIn ?? 0).toLocaleString()}`, `Net Cash: Rs. ${Math.round(s.netCashMovement ?? ((s.totalPaymentsIn || 0) - (s.totalPaymentsOut || 0) - (s.totalExpenses || 0))).toLocaleString()}`],
      ['SUPPLIER / OTHER PAY OUT', '', `Rs. ${Math.round(s.totalPaymentsOut || 0).toLocaleString()}`, 'EXPENSES:', `Rs. ${Math.round(s.totalExpenses || 0).toLocaleString()}`, `Cash Out: Rs. ${Math.round(s.totalCashOut ?? ((s.totalPaymentsOut || 0) + (s.totalExpenses || 0))).toLocaleString()}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });

  // 2. Product-to-Customer Dispatches
  let y = ((doc as any).lastAutoTable?.finalY || 72) + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`1. Product Dispatches & Sales Details (${(report.productDispatches || []).length} rows)`, 14, y);

  if ((report.productDispatches || []).length > 0) {
    autoTable(doc, {
      startY: y + 2,
      head: [['#', 'Inv #', 'Channel', 'Type', 'Customer / Shop', 'Product', 'SKU', 'Qty', 'Rate', 'Total (Rs.)', 'Salesman']],
      body: report.productDispatches.map((d: any, i: number) => [
        i + 1,
        d.invoiceNumber,
        d.channel,
        d.paymentStatus,
        d.customerName,
        d.productName,
        d.sku || '-',
        `${d.quantity} ${d.unitSymbol}`,
        `Rs. ${Number(d.unitPrice || 0).toLocaleString()}`,
        `Rs. ${Number(d.totalPrice || 0).toLocaleString()}`,
        d.salesmanName,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [217, 119, 6], textColor: [255, 255, 255], fontSize: 7.2, fontStyle: 'bold' },
      styles: { fontSize: 6.8, cellPadding: 1.8 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        8: { halign: 'right' },
        9: { halign: 'right', fontStyle: 'bold' },
      },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 10) + 7;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No product dispatches match current filters.', 14, y + 6);
    y += 12;
  }

  // 3. Payments Received / Paid
  if (y > 165) { doc.addPage(); y = 18; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. Payments Received & Disbursed (${(report.payments || []).length} rows)`, 14, y);

  if ((report.payments || []).length > 0) {
    autoTable(doc, {
      startY: y + 2,
      head: [['#', 'Receipt #', 'Party Name', 'Party Type', 'Direction', 'Channel', 'Method', 'Amount (Rs.)', 'Ref / Notes', 'By']],
      body: report.payments.map((p: any, i: number) => [
        i + 1,
        p.receiptNumber,
        p.partyName,
        p.partyType,
        p.direction === 'IN' ? 'CASH IN' : 'CASH OUT',
        p.channel,
        p.paymentMethod,
        `Rs. ${Number(p.amount || 0).toLocaleString()}`,
        [p.reference, p.notes].filter(Boolean).join(' | ') || '-',
        p.recordedByName,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontSize: 7.2, fontStyle: 'bold' },
      styles: { fontSize: 6.8, cellPadding: 1.8 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        7: { halign: 'right', fontStyle: 'bold' },
      },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 10) + 7;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No payments recorded for current filters.', 14, y + 6);
    y += 12;
  }

  // 3b. Purchases Inward (Today's Incoming Stock & Suppliers)
  if ((report.purchaseItems || []).length > 0) {
    if (y > 165) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`3. Purchases Inward (${report.purchaseItems.length} items | Rs. ${Math.round(report.summary?.totalPurchasesAmount || 0).toLocaleString()})`, 14, y);
    autoTable(doc, {
      startY: y + 2,
      head: [['#', 'Bill #', 'Supplier', 'Product', 'Qty', 'Cost Rate', 'Total (Rs.)', 'Method', 'By']],
      body: report.purchaseItems.map((it: any, i: number) => [
        i + 1,
        it.invoiceNumber,
        it.supplierName,
        it.productName,
        `${it.quantity} ${it.unitSymbol}`,
        `Rs. ${Number(it.unitCost || 0).toLocaleString()}`,
        `Rs. ${Number(it.totalCost || 0).toLocaleString()}`,
        it.paymentMethod || '-',
        it.createdByName || '-',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [109, 40, 217], textColor: [255, 255, 255], fontSize: 7.2, fontStyle: 'bold' },
      styles: { fontSize: 6.8, cellPadding: 1.8 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' },
      },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 10) + 7;
  }

  // 4. Expenses
  if ((report.expenses || []).length > 0) {
    if (y > 165) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`4. Daily Expenses (${report.expenses.length} rows)`, 14, y);
    autoTable(doc, {
      startY: y + 2,
      head: [['#', 'Category', 'Description', 'Method', 'Amount (Rs.)', 'Recorded By']],
      body: report.expenses.map((ex: any, i: number) => [
        i + 1,
        ex.category,
        ex.description || '-',
        ex.paymentMethod,
        `Rs. ${Number(ex.amount || 0).toLocaleString()}`,
        ex.recordedByName,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontSize: 7.2, fontStyle: 'bold' },
      styles: { fontSize: 6.8, cellPadding: 1.8 },
      columnStyles: { 4: { halign: 'right', fontStyle: 'bold' } },
    });
  }

  drawFooter(doc);
  doc.save(`Operator_Daily_Report_${rangeText}_${Date.now()}.pdf`);
};

import { MultiFormatExportDataset } from './multiFormatExport';

export const buildDailyCashFlowDataset = (
  todaySummary: any,
  transactions: any[],
  filterLabel: string = 'ALL TRANSACTIONS'
): MultiFormatExportDataset => {
  const dateLabel = todaySummary?.date ? formatDateDMY(todaySummary.date) : formatDateDMY(new Date());
  const totalIn = transactions.filter((t) => t.direction === 'IN').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalOut = transactions.filter((t) => t.direction === 'OUT').reduce((s, t) => s + Number(t.amount || 0), 0);

  return {
    fileBaseName: `Rafiq_Traders_Daily_CashFlow_${dateLabel}`,
    title: `Daily Ledger Cash In / Out Report (${dateLabel})`,
    filtersText: filterLabel,
    orientation: 'landscape',
    sheets: [
      {
        name: 'Summary',
        headers: ['Metric', 'Counter / Shop (Rs.)', 'Delivery Van (Rs.)', 'Filtered Total (Rs.)'],
        numericCols: [1, 2, 3],
        rows: [
          ['Cash In (Wasooli)', Number(todaySummary?.counter?.received || 0), Number(todaySummary?.van?.received || 0), Math.round(totalIn)],
          ['Cash Out (Adaiyigi)', Number(todaySummary?.counter?.paid || 0), Number(todaySummary?.van?.paid || 0), Math.round(totalOut)],
          ['Net Cash Flow', Number(todaySummary?.counter?.net || 0), Number(todaySummary?.van?.net || 0), Math.round(totalIn - totalOut)],
        ],
      },
      {
        name: 'Transactions',
        headers: ['#', 'Time', 'Receipt #', 'Party / Account', 'Type', 'Channel', 'Method', 'Cash In (Rs.)', 'Cash Out (Rs.)', 'Ref / Notes', 'Recorded By'],
        numericCols: [7, 8],
        rows: transactions.map((t, idx) => [
          idx + 1,
          t.paymentDate ? new Date(t.paymentDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-',
          t.receiptNumber || t.invoiceNumber || '-',
          t.partyName || '-',
          t.partyType || '-',
          t.channel === 'VAN' ? 'VAN' : 'SHOP',
          t.paymentMethod || 'CASH',
          t.direction === 'IN' ? Number(t.amount || 0) : 0,
          t.direction === 'OUT' ? Number(t.amount || 0) : 0,
          [t.reference, t.notes].filter(Boolean).join(' | ') || '-',
          t.recordedByName || 'Staff',
        ]),
      },
    ],
  };
};

export const buildTodayActivityDataset = (report: any): MultiFormatExportDataset => {
  const rangeText = report.fromDate === report.toDate ? formatDateDMY(report.fromDate) : `${formatDateDMY(report.fromDate)}_to_${formatDateDMY(report.toDate)}`;
  const filterText = `Channel: ${report.filters?.channel || 'ALL'} | Pay: ${report.filters?.paymentType || 'ALL'}${report.filters?.search ? ` | Search: ${report.filters.search}` : ''}`;
  const s = report.summary || {};
  const cb = s.channelBreakdown || {};

  return {
    fileBaseName: `Rafiq_Traders_Daily_Report_${rangeText}`,
    title: `Operator Daily Detailed Report (${formatDateDMY(report.fromDate)}${report.fromDate !== report.toDate ? ` to ${formatDateDMY(report.toDate)}` : ''})`,
    filtersText: filterText,
    orientation: 'landscape',
    sheets: [
      {
        name: 'Summary',
        headers: ['Channel / Metric', 'Bills', 'Sales (Rs.)', 'Received (Rs.)', 'Credit (Rs.)', 'Base Qty'],
        numericCols: [1, 2, 3, 4, 5],
        rows: [
          ['Counter Cash Sales', cb.counterCash?.count || 0, Math.round(cb.counterCash?.netAmount || 0), Math.round(cb.counterCash?.received || 0), Math.round(cb.counterCash?.credit || 0), Number(cb.counterCash?.qtyBase || 0)],
          ['Counter Credit (Udhaar)', cb.counterCredit?.count || 0, Math.round(cb.counterCredit?.netAmount || 0), Math.round(cb.counterCredit?.received || 0), Math.round(cb.counterCredit?.credit || 0), Number(cb.counterCredit?.qtyBase || 0)],
          ['Van Cash Sales', cb.vanCash?.count || 0, Math.round(cb.vanCash?.netAmount || 0), Math.round(cb.vanCash?.received || 0), Math.round(cb.vanCash?.credit || 0), Number(cb.vanCash?.qtyBase || 0)],
          ['Van Credit (Udhaar)', cb.vanCredit?.count || 0, Math.round(cb.vanCredit?.netAmount || 0), Math.round(cb.vanCredit?.received || 0), Math.round(cb.vanCredit?.credit || 0), Number(cb.vanCredit?.qtyBase || 0)],
          ['TOTAL SALES', s.totalInvoices || 0, Math.round(s.totalSalesAmount || 0), Math.round(s.totalReceivedOnSales || 0), Math.round(s.totalCreditRemaining || 0), Number(s.totalQtyBase || 0)],
          ['PREVIOUS RECOVERY', '', Math.round(s.previousRecovery || 0), 0, 0, 0],
          ['CASH IN (TOTAL)', '', Math.round(s.totalCashIn ?? s.totalPaymentsIn ?? 0), 0, 0, 0],
          ['SUPPLIER / PAY OUT', '', Math.round(s.totalPaymentsOut || 0), 0, 0, 0],
          ['EXPENSES', (report.expenses || []).length, Math.round(s.totalExpenses || 0), 0, 0, 0],
          ['CASH OUT (TOTAL)', '', Math.round(s.totalCashOut ?? ((s.totalPaymentsOut || 0) + (s.totalExpenses || 0))), 0, 0, 0],
          ['NET CASH MOVEMENT', '', Math.round(s.netCashMovement ?? ((s.totalPaymentsIn || 0) - (s.totalPaymentsOut || 0) - (s.totalExpenses || 0))), 0, 0, 0],
        ],
      },
      {
        name: 'Product Dispatch',
        headers: ['#', 'Invoice #', 'Channel', 'Type', 'Customer', 'Product', 'SKU', 'Qty', 'Unit', 'Rate (Rs.)', 'Total (Rs.)', 'Salesman'],
        numericCols: [7, 9, 10],
        rows: (report.productDispatches || []).map((d: any, i: number) => [
          i + 1,
          d.invoiceNumber,
          d.channel,
          d.paymentStatus,
          d.customerName,
          d.productName,
          d.sku || '-',
          Number(d.quantity || 0),
          d.unitSymbol || 'Pc',
          Number(d.unitPrice || 0),
          Number(d.totalPrice || 0),
          d.salesmanName,
        ]),
      },
      {
        name: 'Payments',
        headers: ['#', 'Receipt #', 'Party Name', 'Party Type', 'Direction', 'Channel', 'Method', 'Amount (Rs.)', 'Ref / Notes', 'By'],
        numericCols: [7],
        rows: (report.payments || []).map((p: any, i: number) => [
          i + 1,
          p.receiptNumber,
          p.partyName,
          p.partyType,
          p.direction === 'IN' ? 'CASH IN' : 'CASH OUT',
          p.channel,
          p.paymentMethod,
          Number(p.amount || 0),
          [p.reference, p.notes].filter(Boolean).join(' | ') || '-',
          p.recordedByName,
        ]),
      },
      {
        name: 'Purchases Inward',
        headers: ['#', 'Bill #', 'Supplier', 'Product', 'SKU', 'Qty', 'Unit', 'Cost Rate (Rs.)', 'Total (Rs.)', 'Method', 'By'],
        numericCols: [5, 7, 8],
        rows: (report.purchaseItems || []).map((it: any, i: number) => [
          i + 1,
          it.invoiceNumber,
          it.supplierName,
          it.productName,
          it.sku || '-',
          Number(it.quantity || 0),
          it.unitSymbol || 'Pc',
          Number(it.unitCost || 0),
          Number(it.totalCost || 0),
          it.paymentMethod || '-',
          it.createdByName || '-',
        ]),
      },
      {
        name: 'Expenses',
        headers: ['#', 'Category', 'Description', 'Method', 'Amount (Rs.)', 'Recorded By'],
        numericCols: [4],
        rows: (report.expenses || []).map((ex: any, i: number) => [
          i + 1,
          ex.category,
          ex.description || '-',
          ex.paymentMethod,
          Number(ex.amount || 0),
          ex.recordedByName,
        ]),
      },
    ],
  };
};
