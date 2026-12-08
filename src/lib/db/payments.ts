import 'server-only';
import { desc, eq } from 'drizzle-orm';
import type { Payment, PaymentStatus } from '@/lib/types';
import { db } from './client';
import { newId, nowIso } from './ids';
import { fromPayment, toPayment } from './mappers';
import { payments } from './schema';

/** รายการชำระเงินออนไลน์ — ledger แยกจาก orders เพื่อทำหน้า "การชำระเงิน" และเก็บประวัติลองจ่ายซ้ำ */
export async function listPayments(opts: { status?: PaymentStatus } = {}): Promise<Payment[]> {
  const q = db().select().from(payments);
  const rows = opts.status ? await q.where(eq(payments.status, opts.status)).orderBy(desc(payments.createdAt)) : await q.orderBy(desc(payments.createdAt));
  return rows.map(toPayment);
}

export async function findPayment(id: string): Promise<Payment | undefined> {
  const [r] = await db().select().from(payments).where(eq(payments.id, id));
  return r && toPayment(r);
}

export async function listPaymentsByOrder(orderId: string): Promise<Payment[]> {
  return (await db().select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt))).map(toPayment);
}

export async function createPayment(input: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Payment> {
  const now = nowIso();
  const payment: Payment = { id: newId('pay'), ...input, createdAt: now, updatedAt: now };
  await db().insert(payments).values(fromPayment(payment));
  return payment;
}

/** แก้รายการชำระแบบ atomic (ล็อกแถว) — webhook กับหลังบ้านอาจแก้พร้อมกัน */
export async function updatePayment(id: string, fn: (p: Payment) => Payment): Promise<Payment | undefined> {
  return db().transaction(async (tx) => {
    const [row] = await tx.select().from(payments).where(eq(payments.id, id)).for('update');
    if (!row) return undefined;
    const next: Payment = { ...fn(toPayment(row)), id, updatedAt: nowIso() };
    const [saved] = await tx.update(payments).set(fromPayment(next)).where(eq(payments.id, id)).returning();
    return toPayment(saved);
  });
}
