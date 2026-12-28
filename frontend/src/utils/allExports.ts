import { Customer, Product, Sale, Supplier } from '../types';
import { MultiFormatExportDataset } from './multiFormatExport';
import { stripAllInternalTags } from './tagUtils';

const todayStr = () => new Date().toISOString().slice(0, 10);

export const buildProductsDataset = (products: Product[], categoryName: string = 'All Categories'): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Products_Inventory_${todayStr()}`,
  title: 'Products & Stock Inventory Report',
  filtersText: `Category: ${categoryName} | Total Items: ${products.length}`,
  orientation: 'landscape',
  sheets: [
    {
      name: 'Inventory',
      headers: ['#', 'SKU', 'Product Name', 'Brand', 'Category', 'Packaging', 'Cost Price (Rs.)', 'Sale Price (Rs.)', 'Stock Qty', 'Unit', 'Status', 'Stock Worth (Rs.)'],
      numericCols: [6, 7, 8, 11],
      rows: products.map((p, i) => {
        const stock = Number(p.currentStock || 0);
        const min = Number(p.minimumStockLevel || 0);
        const conv = Number(p.conversionFactor) || 1;
        const hasPkg = (!!p.primaryUnit || !!p.primaryUnitId) && conv > 1;
        const pSym = p.primaryUnit?.symbol || 'Ctn';
        const sSym = p.unit?.symbol || 'Pcs';
        const costVal = Number((p as any).purchasePrice ?? (p as any).costPrice ?? 0);
        const saleVal = Number(p.salePrice || 0);
        const status = stock < 0 ? 'NEGATIVE STOCK' : stock === 0 ? 'OUT OF STOCK' : stock <= min ? 'LOW STOCK' : 'IN STOCK';
        return [
          i + 1,
          p.sku || '-',
          p.name,
          p.brand || '-',
          p.category?.name || 'General',
          hasPkg ? `1 ${pSym} = ${conv} ${sSym}` : sSym,
          costVal,
          saleVal,
          stock,
          sSym,
          status,
          Math.round(stock * costVal * 100) / 100,
        ];
      }),
    },
  ],
});

export const buildStockAlertsDataset = (products: Product[], title = 'Critical Stock & Shortage Report'): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Stock_Alerts_${todayStr()}`,
  title,
  filtersText: `Total Alert Items: ${products.length}`,
  orientation: 'landscape',
  sheets: [
    {
      name: 'Stock Alerts',
      headers: ['#', 'SKU', 'Product Name', 'Brand', 'Category', 'Current Stock', 'Min Threshold', 'Shortage', 'Unit', 'Status'],
      numericCols: [5, 6, 7],
      rows: products.map((p, i) => {
        const stock = Number(p.currentStock || 0);
        const min = Number(p.minimumStockLevel || 0);
        const shortage = stock < 0 ? Math.abs(stock) : Math.max(0, min - stock);
        const status = stock < 0 ? 'NEGATIVE STOCK' : stock === 0 ? 'OUT OF STOCK' : 'LOW STOCK';
        return [
          i + 1,
          p.sku || '-',
          p.name,
          p.brand || '-',
          p.category?.name || 'General',
          stock,
          min,
          Math.round(shortage * 100) / 100,
          p.unit?.symbol || 'Pcs',
          status,
        ];
      }),
    },
  ],
});

export const buildSalesDataset = (sales: Sale[], subtitle = 'All Sales'): MultiFormatExportDataset => {
  let totalBill = 0;
  let totalRec = 0;
  let totalBal = 0;
  const rows = sales.map((s, i) => {
    const bill = Number(s.netAmount || 0);
    const rec = Number(s.receivedAmount || 0);
    const bal = Number(s.currentOutstanding ?? s.remainingBalance ?? 0);
    totalBill += bill;
    totalRec += rec;
    totalBal += bal;
    return [
      i + 1,
      s.invoiceNumber,
      new Date(s.saleDate).toLocaleDateString('en-GB'),
      s.customer?.shopName || 'Walk-in Customer',
      s.salesman?.fullName || 'Counter',
      s.saleType || 'VAN',
      bill,
      rec,
      bal,
      s.status,
    ];
  });
  rows.push(['', 'TOTAL', '', `${sales.length} Invoices`, '', '', Math.round(totalBill), Math.round(totalRec), Math.round(totalBal), '']);

  return {
    fileBaseName: `Rafiq_Traders_Sales_Register_${todayStr()}`,
    title: 'Sales Invoices & Billing Register',
    filtersText: subtitle,
    orientation: 'landscape',
    sheets: [
      {
        name: 'Sales',
        headers: ['#', 'Invoice #', 'Date', 'Customer / Shop', 'Salesman', 'Channel', 'Total Bill (Rs.)', 'Received (Rs.)', 'Balance (Rs.)', 'Status'],
        numericCols: [6, 7, 8],
        rows,
      },
    ],
  };
};

