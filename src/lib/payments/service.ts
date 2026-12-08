import 'server-only';
import type { Order, Payment, PaymentStatus } from '@/lib/types';
import { createPayment, findPayment, updatePayment } from '@/lib/db/payments';
import { updateOrder, withEvent } from '@/lib/db/orders';
import { getSettings } from '@/lib/db/settings';
import { isDemo } from '@/lib/env';
import type { Settings } from '@/lib/types';
import { nowIso } from '@/lib/db/ids';

/**
 * ชั้นชำระเงินออนไลน์ — ตอนนี้มีแต่ตัวจำลอง (lib/payments/mock.ts) ใช้ได้เฉพาะ DEMO_MODE
 * ต่อ Beam จริง: startBeamPayment เรียก API สร้าง charge · ผลจริงเข้าทาง webhook ที่ตรวจลายเซ็นแล้ว · แล้วแก้ onlinePaymentAvailable ให้คืน true
 */
export async function startBeamPayment(order: Order): Promise<Payment> {
  const { payments } = await getSettings();
  const expiresAt = new Date(Date.now() + payments.beam.expiryMinutes * 60_000).toISOString();
  const payment = await createPayment({
    orderId: order.id,
    orderNo: order.orderNo,
    provider: 'beam',
    channel: null,
    amount: order.total,
    fee: 0,
    net: 0,
    status: 'pending',
    reference: null,
    installmentTerm: null,
    customer: { name: order.customer.name, phone: order.customer.phone },
    refunds: [],
    paidAt: null,
    expiresAt,
  });
  await updateOrder(order.id, (o) => ({
    ...o,
    payment: { provider: 'beam', channel: null, paymentId: payment.id, status: 'pending', amount: order.total, fee: 0, paidAt: null, refundedAmount: 0 },
  }));
  return payment;
}

/**
 * ร้านรับชำระออนไลน์ได้ไหม — ยังไม่ได้เชื่อม Beam API จริง จึงเปิดได้แค่ในโหมดสาธิต
 * production (DEMO_MODE ปิด) = COD อย่างเดียว · ห้ามเปิดตัวจำลองบน production เพราะลูกค้ากด "จำลองสำเร็จ" ได้ของฟรี
 */
export function onlinePaymentAvailable(settings: Pick<Settings, 'payments'>): boolean {
  return isDemo() && settings.payments.beam.enabled;
}

export function isExpired(p: Payment, now = new Date()): boolean {
  return p.status === 'pending' && new Date(p.expiresAt) <= now;
}

/** คืนเงิน (mock) — เต็มจำนวนหรือบางส่วน · เงินกลับช่องทางเดิม */
export async function refundPayment(paymentId: string, amount: number, reason: string, by: string): Promise<{ ok: boolean; message?: string }> {
  const p = await findPayment(paymentId);
  if (!p) return { ok: false, message: 'ไม่พบรายการชำระ' };
  const refunded = p.refunds.reduce((s, r) => s + r.amount, 0);
  if (p.status !== 'succeeded' && p.status !== 'partially_refunded') return { ok: false, message: 'คืนเงินได้เฉพาะรายการที่ชำระสำเร็จ' };
  if (!Number.isInteger(amount) || amount <= 0 || amount > p.amount - refunded) return { ok: false, message: `ยอดคืนต้องอยู่ระหว่าง 0.01 ถึง ${((p.amount - refunded) / 100).toFixed(2)} บาท` };
  const total = refunded + amount;
  const status: PaymentStatus = total >= p.amount ? 'refunded' : 'partially_refunded';
  const refund = { id: `rf-${Date.now().toString(36)}`, amount, reason, at: nowIso(), by };
  await updatePayment(paymentId, (x) => ({ ...x, status, refunds: [...x.refunds, refund] }));
  await updateOrder(p.orderId, (o) => withEvent({ ...o, payment: o.payment ? { ...o.payment, status, refundedAmount: total } : o.payment }, 'payment', by, `คืนเงิน ${(amount / 100).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท ผ่าน Beam${reason ? ` — ${reason}` : ''}`));
  return { ok: true };
}
