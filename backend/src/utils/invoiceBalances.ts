import type { Sale, SalesReturn } from '@prisma/client';
import { TransactionType } from '../types/enums';
import prisma from './prisma';

type Invoice = Pick<Sale, 'customerId' | 'invoiceNumber' | 'netAmount' | 'receivedAmount'> & {
  salesReturns: Pick<SalesReturn, 'id' | 'totalRefund'>[];
};

export function netAfterReturns(sale: Pick<Sale, 'netAmount'> & { salesReturns: Pick<SalesReturn, 'totalRefund'>[] }) {
  return Number(sale.netAmount) - sale.salesReturns.reduce((sum, ret) => sum + Number(ret.totalRefund), 0);
}

export async function invoiceBalances<T extends Invoice>(salesRaw: T[], lte: Date) {
  // Checkout payments use sale.id and are already in receivedAmount.
  // Later collections use invoiceNumber. Cash refunds use the return id.
  const references = salesRaw.flatMap(s => [s.invoiceNumber, ...s.salesReturns.map(r => r.id)]);
  const adjustments = new Map<string, number>();
  for (let i = 0; i < references.length; i += 500) {
    const entries = await prisma.customerLedger.findMany({
      where: {
        referenceId: { in: references.slice(i, i + 500) }, date: { lte },
        transactionType: { in: [TransactionType.CUSTOMER_PAYMENT, TransactionType.ADJUSTMENT] },
      },
      select: { customerId: true, referenceId: true, debit: true, credit: true },
    });
    for (const entry of entries) {
      const key = entry.customerId + ':' + entry.referenceId;
      adjustments.set(key, (adjustments.get(key) || 0) + Number(entry.debit) - Number(entry.credit));
    }
  }
  return salesRaw.map(s => {
    const netAmount = netAfterReturns(s);
    const adjustment = (ref: string) => adjustments.get(s.customerId + ':' + ref) || 0;
    const remainingBalance = Math.max(0, netAmount - Number(s.receivedAmount) +
      adjustment(s.invoiceNumber) + s.salesReturns.reduce((sum, r) => sum + adjustment(r.id), 0));
    return { netAmount, remainingBalance };
  });
}