export const buildPurchasesDataset = (purchases: any[], subtitle = 'All Purchases'): MultiFormatExportDataset => {
  let totalGross = 0;
  let totalDisc = 0;
  let totalNet = 0;
  let totalPaid = 0;
  let totalBal = 0;
  const rows = purchases.map((p, i) => {
    const gross = Number(p.totalAmount || 0);
    const disc = Number(p.discount || 0);
    const net = Number(p.netAmount || 0);
    const paid = Number(p.paidAmount || 0);
    const bal = Number(p.remainingAmount || 0);
    totalGross += gross;
    totalDisc += disc;
    totalNet += net;
    totalPaid += paid;
    totalBal += bal;
    return [
      i + 1,
      p.invoiceNumber || '-',
      new Date(p.purchaseDate).toLocaleDateString('en-GB'),
      p.supplier?.companyName || 'Supplier',
      p.items?.length || 0,
      gross,
      disc,
      net,
      paid,
      bal,
      p.paymentMethod || 'CASH',
    ];
  });
  rows.push(['', 'TOTAL', '', `${purchases.length} Bills`, '', Math.round(totalGross), Math.round(totalDisc), Math.round(totalNet), Math.round(totalPaid), Math.round(totalBal), '']);

  return {
    fileBaseName: `Rafiq_Traders_Purchases_Register_${todayStr()}`,
    title: 'Purchases & Inward Register',
    filtersText: subtitle,
    orientation: 'landscape',
    sheets: [
      {
        name: 'Purchases',
        headers: ['#', 'Invoice #', 'Date', 'Supplier', 'Items', 'Gross (Rs.)', 'Discount (Rs.)', 'Net Bill (Rs.)', 'Paid (Rs.)', 'Remaining (Rs.)', 'Method'],
        numericCols: [4, 5, 6, 7, 8, 9],
        rows,
      },
    ],
  };
};

export const buildExpensesDataset = (expenses: any[], subtitle = 'Daily Expenses'): MultiFormatExportDataset => {
  const total = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const rows = expenses.map((e, i) => [
    i + 1,
    new Date(e.expenseDate || e.createdAt).toLocaleDateString('en-GB'),
    e.category || 'General',
    e.description || '-',
    e.paymentMethod || 'CASH',
    Number(e.amount || 0),
  ]);
  rows.push(['', 'TOTAL', `${expenses.length} Vouchers`, '', '', Math.round(total)]);

  return {
    fileBaseName: `Rafiq_Traders_Expenses_${todayStr()}`,
    title: 'Business Expenses & Cash Outflow Report',
    filtersText: subtitle,
    orientation: 'portrait',
    sheets: [
      {
        name: 'Expenses',
        headers: ['#', 'Date', 'Category', 'Description', 'Method', 'Amount (Rs.)'],
        numericCols: [5],
        rows,
      },
    ],
  };
};

export const buildCustomersDataset = (customers: Customer[], subtitle = 'Customer Directory'): MultiFormatExportDataset => {
  const total = customers.reduce((s, c) => s + Number(c.currentReceivable || 0), 0);
  const rows = customers.map((c, i) => [
    i + 1,
    c.shopName,
    c.ownerName || '-',
    c.phone || '-',
    c.address || '-',
    Number(c.currentReceivable || 0),
  ]);
  rows.push(['', 'TOTAL RECEIVABLE', `${customers.length} Customers`, '', '', Math.round(total)]);
  return {
    fileBaseName: `Rafiq_Traders_Customers_${todayStr()}`,
    title: 'Customer Directory & Receivable Balances',
    filtersText: subtitle,
    orientation: 'portrait',
    sheets: [
      {
        name: 'Customers',
        headers: ['#', 'Shop Name', 'Owner', 'Phone', 'Address', 'Receivable (Rs.)'],
        numericCols: [5],
        rows,
      },
    ],
  };
};

