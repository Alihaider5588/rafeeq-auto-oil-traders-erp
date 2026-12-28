import { Prisma } from '@prisma/client';
import { z } from 'zod';

// Use the existing internal product tags. Hex preserves leading zeros and prevents
// arbitrary QR content from being parsed as pricing or FOC metadata.
const tags = /\[SCAN_(BAR|QR):([0-9a-f]+)\]\s*/g;
export const codeValue = z.string().trim().max(512).refine(s => !/[\x00-\x1f\x7f]/.test(s));
export const productCodes = z.object({ barcode: codeValue.optional(), qrCode: codeValue.optional() });
type Codes = z.infer<typeof productCodes>;
const tag = (type: 'BAR' | 'QR', code: string) => `[SCAN_${type}:${Buffer.from(code).toString('hex')}]`;

export function exposeCodes<T extends { specifications?: string | null }>(product: T) {
  const codes = { barcode: '', qrCode: '' };
  const specifications = product.specifications?.replace(tags, (_, type, hex) => {
    codes[type === 'BAR' ? 'barcode' : 'qrCode'] = Buffer.from(hex, 'hex').toString();
    return '';
  });
  return { ...product, ...codes, specifications: specifications || null };
}

export function withCodes(specs: string | null | undefined, codes: Codes) {
  return [codes.barcode && tag('BAR', codes.barcode), codes.qrCode && tag('QR', codes.qrCode),
    specs?.replace(tags, '').trim()].filter(Boolean).join(' ') || null;
}

export function codeFilters(value: string): Prisma.ProductWhereInput[] {
  return [{ sku: value }, { specifications: { contains: tag('BAR', value) } },
    { specifications: { contains: tag('QR', value) } }];
}

export class CodeConflict extends Error {}

export async function checkCodes(tx: Prisma.TransactionClient, codes: Codes, sku?: string, exclude?: string) {
  const values = [codes.barcode, codes.qrCode, sku].filter((v): v is string => !!v);
  if (!values.length) return;
  const other = await tx.product.findFirst({
    where: { ...(exclude ? { id: { not: exclude } } : {}), OR: values.flatMap(codeFilters) },
    select: { name: true },
  });
  if (other) throw new CodeConflict('Code already assigned to ' + other.name + '. یہ کوڈ پہلے سے درج ہے۔');
}
