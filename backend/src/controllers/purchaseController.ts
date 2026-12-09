import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AuthenticatedRequest } from '../middlewares/auth';
import { logAudit } from '../services/auditService';
import { MovementType, PaymentMethod, TransactionType } from '../types/enums';
import { Prisma } from '@prisma/client';
import { clearDashboardCache } from './reportController';
import { clearProductsCache } from './productController';
import { clearSuppliersCache } from './partnerController';
import { recalculateSupplierRunningBalance } from '../utils/ledgerHelper';
import { parsePakistanDate } from './ledgerController';

const purchaseItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().positive('Quantity must be greater than 0'),
  unitCost: z.number().positive('Unit cost must be positive'),
  unitType: z.enum(['PRIMARY', 'SECONDARY']).default('SECONDARY').optional(),
  discount: z.number().min(0).default(0).optional(),
  discountPercent: z.number().min(0).max(100).default(0).optional(),
  focQuantity: z.number().min(0).default(0).optional(),
  schemeNotes: z.string().optional().nullable(),
});

const purchaseSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required'),
  invoiceNumber: z.string().min(1, 'Supplier invoice number is required'),
  purchaseDate: z.string().optional(),
  items: z.array(purchaseItemSchema).min(1, 'At least one item is required'),
  discount: z.number().min(0).default(0),
  discountPercent: z.number().min(0).max(100).default(0).optional(),
  tax: z.number().min(0).default(0),
  paidAmount: z.number().min(0).default(0),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
  notes: z.string().optional().nullable(),
});

export const getPurchases = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { supplierId, startDate, endDate, search, page = '1', limit = '50' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(500, Math.max(1, parseInt(limit as string, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const where: Prisma.PurchaseWhereInput = {};

    if (supplierId) where.supplierId = supplierId as string;
    if (startDate || endDate) {
      where.purchaseDate = {
        ...(startDate ? { gte: new Date(startDate as string) } : {}),
        ...(endDate ? { lte: new Date(endDate as string) } : {}),
      };
    }

    if (search && typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim();
      where.OR = [
        { invoiceNumber: { contains: q } },
        { supplier: { companyName: { contains: q } } },
        { supplier: { contactPerson: { contains: q } } },
        { supplier: { phone: { contains: q } } },
      ];
    }

    const [total, purchases] = await Promise.all([
      prisma.purchase.count({ where }),
      prisma.purchase.findMany({
        where,
        include: {
          supplier: true,
          createdBy: { select: { id: true, fullName: true, username: true } },
          purchaseReturns: {
            include: {
              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      sku: true,
                      conversionFactor: true,
                      unit: { select: { id: true, name: true, symbol: true } },
                      primaryUnit: { select: { id: true, name: true, symbol: true } },
                    },
                  },
                },
              },
            },
            orderBy: { returnDate: 'desc' },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  brand: true,
                  purchasePrice: true,
                  conversionFactor: true,
                  unit: { select: { id: true, name: true, symbol: true } },
                  primaryUnit: { select: { id: true, name: true, symbol: true } },
                },
              },
            },
          },
        },
        orderBy: { purchaseDate: 'desc' },
        skip,
        take: limitNum,
      }),
    ]);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.json({
      success: true,
      data: purchases,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('getPurchases error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve purchases' });
  }
};

export const getPurchaseById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const purchase = await prisma.purchase.findFirst({
      where: {
        OR: [{ id }, { invoiceNumber: id }],
      },
      include: {
        supplier: true,
        createdBy: { select: { id: true, fullName: true } },
        purchaseReturns: {
          include: {
            items: {
              include: {
                product: { include: { unit: true, primaryUnit: true } },
              },
            },
          },
          orderBy: { returnDate: 'desc' },
        },
        items: {
          include: {
            product: {
              include: {
                unit: true,
                primaryUnit: true,
              },
            },
          },
        },
      },
    });

    if (!purchase) {
      res.status(404).json({ success: false, message: 'Purchase invoice not found' });
      return;
    }

    res.json({ success: true, purchase });
  } catch (error) {
    console.error('getPurchaseById error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve purchase invoice' });
  }
};

