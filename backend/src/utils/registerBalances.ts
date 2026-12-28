import { Prisma } from '@prisma/client';
import prisma from './prisma';

// Date inputs are local calendar days. Preserve explicit timestamps from API clients.
export function saleDateBound(value: string, end = false) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value + (end ? 'T23:59:59.999+05:00' : 'T00:00:00.000+05:00')
    : value);
}

type RegisterRow = {
  id: string; saleType: string; status: string; netAmount: number; receivedAmount: number;
  remainingBalance: number; refunded: number; adjustment: number;
};

// Aggregate once per reference. Joining raw payments to raw returns would
// multiply both amounts when an invoice has more than one of each.
export function registerBalances(asOf: Date, salesmanId?: string) {
  return prisma.$queryRaw<RegisterRow[]>(Prisma.sql`
    WITH movements AS (
      SELECT "customerId", "referenceId", SUM(debit - credit) AS change_amount
      FROM customer_ledgers
      WHERE "date" <= ${asOf} AND "transactionType" IN ('CUSTOMER_PAYMENT','ADJUSTMENT')
      GROUP BY "customerId", "referenceId"
    ), refunds AS (
      SELECT r."saleId", SUM(r."totalRefund") AS refunded, SUM(m.change_amount) AS cash_back
      FROM sales_returns r LEFT JOIN movements m
        ON m."customerId" = r."customerId" AND m."referenceId" = r.id
      WHERE r."returnDate" <= ${asOf}
      GROUP BY r."saleId"
    )
    SELECT s.id, s."saleType", s.status, s."netAmount", s."receivedAmount", s."remainingBalance",
      COALESCE(r.refunded,0) AS refunded,
      COALESCE(m.change_amount,0) + COALESCE(r.cash_back,0) AS adjustment
    FROM sales s LEFT JOIN movements m
      ON m."customerId" = s."customerId" AND m."referenceId" = s."invoiceNumber"
    LEFT JOIN refunds r ON r."saleId" = s.id
    ${salesmanId ? Prisma.sql`WHERE s."salesmanId" = ${salesmanId}` : Prisma.empty}
  `);
}
