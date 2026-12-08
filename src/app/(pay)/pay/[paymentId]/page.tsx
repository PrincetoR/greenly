import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findPayment } from '@/lib/db/payments';
import { findOrder } from '@/lib/db/orders';
import { getSettings } from '@/lib/db/settings';
import { availableChannels } from '@/lib/payments/beam';
import { isExpired } from '@/lib/payments/service';
import { isDemo } from '@/lib/env';
import { formatBaht } from '@/lib/money';
import { PAYMENT_STATUS_LABEL } from '@/lib/orders/labels';
import { buttonStyles } from '@/components/ui/button';
import { PaymentCheckout } from '@/components/pay/checkout';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

export const metadata = { title: 'ชำระเงิน' };

/** หน้าชำระเงินของแอป — ลูกค้าเลือกวิธีชำระ แล้ว "จำลอง" ผลสำเร็จ/ไม่สำเร็จ (ของจริงหลังบ้านเชื่อม API Beam เอง ไม่โชว์แบรนด์ให้ลูกค้าเห็น) */
export default async function PayPage({ params, searchParams }: PageProps<'/pay/[paymentId]'>) {
  // หน้านี้ทั้งหน้าเป็นตัวจำลอง (ฟอร์มบัตร/QR ปลอม) — นอกโหมดสาธิตไม่มีให้เข้า
  if (!isDemo()) notFound();
  const { paymentId } = await params;
  const sp = await searchParams;
  const [payment, settings] = await Promise.all([findPayment(paymentId), getSettings()]);
  if (!payment) notFound();
  const order = await findOrder(payment.orderId);
  if (!order) notFound();
  const expired = isExpired(payment) || Boolean(sp.expired);

  if (payment.status !== 'pending' || expired) {
    const succeeded = payment.status === 'succeeded';
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <span className={`mx-auto flex size-16 items-center justify-center rounded-full ${succeeded ? 'bg-ok-soft text-ok-ink' : expired ? 'bg-surface-alt text-muted' : 'bg-danger-soft text-danger-ink'}`} aria-hidden>
          {succeeded ? <CheckCircle2 className="size-8" /> : expired ? <Clock className="size-8" /> : <XCircle className="size-8" />}
        </span>
        <h1 className="mt-4 text-2xl font-bold">{succeeded ? 'ชำระเงินสำเร็จ' : expired ? 'รายการชำระหมดอายุ' : PAYMENT_STATUS_LABEL[payment.status]}</h1>
        <p className="mt-2 text-sm text-muted">
          คำสั่งซื้อ <span className="font-mono font-semibold text-ink">{payment.orderNo}</span> · {formatBaht(payment.amount)}
          {expired && ' — กลับไปที่คำสั่งซื้อเพื่อสร้างรายการชำระใหม่'}
        </p>
        <Link href={`/order/${payment.orderNo}${succeeded ? '?paid=1' : ''}`} className={`${buttonStyles()} mt-6`}>
          กลับไปที่คำสั่งซื้อ
        </Link>
      </div>
    );
  }

  return (
    <PaymentCheckout
      payment={{ id: payment.id, orderNo: payment.orderNo, amount: payment.amount, expiresAt: payment.expiresAt }}
      merchant={settings.storeName}
      channels={availableChannels(settings.payments, payment.amount)}
      items={order.lines.filter((l) => !l.isGift).map((l) => ({ name: l.name, qty: l.qty }))}
      error={typeof sp.error === 'string' ? sp.error : null}
    />
  );
}