export const createPurchase = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const parsed = purchaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, errors: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const userId = req.user!.id;

    // Check duplicate invoice
    const existing = await prisma.purchase.findUnique({
      where: { invoiceNumber: data.invoiceNumber.trim() },
    });
    if (existing) {
      res.status(400).json({ success: false, message: 'Purchase invoice number already exists' });
      return;
    }

    const supplier = await prisma.supplier.findUnique({ where: { id: data.supplierId } });
    if (!supplier) {
      res.status(404).json({ success: false, message: 'Supplier not found' });
      return;
    }

    // Calculate item costs and base quantities
    let totalItemsCost = 0;
    const processedItems: Array<{
      productId: string;
      quantity: number;
      focQuantity: number;
      baseFocQuantity: number;
      unitType: string;
      baseQuantity: number;
      paidBaseQuantity: number;
      unitCost: number;
      totalCost: number;
      baseUnitCost: number;
      prevStock: number;
      newStock: number;
      productName: string;
      schemeNotes: string;
    }> = [];

    for (const item of data.items) {
      const prod = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { unit: true, primaryUnit: true },
      });
      if (!prod) {
        res.status(404).json({ success: false, message: `Product ${item.productId} not found` });
        return;
      }

      const unitType = item.unitType === 'PRIMARY' ? 'PRIMARY' : 'SECONDARY';
      const conversionFactor = Number(prod.conversionFactor || 1);
      const paidBaseQuantity = unitType === 'PRIMARY' ? item.quantity * conversionFactor : item.quantity;
      const baseFocQuantity = unitType === 'PRIMARY' ? (Number(item.focQuantity) || 0) * conversionFactor : (Number(item.focQuantity) || 0);
      const totalBaseQuantity = paidBaseQuantity + baseFocQuantity;
      
      const grossCost = item.quantity * item.unitCost;
      let itemDiscount = Number(item.discount || 0);
      if (item.discountPercent && item.discountPercent > 0) {
        itemDiscount = (grossCost * item.discountPercent) / 100;
      }
      const totalCost = Math.max(0, grossCost - itemDiscount);
      const effectiveUnitCost = item.quantity > 0 ? totalCost / item.quantity : item.unitCost;
      const baseUnitCost = unitType === 'PRIMARY' ? effectiveUnitCost / conversionFactor : effectiveUnitCost;

      totalItemsCost += totalCost;

      const prevStock = Number(prod.currentStock);
      const newStock = prevStock + totalBaseQuantity;

      processedItems.push({
        productId: prod.id,
        quantity: item.quantity,
        focQuantity: Number(item.focQuantity || 0),
        baseFocQuantity,
        unitType,
        baseQuantity: totalBaseQuantity,
        paidBaseQuantity,
        unitCost: item.unitCost,
        totalCost,
        baseUnitCost,
        prevStock,
        newStock,
        productName: prod.name,
        schemeNotes: item.schemeNotes || '',
      });
    }

    let billDiscount = Number(data.discount || 0);
    if (data.discountPercent && data.discountPercent > 0) {
      billDiscount = (totalItemsCost * data.discountPercent) / 100;
    }
    const netAmount = Math.max(0, totalItemsCost - billDiscount + data.tax);
    const remainingAmount = netAmount - data.paidAmount;

    // FOC notes summary
    const focSummary = processedItems.filter(it => it.focQuantity > 0).map(it => ({
      productId: it.productId,
      productName: it.productName,
      focQuantity: it.focQuantity,
      baseFocQuantity: it.baseFocQuantity,
      unitType: it.unitType,
      schemeNotes: it.schemeNotes,
    }));
    let finalPurchaseNotes = data.notes || '';
    if (focSummary.length > 0) {
      finalPurchaseNotes = `[PURCHASE_FOC:${JSON.stringify(focSummary)}] ${finalPurchaseNotes}`.trim();
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Purchase record
      const purchase = await tx.purchase.create({
        data: {
          invoiceNumber: data.invoiceNumber.trim(),
          supplierId: data.supplierId,
          purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : new Date(),
          totalAmount: new Prisma.Decimal(totalItemsCost),
          discount: new Prisma.Decimal(billDiscount),
          tax: new Prisma.Decimal(data.tax),
          netAmount: new Prisma.Decimal(netAmount),
          paidAmount: new Prisma.Decimal(data.paidAmount),
          remainingAmount: new Prisma.Decimal(remainingAmount),
          paymentMethod: data.paymentMethod,
          notes: finalPurchaseNotes || null,
          createdById: userId,
          items: {
            create: processedItems.map((item) => ({
              productId: item.productId,
              quantity: new Prisma.Decimal(item.quantity),
              unitType: item.unitType,
              baseQuantity: new Prisma.Decimal(item.baseQuantity),
              unitCost: new Prisma.Decimal(item.unitCost),
              totalCost: new Prisma.Decimal(item.totalCost),
            })),
          },
        },
        include: { items: true },
      });

      // 2. Automatically Increase Stock using BASE QUANTITY & Track Batch Pricing Variance & FOC Stock
      for (const item of processedItems) {
        const existingProd = await tx.product.findUnique({
          where: { id: item.productId },
          select: { purchasePrice: true, specifications: true },
        });

        const prevCost = Number(existingProd?.purchasePrice || 0);
        const newCost = item.baseUnitCost;
        let updatedSpecs = existingProd?.specifications || '';
        // Clean existing BATCH_PRICING tag
        updatedSpecs = updatedSpecs.replace(/\[BATCH_PRICING:.*?\]\s*/g, '').trim();

        if (prevCost > 0 && Math.abs(newCost - prevCost) >= 0.5) {
          const costDiff = Number((newCost - prevCost).toFixed(2));
          const status = costDiff < 0 ? 'CHEAPER' : 'EXPENSIVE';
          const batchMeta = {
            prevCost,
            newCost,
            diff: Math.abs(costDiff),
            status, // 'CHEAPER' or 'EXPENSIVE'
            batchQty: item.paidBaseQuantity,
            remainingBatchQty: item.paidBaseQuantity,
            invoiceNumber: data.invoiceNumber.trim(),
            supplierName: supplier.companyName,
            purchaseDate: new Date().toISOString(),
          };
          updatedSpecs = `[BATCH_PRICING:${JSON.stringify(batchMeta)}] ${updatedSpecs}`.trim();
        }

        // Track FOC Scheme units in FOC_META tag
        let focAvailable = 0;
        if (updatedSpecs.includes('[FOC_META:')) {
          const matchFoc = updatedSpecs.match(/\[FOC_META:(.*?)\]/);
          if (matchFoc) {
            try {
              const parsedFoc = JSON.parse(matchFoc[1]);
              focAvailable = Number(parsedFoc.available || 0);
            } catch (e) {}
          }
          updatedSpecs = updatedSpecs.replace(/\[FOC_META:.*?\]\s*/g, '').trim();
        }

        if (item.baseFocQuantity > 0 || focAvailable > 0) {
          const newFocTotal = focAvailable + item.baseFocQuantity;
          if (newFocTotal > 0) {
            const focMeta = {
              available: newFocTotal,
              lastReceivedFoc: item.baseFocQuantity,
              lastSupplier: supplier.companyName,
              lastDate: new Date().toISOString(),
              schemeNotes: item.schemeNotes || 'Supplier Scheme Bonus',
            };
            updatedSpecs = `[FOC_META:${JSON.stringify(focMeta)}] ${updatedSpecs}`.trim();
          }
        }

        await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: new Prisma.Decimal(item.newStock),
            purchasePrice: new Prisma.Decimal(item.baseUnitCost), // Track per base unit cost
            specifications: updatedSpecs || null,
          },
        });

        const focDesc = item.baseFocQuantity > 0 ? ` + ${item.focQuantity} ${item.unitType} (FOC Scheme Free)` : '';
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            movementType: MovementType.PURCHASE,
            quantity: new Prisma.Decimal(item.baseQuantity),
            previousStock: new Prisma.Decimal(item.prevStock),
            newStock: new Prisma.Decimal(item.newStock),
            referenceId: purchase.id,
            description: `Purchase Inward Inv #${data.invoiceNumber} (${item.quantity} ${item.unitType} paid${focDesc})`,
          },
        });
      }

      // 3. Update Supplier Ledger & Current Payable
      const currentPayable = Number(supplier.currentPayable);
      const newPayable = currentPayable + remainingAmount;

      await tx.supplier.update({
        where: { id: supplier.id },
        data: { currentPayable: new Prisma.Decimal(newPayable) },
      });

      await tx.supplierLedger.create({
        data: {
          supplierId: supplier.id,
          date: purchase.purchaseDate,
          transactionType: TransactionType.PURCHASE_INVOICE,
          referenceId: purchase.id,
          description: `Purchase Bill #${data.invoiceNumber}`,
          debit: new Prisma.Decimal(0),
          credit: new Prisma.Decimal(netAmount),
          runningBalance: new Prisma.Decimal(currentPayable + netAmount),
        },
      });

      // If payment was paid:
      if (data.paidAmount > 0) {
        await tx.supplierLedger.create({
          data: {
            supplierId: supplier.id,
            date: purchase.purchaseDate,
            transactionType: TransactionType.SUPPLIER_PAYMENT,
            referenceId: purchase.id,
            description: `Payment for Bill #${data.invoiceNumber} (${data.paymentMethod})`,
            debit: new Prisma.Decimal(data.paidAmount),
            credit: new Prisma.Decimal(0),
            runningBalance: new Prisma.Decimal(newPayable),
          },
        });

        await tx.payment.create({
          data: {
            receiptNumber: `PAY-SUP-${Date.now().toString().slice(-8)}`,
            supplierId: supplier.id,
            amount: new Prisma.Decimal(data.paidAmount),
            paymentMethod: data.paymentMethod,
            reference: data.invoiceNumber,
            notes: `Paid on inward bill #${data.invoiceNumber}`,
            recordedById: userId,
          },
        });
      }

      await recalculateSupplierRunningBalance(supplier.id, tx, { syncEntityBalance: false });

      return purchase;
    });

    await logAudit({
      userId,
      action: 'PURCHASE_RECORDED',
      entityType: 'PURCHASE',
      entityId: result.id,
      details: {
        invoiceNumber: data.invoiceNumber,
        supplier: supplier.companyName,
        netAmount,
        paidAmount: data.paidAmount,
      },
      ipAddress: req.ip,
    });

    clearProductsCache();
    clearDashboardCache();
    clearSuppliersCache();
    res.status(201).json({
      success: true,
      message: 'Inward purchase saved and stock updated',
      purchase: result,
    });
  } catch (error: any) {
    console.error('createPurchase error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to record purchase' });
  }
};

