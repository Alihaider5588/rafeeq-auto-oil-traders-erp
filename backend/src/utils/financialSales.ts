import { Prisma } from '@prisma/client';
import prisma from './prisma';

type Header = {
  id: string; saleDate: Date; saleType: string; invoiceNumber: string; customerId: string;
  notes: string | null; netAmount: Prisma.Decimal; receivedAmount: Prisma.Decimal;
};
type Line = {
  saleId: string; productId: string; unitType: string; quantity: Prisma.Decimal;
  baseQuantity: Prisma.Decimal; totalPrice: Prisma.Decimal; unitCost: Prisma.Decimal;
};
type Refund = {
  saleId: string; id: string; totalRefund: Prisma.Decimal; reason: string | null;
  productId: string | null; quantity: Prisma.Decimal; lineRefund: Prisma.Decimal;
};

// Flat, date-scoped reads avoid repeating complete product and customer
// records for every line and rescanning unindexed relations per page.
export async function financialSales(gte?: Date, lte?: Date) {
  const period = Prisma.sql`s.status = 'COMPLETED'
    ${gte ? Prisma.sql`AND s."saleDate" >= ${gte}` : Prisma.empty}
    ${lte ? Prisma.sql`AND s."saleDate" <= ${lte}` : Prisma.empty}`;
  const [headers, lines, refunds, products, customers] = await Promise.all([
    prisma.$queryRaw<Header[]>(Prisma.sql`
      SELECT s.id, s."saleDate", s."saleType", s."invoiceNumber", s."customerId", s.notes,
             s."netAmount", s."receivedAmount"
      FROM sales s WHERE ${period} ORDER BY s."saleDate" DESC, s.id DESC`),
    prisma.$queryRaw<Line[]>(Prisma.sql`
      SELECT i."saleId", i."productId", i."unitType", i.quantity, i."baseQuantity", i."totalPrice", i."unitCost"
      FROM sale_items i JOIN sales s ON s.id = i."saleId" WHERE ${period}`),
    prisma.$queryRaw<Refund[]>(Prisma.sql`
      SELECT r.id, r."saleId", r."totalRefund", r.reason, i."productId", i.quantity, i."totalRefund" AS "lineRefund"
      FROM sales_returns r JOIN sales s ON s.id = r."saleId"
      LEFT JOIN sales_return_items i ON i."salesReturnId" = r.id
      WHERE ${period} ${lte ? Prisma.sql`AND r."returnDate" <= ${lte}` : Prisma.empty}`),
    prisma.product.findMany({ select: {
      id: true, name: true, sku: true, brand: true, conversionFactor: true, category: { select: { name: true } },
    } }),
    prisma.customer.findMany({ select: { id: true, shopName: true, ownerName: true, phone: true } }),
  ]);
  const customerMap = new Map(customers.map(c => [c.id, c]));
  const productMap = new Map(products.map(p => [p.id, p]));
  type Item = Line & { product: typeof products[number] };
  type Return = Pick<Refund, 'id' | 'totalRefund' | 'reason'> & {
    items: { productId: string; quantity: Prisma.Decimal; totalRefund: Prisma.Decimal }[];
  };
  const sales = headers.map(h => ({
    ...h, customer: customerMap.get(h.customerId), items: [] as Item[], salesReturns: [] as Return[],
  }));
  const invoices = new Map(sales.map(s => [s.id, s]));
  for (const line of lines) {
    const product = productMap.get(line.productId);
    if (!product) throw new Error('Missing product for invoice ' + line.saleId);
    invoices.get(line.saleId)?.items.push({ ...line, product });
  }
  const byReturn = new Map<string, Return>();
  for (const r of refunds) {
    let ret = byReturn.get(r.id);
    if (!ret) {
      ret = { id: r.id, totalRefund: r.totalRefund, reason: r.reason, items: [] };
      byReturn.set(r.id, ret);
      invoices.get(r.saleId)?.salesReturns.push(ret);
    }
    if (r.productId) ret.items.push({ productId: r.productId, quantity: r.quantity, totalRefund: r.lineRefund });
  }
  return sales;
}
