import prisma from './prisma';
import { TransactionType } from '../types/enums';

// A return paid in cash creates a ledger adjustment, not a Payment row.
// Present it once, without posting a second transaction or changing the balance.
export async function cashActivity(gte: Date, lte: Date) {
  const customer = { select: { id: true, shopName: true, ownerName: true, phone: true, currentReceivable: true } };
  const [payments, refunds, vanInvoices] = await Promise.all([
    prisma.payment.findMany({
      where: { paymentDate: { gte, lte } },
      include: {
        customer,
        supplier: { select: { id: true, companyName: true, contactPerson: true, phone: true, currentPayable: true } },
      },
    }),
    prisma.customerLedger.findMany({
      where: {
        date: { gte, lte }, transactionType: TransactionType.ADJUSTMENT,
        debit: { gt: 0 }, description: { startsWith: 'Cash Refund given for ' },
      },
      include: { customer },
    }),
    prisma.sale.findMany({
      where: { saleDate: { gte, lte }, saleType: 'VAN' },
      select: { invoiceNumber: true },
    }),
  ]);
  const van = new Set(vanInvoices.map(s => s.invoiceNumber));
  for (const p of payments) {
    if (p.customerId && p.reference && van.has(p.reference) && !p.notes?.includes('[VAN]')) {
      p.notes = '[VAN] ' + (p.notes || '');
    }
  }
  for (const r of refunds) {
    payments.push({
      id: r.id, receiptNumber: r.description.split('#').pop() || r.id,
      customer: r.customer, customerId: r.customerId, supplier: null, supplierId: null,
      paymentDate: r.date, createdAt: r.createdAt, recordedById: '',
      paymentMethod: 'CASH', amount: r.debit, reference: r.referenceId,
      notes: '[CASH_OUT] ' + r.description,
    });
  }
  return payments.sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime());
}