// ==========================================
// PURCHASE INWARD RETURN (کمپنی / سپلائر کو مال واپسی)
// ==========================================
const purchaseReturnItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().positive('Return quantity must be greater than 0'),
  unitCost: z.number().min(0, 'Unit cost cannot be negative'),
});

const purchaseReturnSchema = z.object({
  purchaseId: z.string().min(1, 'Purchase ID is required'),
  reason: z.string().min(1, 'Reason for return (Wajah) is required'),
  items: z.array(purchaseReturnItemSchema).min(1, 'At least one item to return is required'),
  cashReceivedBack: z.number().min(0).default(0),
  returnDate: z.string().optional(),
});

export const createPurchaseReturn = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const parsed = purchaseReturnSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, errors: parsed.error.flatten() });
      return;
    }

    const { purchaseId, reason, items, cashReceivedBack = 0, returnDate } = parsed.data;
    const userId = req.user!.id;

    const purchase = await prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        supplier: true,
        items: {
          include: { product: true },
        },
        purchaseReturns: {
          include: { items: true },
        },
      },
    });

    if (!purchase) {
      res.status(404).json({ success: false, message: 'Purchase invoice not found' });
      return;
    }

    // Track already returned qty per product on this purchase bill
    const alreadyReturnedByProd: Record<string, number> = {};
    for (const pr of purchase.purchaseReturns || []) {
      for (const pri of pr.items || []) {
        alreadyReturnedByProd[pri.productId] = (alreadyReturnedByProd[pri.productId] || 0) + Number(pri.quantity || 0);
      }
    }

    let totalReturnValue = 0;
    const validatedItems: Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitType: string;
      baseQuantity: number;
      unitCost: number;
      totalCost: number;
    }> = [];

    for (const it of items) {
      const purchasedItem = purchase.items.find((pi) => pi.productId === it.productId);
      if (!purchasedItem) {
        res.status(400).json({
          success: false,
          message: `Product was not found in purchase bill #${purchase.invoiceNumber}`,
        });
        return;
      }

      const prevReturned = alreadyReturnedByProd[it.productId] || 0;
      const maxReturnable = Math.max(0, Number(purchasedItem.quantity) - prevReturned);
      if (it.quantity > maxReturnable + 0.0001) {
        res.status(400).json({
          success: false,
          message: `Return quantity (${it.quantity}) exceeds remaining returnable quantity (${maxReturnable}) for ${purchasedItem.product?.name || 'item'}`,
        });
        return;
      }

      const prod = await prisma.product.findUnique({ where: { id: it.productId } });
      if (!prod) {
        res.status(404).json({ success: false, message: `Product not found: ${it.productId}` });
        return;
      }

      const conv = Number(prod.conversionFactor || 1);
      const baseQuantity = purchasedItem.unitType === 'PRIMARY' ? it.quantity * conv : it.quantity;
      const curStock = Number(prod.currentStock || 0);
      if (curStock + 0.0001 < baseQuantity) {
        res.status(400).json({
          success: false,
          message: `Insufficient stock for ${prod.name}! Available base stock: ${curStock}, required to return: ${baseQuantity}.`,
        });
        return;
      }

      const lineCost = Math.round(it.quantity * it.unitCost * 100) / 100;
      totalReturnValue += lineCost;

      validatedItems.push({
        productId: it.productId,
        productName: prod.name,
        quantity: it.quantity,
        unitType: purchasedItem.unitType || 'SECONDARY',
        baseQuantity,
        unitCost: it.unitCost,
        totalCost: lineCost,
      });
    }

    if (cashReceivedBack > totalReturnValue + 0.01) {
      res.status(400).json({
        success: false,
        message: `Cash received back (Rs. ${cashReceivedBack.toLocaleString()}) cannot exceed total return value (Rs. ${totalReturnValue.toLocaleString()}).`,
      });
      return;
    }

    const returnNumber = `RET-PUR-${Date.now().toString().slice(-8)}`;
    const effectiveReturnDate = parsePakistanDate(returnDate);

    const createdReturn = await prisma.$transaction(async (tx) => {
      // 1. Create PurchaseReturn record
      const pReturn = await tx.purchaseReturn.create({
        data: {
          returnNumber,
          supplierId: purchase.supplierId,
          purchaseId: purchase.id,
          returnDate: effectiveReturnDate,
          totalAmount: new Prisma.Decimal(totalReturnValue),
          reason: reason.trim(),
          items: {
            create: validatedItems.map((vi) => ({
              productId: vi.productId,
              quantity: new Prisma.Decimal(vi.quantity),
              unitCost: new Prisma.Decimal(vi.unitCost),
              totalCost: new Prisma.Decimal(vi.totalCost),
            })),
          },
        },
        include: {
          items: { include: { product: true } },
        },
      });

      // 2. Automatically deduct returned stock from Inventory & record StockMovement
      for (const vi of validatedItems) {
        const prod = await tx.product.findUnique({ where: { id: vi.productId } });
        if (!prod) continue;
        const curStock = Number(prod.currentStock || 0);
        const newStock = Math.max(0, curStock - vi.baseQuantity);

        await tx.product.update({
          where: { id: vi.productId },
          data: { currentStock: new Prisma.Decimal(newStock) },
        });

        await tx.stockMovement.create({
          data: {
            productId: vi.productId,
            movementType: MovementType.PURCHASE_RETURN,
            quantity: new Prisma.Decimal(vi.baseQuantity),
            previousStock: new Prisma.Decimal(curStock),
            newStock: new Prisma.Decimal(newStock),
            referenceId: pReturn.id,
            description: `Purchase Return #${returnNumber} (Bill #${purchase.invoiceNumber}): ${reason.trim()} (${vi.quantity} ${vi.unitType})`,
          },
        });
      }

      // 3. Update Supplier Payable & Supplier Ledger
      const balanceToReduce = totalReturnValue - cashReceivedBack;
      const curSup = await tx.supplier.findUnique({ where: { id: purchase.supplierId } });
      if (curSup) {
        const curPayable = Number(curSup.currentPayable || 0);
        const newPayable = curPayable - balanceToReduce;

        await tx.supplier.update({
          where: { id: purchase.supplierId },
          data: { currentPayable: new Prisma.Decimal(newPayable) },
        });

        await tx.supplierLedger.create({
          data: {
            supplierId: purchase.supplierId,
            date: effectiveReturnDate,
            transactionType: TransactionType.PURCHASE_RETURN,
            referenceId: pReturn.id,
            description: `Purchase Return #${returnNumber} (Bill #${purchase.invoiceNumber}): ${reason.trim()}`,
            debit: new Prisma.Decimal(totalReturnValue),
            credit: new Prisma.Decimal(0),
            runningBalance: new Prisma.Decimal(curPayable - totalReturnValue),
          },
        });

        if (cashReceivedBack > 0) {
          await tx.supplierLedger.create({
            data: {
              supplierId: purchase.supplierId,
              date: effectiveReturnDate,
              transactionType: TransactionType.ADJUSTMENT,
              referenceId: pReturn.id,
              description: `Cash In / Refund from Supplier for Return #${returnNumber} (Bill #${purchase.invoiceNumber})`,
              debit: new Prisma.Decimal(0),
              credit: new Prisma.Decimal(cashReceivedBack),
              runningBalance: new Prisma.Decimal(newPayable),
            },
          });

          await tx.payment.create({
            data: {
              receiptNumber: returnNumber,
              supplierId: purchase.supplierId,
              amount: new Prisma.Decimal(cashReceivedBack),
              paymentMethod: PaymentMethod.CASH,
              paymentDate: effectiveReturnDate,
              reference: purchase.invoiceNumber,
              notes: `[CASH_IN] Refund received for Purchase Return #${returnNumber} (Bill #${purchase.invoiceNumber}): ${reason.trim()}`,
              recordedById: userId,
            },
          });
        }

        await recalculateSupplierRunningBalance(purchase.supplierId, tx, { syncEntityBalance: false });
      }

      return pReturn;
    });

    await logAudit({
      userId,
      action: 'PURCHASE_RETURN_RECORDED',
      entityType: 'PURCHASE_RETURN',
      entityId: createdReturn.id,
      details: {
        returnNumber,
        invoiceNumber: purchase.invoiceNumber,
        supplier: purchase.supplier.companyName,
        totalReturnValue,
        cashReceivedBack,
        reason: reason.trim(),
      },
      ipAddress: req.ip,
    });

    clearProductsCache();
    clearDashboardCache();
    clearSuppliersCache();

    res.status(201).json({
      success: true,
      message: `Purchase Return #${returnNumber} recorded! Stock automatically deducted and Supplier Ledger updated.`,
      purchaseReturn: createdReturn,
    });
  } catch (error: any) {
    console.error('createPurchaseReturn error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to process purchase return' });
  }
};

