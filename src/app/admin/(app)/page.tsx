import Link from 'next/link';
import { requireSession } from '@/lib/auth/session';
import { roleCan } from '@/lib/auth/roles';
import { listOrders } from '@/lib/db/orders';
import { listProducts } from '@/lib/db/products';
import { loadPromotionContext } from '@/lib/promotions/service';
import { promotionStatus } from '@/lib/pricing/status';
import { formatBaht } from '@/lib/money';
import { parseRange, RANGES } from '@/lib/analytics/periods';
import { salesReport } from '@/lib/analytics/sales';
import { Card, CardHeader } from '@/components/ui/card';
import { BarChart, RangeTabs, Stat } from '@/components/admin/analytics';

export const metadata = { title: 'แดชบอร์ด' };

/**
 * แดชบอร์ด = KPI 4 ใบ (กดไปดูรายละเอียด) + การ์ดยอดขาย · เอาการ์ดโปรกระตุ้นยอด/หมวดขายดี/สินค้าขายดีออกแล้ว (พี่ต่อ 2026-12-11)
 * ช่วงเวลาเลือกผ่าน ?range=day|month|year — ทุกการ์ดสถิติใช้ช่วงเดียวกัน
 */
export default async function AdminDashboard({ searchParams }: PageProps<'/admin'>) {
  const [session, sp] = await Promise.all([requireSession(), searchParams]);
  const [orders, products, ctx] = await Promise.all([listOrders(), listProducts(), loadPromotionContext()]);
  const { settings, promotions, usage, now } = ctx;
  const range = parseRange(sp.range);

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const active = orders.filter((o) => o.status !== 'cancelled');
  const today = active.filter((o) => new Date(o.createdAt) >= startOfToday);
  const revenueToday = today.reduce((s, o) => s + o.total, 0);
  const pending = orders.filter((o) => o.status === 'pending');
  const toShip = orders.filter((o) => o.status === 'paid' || o.status === 'packing').length;
  const lowStock = products.filter((p) => p.active && p.stock <= settings.lowStockThreshold);
  const live = promotions.filter((p) => promotionStatus(p, now, usage[p.id]) === 'live');
  const canOrders = roleCan(session.role, 'order.manage');
  const canPromo = roleCan(session.role, 'promotion.manage');

  const sales = salesReport(orders, range, now);
  const hint = RANGES.find((r) => r.value === range)!.hint;

  return (
    // ระยะระหว่างการ์ดทุกช่องเท่ากัน 12px (เท่าการ์ดหน้าร้าน — พี่ต่อสั่ง) · gap คอลัมน์ซ้าย/ขวายัง 16
    // เป็น flex คอลัมน์ ไม่ใช่ grid: track ของ grid จะถ่างตาม min-content ของตารางข้างใน (overflow-x-auto ไม่ช่วย) จนหน้าเลื่อนข้างได้
    <div className="flex flex-col gap-3">
      {/* ไม่มีหัวข้อ/บรรทัดทักทาย (พี่ต่อเอาออก) — แถว KPI เริ่มที่ขอบบนเดียวกับ แผงเมนูซ้าย · ชื่อหน้าอยู่ใน metadata.title */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="ยอดขายวันนี้" value={formatBaht(revenueToday)} sub={`${today.length} ออเดอร์`} href={canOrders ? '/admin/orders' : undefined} />
        <Kpi label="รอยืนยัน/ชำระ" value={String(pending.length)} sub={`ออเดอร์ · รอแพ็ค/กำลังแพ็ค ${toShip}`} href={canOrders ? '/admin/orders?status=pending' : undefined} tone={pending.length > 0 ? 'warn' : undefined} />
        <Kpi label="สินค้าใกล้หมด" value={String(lowStock.length)} sub={`≤ ${settings.lowStockThreshold} ชิ้น`} href="/admin/products?status=low" tone={lowStock.length > 0 ? 'danger' : undefined} />
        <Kpi label="โปรที่กำลังใช้งาน" value={String(live.length)} sub="โปรโมชัน" href={canPromo ? '/admin/promotions?status=live' : '/promotions'} />
      </div>

      {/* ยอดขายตามช่วงเวลา */}
      <Card>
        <CardHeader title="ยอดขาย" description={`${hint} · เทียบกับช่วงก่อนหน้าที่ยาวเท่ากัน · ไม่นับออเดอร์ที่ยกเลิก`} action={<RangeTabs range={range} />} />
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Stat label="ยอดขาย" value={formatBaht(sales.current.revenue)} sub={`ช่วงก่อน ${formatBaht(sales.previous.revenue)}`} delta={sales.change.revenue} />
          <Stat label="ออเดอร์" value={`${sales.current.orders.toLocaleString('th-TH')} ออเดอร์`} sub={`ช่วงก่อน ${sales.previous.orders.toLocaleString('th-TH')}`} delta={sales.change.orders} />
          <Stat label="เฉลี่ยต่อออเดอร์" value={formatBaht(sales.current.aov)} sub={`ช่วงก่อน ${formatBaht(sales.previous.aov)}`} delta={sales.change.aov} />
        </div>
        <div className="px-5 pb-5">
          <BarChart points={sales.points} labelEvery={range === 'day' ? 5 : 1} />
        </div>
      </Card>

    </div>
  );
}

function Kpi({ label, value, sub, href, tone }: { label: string; value: string; sub?: string; href?: string; tone?: 'warn' | 'danger' }) {
  const body = (
    <>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone === 'warn' ? 'text-warn' : tone === 'danger' ? 'text-danger-ink' : ''}`}>{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </>
  );
  const cls = 'cap block rounded-card bg-surface border border-line';
  return href ? (
    <Link href={href} className={`${cls} card-hover`}><div className="p-4">
      {body}
    </div></Link>
  ) : (
    <div className={cls}><div className="p-4">{body}</div></div>
  );
}