export const buildSuppliersDataset = (suppliers: Supplier[], subtitle = 'Supplier Directory'): MultiFormatExportDataset => {
  const total = suppliers.reduce((s, sp) => s + Number(sp.currentPayable || 0), 0);
  const rows = suppliers.map((sp, i) => [
    i + 1,
    sp.companyName,
    sp.contactPerson || '-',
    sp.phone || '-',
    sp.address || '-',
    Number(sp.currentPayable || 0),
  ]);
  rows.push(['', 'TOTAL PAYABLE', `${suppliers.length} Suppliers`, '', '', Math.round(total)]);
  return {
    fileBaseName: `Rafiq_Traders_Suppliers_${todayStr()}`,
    title: 'Supplier Directory & Payable Balances',
    filtersText: subtitle,
    orientation: 'portrait',
    sheets: [
      {
        name: 'Suppliers',
        headers: ['#', 'Company Name', 'Contact Person', 'Phone', 'Address', 'Payable (Rs.)'],
        numericCols: [5],
        rows,
      },
    ],
  };
};

export const buildConsolidatedBalancesDataset = (customers: Customer[], suppliers: Supplier[]): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_All_Party_Balances_${todayStr()}`,
  title: 'Consolidated All Party Ledger Balances',
  filtersText: `Customers: ${customers.length} | Suppliers: ${suppliers.length}`,
  orientation: 'portrait',
  sheets: [
    {
      name: 'Customers Receivable',
      headers: ['#', 'Shop Name', 'Owner', 'Phone', 'Receivable (Rs.)'],
      numericCols: [4],
      rows: customers.map((c, i) => [i + 1, c.shopName, c.ownerName || '-', c.phone || '-', Number(c.currentReceivable || 0)]),
    },
    {
      name: 'Suppliers Payable',
      headers: ['#', 'Company Name', 'Contact', 'Phone', 'Payable (Rs.)'],
      numericCols: [4],
      rows: suppliers.map((s, i) => [i + 1, s.companyName, s.contactPerson || '-', s.phone || '-', Number(s.currentPayable || 0)]),
    },
  ],
});

export const buildSingleLedgerDataset = (
  partyName: string,
  partyType: string,
  phone: string,
  entries: any[],
  currentBalance: number
): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Ledger_${partyName}_${todayStr()}`,
  title: `${partyType} Ledger Statement — ${partyName}`,
  subtitle: `Phone: ${phone || '-'} | Closing Balance: Rs. ${Number(currentBalance || 0).toLocaleString()}`,
  orientation: 'landscape',
  sheets: [
    {
      name: 'Statement',
      headers: ['#', 'Date', 'Type', 'Reference', 'Description', 'Debit (Rs.)', 'Credit (Rs.)', 'Running Balance (Rs.)'],
      numericCols: [5, 6, 7],
      rows: entries.map((e, i) => [
        i + 1,
        new Date(e.date).toLocaleDateString('en-GB'),
        e.transactionType || e.type || '-',
        e.referenceId || '-',
        e.description || '-',
        Number(e.debit || 0),
        Number(e.credit || 0),
        Number(e.runningBalance || 0),
      ]),
    },
  ],
});

export const buildEmployeesDataset = (employees: any[], subtitle = 'Staff Directory'): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Staff_Directory_${todayStr()}`,
  title: 'Employees & Staff Directory',
  filtersText: subtitle,
  orientation: 'portrait',
  sheets: [
    {
      name: 'Employees',
      headers: ['#', 'Name', 'Designation', 'Phone', 'Salary (Rs.)', 'Status'],
      numericCols: [4],
      rows: employees.map((e, i) => [i + 1, e.fullName || e.name, e.designation || e.role || '-', e.phone || '-', Number(e.monthlySalary || e.salary || 0), e.isActive !== false ? 'ACTIVE' : 'INACTIVE']),
    },
  ],
});

export const buildPayrollDataset = (payrolls: any[], month: number, year: number): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Payroll_${year}_${String(month).padStart(2, '0')}`,
  title: `Monthly Payroll Report (${month}/${year})`,
  orientation: 'landscape',
  sheets: [
    {
      name: 'Payroll',
      headers: ['#', 'Employee', 'Base Salary (Rs.)', 'Bonus (Rs.)', 'Deduction (Rs.)', 'Net Payable (Rs.)', 'Status'],
      numericCols: [2, 3, 4, 5],
      rows: payrolls.map((p, i) => [
        i + 1,
        p.employee?.fullName || p.employeeName || '-',
        Number(p.baseSalary || 0),
        Number(p.bonus || 0),
        Number(p.deduction || 0),
        Number(p.netSalary || p.netPayable || 0),
        p.status || 'PENDING',
      ]),
    },
  ],
});

