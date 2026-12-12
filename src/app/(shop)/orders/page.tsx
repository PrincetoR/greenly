import Link from 'next/link';
import { readGuestId } from '@/lib/guest';
import { listOrdersByGuest } from '@/lib/db/orders';
import { formatBaht } from '@/lib/money';
import { formatDateTime } from '@/lib/datetime';
import { ORDER_STATUS_HINT, ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from '@/lib/orders/labels';
import { carrierById } from '@/lib/shipping/carriers';
import { ProductImage } from '@/components/product-image';
import { OrderLookupForm } from '@/components/shop/order-lookup-form';
import { Badge } from '@/components/ui/badge';
import { buttonStyles } from '@/components/ui/button';
import { Package } from 'lucide-react';

export const metadata = { title: 'ประวัติการสั่งซื้อ' };

/**
 * ประวัติสั่งซื้อของเบราว์เซอร์นี้ (guest id) — ไม่ต้อง login
 * ออเดอร์จากเครื่องอื่นดึงมาได้ด้วยฟอร์มด้านล่าง (เลขที่ + เบอร์โทร)
 */
export default async function MyOrdersPage() {
  const guestId = await readGuestId();
  const orders = guestId ? await listOrdersByGuest(guestId) : [];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
      <h1 className="text-2xl leading-10 font-bold">ประวัติการสั่งซื้อ</h1>
      <p className="mt-1 text-sm text-muted">ระบบจำเครื่องนี้ไว้ให้โดยไม่ต้องสมัครสมาชิก — คำสั่งซื้อที่ทำจากเครื่องนี้จะแสดงที่นี่</p>

      {orders.length === 0 ? (
        <div className="mt-4 rounded-card border border-dashed border-line bg-surface px-6 py-10 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-surface-alt text-muted" aria-hidden>
            <Package className="size-7" />
          </span>
          <p className="mt-3 font-semibold">ยังไม่มีคำสั่งซื้อในเครื่องนี้</p>
          <p className="mt-1 text-sm text-muted">เคยสั่งจากเครื่องอื่น? ค้นหาด้วยเลขที่คำสั่งซื้อและเบอร์โทรด้านล่าง</p>
          <Link href="/products" className={`${buttonStyles()} mt-5`}>
            เลือกซื้อสินค้า
          </Link>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/order/${o.orderNo}`} className="cap group card-hover block rounded-card bg-surface border border-line"><div className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold transition-colors group-hover:text-aqua-deep">{o.orderNo}</span>
                  <Badge tone={ORDER_STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {formatDateTime(o.createdAt)} · {o.status === 'shipped' && o.shipment ? `${carrierById(o.shipment.carrier).short} ${o.shipment.trackingNo}` : ORDER_STATUS_HINT[o.status]}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {o.lines.slice(0, 4).map((l, i) => (
                      <ProductImage key={i} src={l.image} alt="" size="thumb" className="size-10 rounded-md ring-2 ring-surface" />
                    ))}
                  </div>
                  <span className="text-sm text-muted">
                    {o.lines.reduce((s, l) => s + l.qty, 0)} ชิ้น{o.lines.length > 4 && ` · ${o.lines.length} รายการ`}
                  </span>
                  <span className="ml-auto font-bold">{formatBaht(o.total)}</span>
                </div>
              </div></Link>
            </li>
          ))}
        </ul>
      )}

      <section className="cap mt-10 rounded-card bg-surface border border-line"><div className="p-5">
        <h2 className="font-semibold">ค้นหาคำสั่งซื้อจากเครื่องอื่น</h2>
        <p className="mt-1 mb-4 text-sm text-muted">กรอกเลขที่คำสั่งซื้อและเบอร์โทรที่ใช้สั่ง — ระบบจะจำไว้ในเครื่องนี้ให้ด้วย</p>
        <OrderLookupForm />
      </div></section>
    </div>
  );
}
