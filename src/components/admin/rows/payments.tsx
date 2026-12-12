import 'server-only';
import Link from 'next/link';
import { listPayments } from '@/lib/db/payments';
import { refundPaymentAction } from '@/lib/actions/payments';
import { formatBaht } from '@/lib/money';
import { formatDateTime } from '@/lib/datetime';
import { PAYMENT_CHANNEL_LABEL, PAYMENT_STATUS_LABEL, PAYMENT_STATUS_TONE } from '@/lib/orders/labels';
import type { Payment, PaymentStatus } from '@/lib/types';
import { Td } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const PAYMENT_STATUSES: PaymentStatus[] = ['succeeded', 'pending', 'failed', 'expired', 'refunded', 'partially_refunded'];

export type AdminPaymentQuery = { status: string; q: string };

/** รายการชำระตามตัวกรองของแท็บ "รายการ" — หน้าและ action โหลดชุดถัดไปใช้ตัวเดียวกัน */
export async function findAdminPayments({ status, q }: AdminPaymentQuery, all?: Payment[]) {
  const payments = all ?? (await listPayments());
  const s = PAYMENT_STATUSES.includes(status as PaymentStatus) ? status : '';
  const needle = q.trim().toLowerCase();
  return payments.filter((p) => (!s || p.status === s) && (!needle || `${p.orderNo} ${p.reference ?? ''} ${p.customer.name} ${p.customer.phone}`.toLowerCase().includes(needle)));
}

/** ลิงก์กลับหลังคืนเงิน — คงตัวกรองเดิม */
export function paymentsBackHref({ status, q }: AdminPaymentQuery) {
  const p = new URLSearchParams({ tab: 'transactions' });
  if (status) p.set('status', status);
  if (q) p.set('q', q);
  return `/admin/payments?${p.toString()}`;
}

export function paymentRows(rows: Payment[], back: string) {
  return rows.map((p) => {
    const refundedAmt = p.refunds.reduce((s, r) => s + r.amount, 0);
    const refundable = p.status === 'succeeded' || p.status === 'partially_refunded' ? p.amount - refundedAmt : 0;
    return (
      <tr key={p.id} className="hover:bg-surface-alt/50">
        <Td className="whitespace-nowrap text-muted">{formatDateTime(p.paidAt ?? p.createdAt)}</Td>
        {/* คอลัมน์ยืดหยุ่น (w-full + max-w-0) ชื่อลูกค้าบรรทัดเดียวย่อ … — เดิมตัดหลายบรรทัด แถวสูง 119 (แถวมาตรฐาน 65) */}
        <Td className="max-w-0">
          <Link href={`/admin/orders/${p.orderId}`} className="block truncate font-mono font-medium hover:text-aqua-deep">
            {p.orderNo}
          </Link>
          <span className="block truncate text-xs text-muted" title={p.customer.name}>
            {p.customer.name}
          </span>
        </Td>
        <Td className="whitespace-nowrap">
          {p.channel ? PAYMENT_CHANNEL_LABEL[p.channel] : '—'}
          {p.installmentTerm && <span className="block text-xs text-muted">{p.installmentTerm} งวด</span>}
        </Td>
        <Td className="text-right tabular-nums">{formatBaht(p.amount)}</Td>
        <Td className="hidden text-right text-accent tabular-nums xl:table-cell">{p.fee ? `-${formatBaht(p.fee)}` : '—'}</Td>
        <Td className="text-right font-medium tabular-nums">{p.net ? formatBaht(p.net - refundedAmt) : '—'}</Td>
        <Td>
          <Badge tone={PAYMENT_STATUS_TONE[p.status]}>{PAYMENT_STATUS_LABEL[p.status]}</Badge>
          {refundedAmt > 0 && <span className="block text-xs text-muted">คืน {formatBaht(refundedAmt)}</span>}
        </Td>
        <Td className="hidden max-w-24 truncate font-mono text-xs text-muted xl:table-cell" title={p.reference ?? undefined}>
          {p.reference ?? '—'}
        </Td>
        <Td>
          {refundable > 0 && (
            <details className="relative">
              <summary className="cursor-pointer text-xs font-medium text-brand">คืนเงิน</summary>
              <form action={refundPaymentAction} className="absolute right-0 z-10 mt-1 grid w-56 gap-2 rounded-lg border border-line bg-surface p-3 shadow-lg">
                <input type="hidden" name="paymentId" value={p.id} />
                <input type="hidden" name="back" value={back} />
                <input name="amount" type="number" step="0.01" min={0.01} max={refundable / 100} defaultValue={(refundable / 100).toFixed(2)} aria-label="ยอดคืน (บาท)" className="h-9!" />
                <input name="reason" placeholder="เหตุผล" aria-label="เหตุผล" className="h-9!" />
                <Button type="submit" size="sm" variant="secondary">
                  ยืนยันคืนเงิน
                </Button>
              </form>
            </details>
          )}
        </Td>
      </tr>
    );
  });
}
