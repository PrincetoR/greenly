import 'server-only';
import Link from 'next/link';
import { listOrders } from '@/lib/db/orders';
import { formatBaht } from '@/lib/money';
import { formatDateTime } from '@/lib/datetime';
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE, PAYMENT_CHANNEL_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, PAYMENT_STATUS_TONE } from '@/lib/orders/labels';
import { carrierById } from '@/lib/shipping/carriers';
import type { Order, OrderStatus } from '@/lib/types';
import { Td } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

export const ORDER_STATUSES: OrderStatus[] = ['pending', 'paid', 'packing', 'shipped', 'done', 'returned', 'cancelled'];

export type AdminOrderQuery = { status: string; q: string };

/** ออเดอร์ตามตัวกรองของหน้า /admin/orders — หน้าและ action โหลดชุดถัดไปใช้ตัวเดียวกัน */
export async function findAdminOrders({ status, q }: AdminOrderQuery) {
  const all = await listOrders();
  const s = ORDER_STATUSES.includes(status as OrderStatus) ? status : '';
  const needle = q.trim().toLowerCase();
  const matched = all.filter((o) => (!s || o.status === s) && (!needle || `${o.orderNo} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(needle)));
  return { all, matched };
}

export function orderRows(orders: Order[]) {
  return orders.map((o) => (
    <tr key={o.id} className="hover:bg-surface-alt/50">
      <Td className="whitespace-nowrap">
        <Link href={`/admin/orders/${o.id}`} className="font-mono font-medium hover:text-aqua-deep">
          {o.orderNo}
        </Link>
      </Td>
      <Td className="whitespace-nowrap text-muted">{formatDateTime(o.createdAt)}</Td>
      {/* ลูกค้า = คอลัมน์ยืดหยุ่น (w-full + max-w-0) รับที่เหลือ ชื่อบรรทัดเดียวย่อ … — ชื่อยาวเคยตัดสองบรรทัด แถวสูงกว่าตารางอื่น (แถวมาตรฐาน 65) */}
      <Td className="max-w-0">
        <span className="block truncate leading-6" title={o.customer.name}>
          {o.customer.name}
        </span>
        <span className="block truncate text-xs text-muted">{o.customer.phone}</span>
      </Td>
      <Td className="text-muted">
        <span className="block whitespace-nowrap">{o.paymentMethod === 'cod' ? PAYMENT_LABEL.cod : o.payment?.channel ? PAYMENT_CHANNEL_LABEL[o.payment.channel] : 'Beam'}</span>
        {o.payment && <Badge tone={PAYMENT_STATUS_TONE[o.payment.status]}>{PAYMENT_STATUS_LABEL[o.payment.status]}</Badge>}
      </Td>
      <Td className="hidden text-muted xl:table-cell">
        {o.shipment ? (
          <>
            <span className="block whitespace-nowrap">{carrierById(o.shipment.carrier).short}</span>
            <span className="font-mono text-xs">{o.shipment.trackingNo}</span>
          </>
        ) : (
          '—'
        )}
      </Td>
      <Td className="text-right font-medium">{formatBaht(o.total)}</Td>
      <Td>
        <Badge tone={ORDER_STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
      </Td>
    </tr>
  ));
}

export function orderCards(orders: Order[]) {
  return orders.map((o) => (
    <li key={o.id}>
      <Link href={`/admin/orders/${o.id}`} className="cap card-hover block rounded-card border border-line bg-surface"><div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono font-medium">{o.orderNo}</span>
          <Badge tone={ORDER_STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
        </div>
        <p className="mt-1 text-sm">
          {o.customer.name} · {o.customer.phone}
        </p>
        <p className="mt-1 flex justify-between text-xs text-muted">
          <span>{formatDateTime(o.createdAt)}</span>
          <span className="text-base font-semibold text-ink">{formatBaht(o.total)}</span>
        </p>
      </div></Link>
    </li>
  ));
}