// DELETE /api/purchases/:id (Permanent Delete from DB and POS)
export const deletePurchase = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const purchase = await prisma.purchase.findUnique({
      where: { id },
      include: {
        items: true,
        supplier: true,
        purchaseReturns: {
          include: { items: true },
        },
      },
    });

    if (!purchase) {
      res.status(404).json({ success: false, message: 'Purchase not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Compute already-returned quantities and ledger adjustments so deleting doesn't double-revert
      const returnedBaseByProd: Record<string, number> = {};
      const returnIds: string[] = [];
      let totalReturnedLedgerNet = 0;

      for (const pr of purchase.purchaseReturns || []) {
        returnIds.push(pr.id);
        for (const pri of pr.items || []) {
          const origItem = purchase.items.find((pi) => pi.productId === pri.productId);
          const prod = await tx.product.findUnique({ where: { id: pri.productId } });
          const conv = Number(prod?.conversionFactor || 1);
          const retBase = origItem?.unitType === 'PRIMARY' ? Number(pri.quantity) * conv : Number(pri.quantity);
          returnedBaseByProd[pri.productId] = (returnedBaseByProd[pri.productId] || 0) + retBase;
        }
      }

      if (returnIds.length > 0) {
        const retLedgers = await tx.supplierLedger.findMany({
          where: { referenceId: { in: returnIds } },
        });
        for (const rl of retLedgers) {
          // Return reduced payable by (debit - credit)
          totalReturnedLedgerNet += Number(rl.debit || 0) - Number(rl.credit || 0);
        }
      }

      // 1. Revert net added stock for each item (purchased minus already returned)
      for (const item of purchase.items) {
        const prod = await tx.product.findUnique({ where: { id: item.productId } });
        if (prod) {
          const curStock = Number(prod.currentStock);
          const baseQty = Number(item.baseQuantity || item.quantity);
          const alreadyReturned = returnedBaseByProd[item.productId] || 0;
          const netStockToRevert = baseQty - alreadyReturned;
          const revertedStock = curStock - netStockToRevert;
          await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: new Prisma.Decimal(revertedStock) },
          });
        }
      }

      // 2. Revert supplier current payable (net of returns already credited)
      const curPayable = Number(purchase.supplier.currentPayable || 0);
      const rem = Number(purchase.remainingAmount || 0);
      const newPayable = curPayable - (rem - totalReturnedLedgerNet);

      await tx.supplier.update({
        where: { id: purchase.supplierId },
        data: { currentPayable: new Prisma.Decimal(newPayable) },
      });

      // 3. Delete payments linked to this purchase bill
      await tx.payment.deleteMany({
        where: { reference: purchase.invoiceNumber },
      });

      // 4. Delete supplier ledger entries linked to this purchase and its returns
      await tx.supplierLedger.deleteMany({
        where: { referenceId: { in: [purchase.id, ...returnIds] } },
      });

      await recalculateSupplierRunningBalance(purchase.supplierId, tx, { syncEntityBalance: false });

      // 5. Delete stock movements linked to this purchase and its returns
      await tx.stockMovement.deleteMany({
        where: { referenceId: { in: [purchase.id, ...returnIds] } },
      });

      // 6. Delete purchase return items and returns if any
      await tx.purchaseReturnItem.deleteMany({
        where: { purchaseReturn: { purchaseId: purchase.id } },
      });
      await tx.purchaseReturn.deleteMany({
        where: { purchaseId: purchase.id },
      });

      // 7. Delete purchase items
      await tx.purchaseItem.deleteMany({
        where: { purchaseId: purchase.id },
      });

      // 8. Permanently delete the purchase bill
      await tx.purchase.delete({
        where: { id: purchase.id },
      });
    });

    await logAudit({
      userId: req.user?.id,
      action: 'PURCHASE_DELETED',
      entityType: 'PURCHASE',
      entityId: purchase.id,
      details: {
        invoiceNumber: purchase.invoiceNumber,
        supplier: purchase.supplier.companyName,
        netAmount: purchase.netAmount,
      },
      ipAddress: req.ip,
    });

    clearProductsCache();
    clearDashboardCache();
    clearSuppliersCache();
    res.json({
      success: true,
      message: `Purchase bill #${purchase.invoiceNumber} permanently deleted. Stock and supplier ledger reverted.`,
    });
  } catch (error: any) {
    console.error('deletePurchase error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to delete purchase' });
  }
};

