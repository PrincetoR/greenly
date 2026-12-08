import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { findPayment } from '@/lib/db/payments';
import { isDemo } from '@/lib/env';
import { isBeamChannelId } from '@/lib/payments/beam';
import { settleMockPayment } from '@/lib/payments/mock';

/**
 * Webhook รับผลชำระจาก Beam — **ตอนนี้เป็นตัวจำลอง ใช้ได้เฉพาะ DEMO_MODE**
 * นอกโหมดสาธิตตอบ 501 เสมอ: ยังไม่ได้ตรวจลายเซ็น ถ้าเปิดไว้ใครก็ยิงให้ออเดอร์กลายเป็น "จ่ายแล้ว" ได้
 * ต่อ Beam จริง: ตรวจลายเซ็นตามเอกสาร Beam (HMAC ด้วย secret จาก env) กับ raw body ก่อน parse + กันยิงซ้ำด้วย event id
 * ทดสอบ (demo): curl -X POST localhost:3000/api/payments/beam/webhook -H 'content-type: application/json' -d '{"event":"payment.succeeded","paymentId":"pay-xxxx","channel":"promptpay"}'
 */
export async function POST(req: Request) {
  if (!isDemo()) return NextResponse.json({ ok: false, error: 'not_implemented' }, { status: 501 });
  const body = (await req.json().catch(() => null)) as { event?: string; paymentId?: string; channel?: string; installmentTerm?: number } | null;
  if (!body?.event || !body.paymentId) return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  const payment = await findPayment(body.paymentId);
  if (!payment) return NextResponse.json({ ok: false, error: 'payment_not_found' }, { status: 404 });
  if (body.event !== 'payment.succeeded' && body.event !== 'payment.failed') return NextResponse.json({ ok: true, ignored: body.event });
  const channel = isBeamChannelId(body.channel) ? body.channel : 'promptpay';
  const result = await settleMockPayment(payment.id, channel, body.event === 'payment.succeeded' ? 'succeeded' : 'failed', body.installmentTerm ?? null);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, status: result?.status ?? payment.status });
}