export const buildWarrantyClaimsDataset = (claims: any[], subtitle = 'All Claims'): MultiFormatExportDataset => ({
  fileBaseName: `Rafiq_Traders_Warranty_Claims_${todayStr()}`,
  title: 'Warranty Claims Register',
  filtersText: subtitle,
  orientation: 'landscape',
  sheets: [
    {
      name: 'Claims',
      headers: ['#', 'Claim #', 'Date', 'Customer', 'Product', 'Qty', 'Status', 'Notes'],
      numericCols: [5],
      rows: claims.map((c, i) => [
        i + 1,
        c.claimNumber || c.id?.slice(0, 8) || '-',
        new Date(c.createdAt || c.claimDate).toLocaleDateString('en-GB'),
        c.customer?.shopName || c.customerName || '-',
        c.product?.name || c.productName || '-',
        Number(c.quantity || 1),
        c.status || 'PENDING',
        c.reason || c.notes || '-',
      ]),
    },
  ],
});

export const buildCatalogueDataset = (products: any[], cols: any, title = 'Product Catalogue'): MultiFormatExportDataset => {
  const headers: string[] = ['#'];
  const numericCols: number[] = [];
  if (cols.sku) headers.push('SKU');
  if (cols.name) headers.push('Product Name');
  if (cols.brand) headers.push('Brand');
  if (cols.category) headers.push('Category');
  if (cols.packSpec) headers.push('Packaging Spec');
  if (cols.stock) { numericCols.push(headers.length); headers.push('In Stock'); }
  if (cols.purchasePrice) { numericCols.push(headers.length); headers.push('Purchase /Pc (Rs.)'); }
  if (cols.purchasePriceCarton) { numericCols.push(headers.length); headers.push('Purchase /Ctn (Rs.)'); }
  if (cols.salePrice) { numericCols.push(headers.length); headers.push('Selling /Pc (Rs.)'); }
  if (cols.salePriceCarton) { numericCols.push(headers.length); headers.push('Selling /Ctn (Rs.)'); }
  if (cols.specifications) headers.push('Specifications');

  const rows = products.map((p, idx) => {
    const conv = Number(p.conversionFactor) || 1;
    const hasCtn = Boolean(p.primaryUnit && conv > 1);
    const packSpec = hasCtn ? `1 ${p.primaryUnit.name} = ${conv} ${p.unit?.symbol || 'Pcs'}` : (p.unit?.name || 'Unit');
    const row: (string | number)[] = [idx + 1];
    if (cols.sku) row.push(p.sku || '-');
    if (cols.name) row.push(p.name || '-');
    if (cols.brand) row.push(p.brand || '-');
    if (cols.category) row.push(p.category?.name || 'General');
    if (cols.packSpec) row.push(packSpec);
    if (cols.stock) row.push(Number(p.currentStock || 0));
    if (cols.purchasePrice) row.push(Number(p.purchasePrice || 0));
    if (cols.purchasePriceCarton) row.push(hasCtn ? Math.round(Number(p.purchasePrice || 0) * conv * 100) / 100 : '-');
    if (cols.salePrice) row.push(Number(p.salePrice || 0));
    if (cols.salePriceCarton) row.push(hasCtn ? Math.round(Number(p.salePrice || 0) * conv * 100) / 100 : '-');
    if (cols.specifications) row.push(stripAllInternalTags(p.specifications) || stripAllInternalTags(p.description) || '-');
    return row;
  });

  return {
    fileBaseName: `Rafiq_Traders_Catalogue_${todayStr()}`,
    title,
    filtersText: `Total Products: ${products.length}`,
    orientation: 'landscape',
    sheets: [{ name: 'Catalogue', headers, rows, numericCols }],
  };
};
