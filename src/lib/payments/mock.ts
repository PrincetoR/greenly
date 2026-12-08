import 'server-only';
import type { Payment, PaymentStatus } from '@/lib/types';
import { findPayment, updatePayment } from '@/lib/db/payments';
import { updateOrder, withEvent } from '@/lib/db/orders';
import { nowIso } from '@/lib/db/ids';
import { isDemo } from '@/lib/env';
import { PAYMENT_CHANNEL_LABEL } from '@/lib/orders/labels';
import { beamFee, mockReference, type BeamChannelId } from './beam';
import { isExpired } from './service';

/**
 * ผลชำระจำลอง (โหมดสาธิตเท่านั้น) — ปุ่ม "จำลองสำเร็จ/ไม่สำเร็จ" ที่หน้า /pay และ webhook mock เรียกตัวนี้
 * เทียบได้กับ webhook `payment.succeeded` / `payment.failed` ของจริง · นอกโหมดสาธิต throw ทันที: ใครเรียกได้ = ได้ของฟรี
 */
export async function settleMockPayment(paymentId: string, channel: BeamChannelId, outcome: 'succeeded' | 'failed', installmentTerm: number | null): Promise<Payment | undefined> {
  if (!isDemo()) throw new Error('settleMockPayment ใช้ได้เฉพาะ DEMO_MODE');
  const existing = await findPayment(paymentId);
  if (!existing || existing.status !== 'pending') return existing;
  if (isExpired(existing)) {
    await updatePayment(paymentId, (p) => ({ ...p, status: 'expired' }));
    await updateOrder(existing.orderId, (o) => (o.payment?.paymentId === paymentId ? { ...o, payment: { ...o.payment, status: 'expired' } } : o));
    return { ...existing, status: 'expired' };
  }
  const fee = outcome === 'succeeded' ? beamFee(channel, existing.amount) : 0;
  const paidAt = outcome === 'succeeded' ? nowIso() : null;
  const reference = mockReference(`${paymentId}-${outcome}`);
  const payment = await updatePayment(paymentId, (p) => ({ ...p, channel, installmentTerm, status: outcome, fee, net: outcome === 'succeeded' ? p.amount - fee : 0, paidAt, reference }));
  await updateOrder(existing.orderId, (o) => {
    const summary = { provider: 'beam' as const, channel, paymentId, status: outcome as PaymentStatus, amount: existing.amount, fee, paidAt, refundedAmount: 0 };
    if (outcome !== 'succeeded') return withEvent({ ...o, payment: summary }, 'payment', 'system', `ชำระผ่าน Beam (${PAYMENT_CHANNEL_LABEL[channel]}) ไม่สำเร็จ`);
    // จ่ายสำเร็จ → ออเดอร์เข้าคิวแพ็ค (เฉพาะที่ยังรอชำระ — กันจ่ายซ้ำ)
    const next = { ...o, payment: summary, status: o.status === 'pending' ? ('paid' as const) : o.status };
    return withEvent(next, 'paid', 'system', `ชำระผ่าน Beam (${PAYMENT_CHANNEL_LABEL[channel]}${installmentTerm ? ` ${installmentTerm} งวด` : ''}) สำเร็จ · อ้างอิง ${reference}`);
  });
  return payment;
}
