import Link from 'next/link';
import { requirePermission } from '@/lib/auth/session';
import { loadMoreAdminOrders } from '@/lib/actions/admin-lists';
import { sliceBatch } from '@/lib/admin-batch';
import { ORDER_STATUS_LABEL } from '@/lib/orders/labels';
import type { OrderStatus } from '@/lib/types';
import { ORDER_STATUSES, findAdminOrders, orderCards, orderRows } from '@/components/admin/rows/orders';
import { InfiniteList, MoreCards, MoreRows } from '@/components/admin/infinite-list';
import { Table, Th } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { Receipt } from 'lucide-react';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';

export const metadata = { title: 'คำสั่งซื้อ' };

export default async function OrdersPage({ searchParams }: PageProps<'/admin/orders'>) {
  await requirePermission('order.manage');
  const sp = await searchParams;
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const q = typeof sp.q === 'string' ? sp.q.trim().toLowerCase() : '';
  const query = { status: status ?? '', q };
  const { all, matched } = await findAdminOrders(query);
  const count = (s: OrderStatus) => all.filter((o) => o.status === s).length;
  // ทยอยโหลดตอนเลื่อนแทนการแบ่งหน้า (พี่ต่อ 2026-12-10 — แบบเดียวกับหน้ารายการสินค้า)
  const first = sliceBatch(matched);
  // eslint-disable-next-line react-hooks/purity
  const version = Date.now();

  return (
    <div>
      <h1 className="sr-only">คำสั่งซื้อ</h1>

      <div className={`flex flex-wrap items-center gap-2 ${STICKY_BAR}`}>
        <StickyMeasure />
        <Chip href="/admin/orders" active={!status}>
          ทั้งหมด
        </Chip>
        {ORDER_STATUSES.map((s) => (
          <Chip key={s} href={`/admin/orders?status=${s}`} active={status === s}>
            {ORDER_STATUS_LABEL[s]} ({count(s)})
          </Chip>
        ))}
        <form className="flex w-full gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input type="search" name="q" defaultValue={q} placeholder="เลขที่ / ชื่อ / เบอร์" aria-label="ค้นหาคำสั่งซื้อ" className="h-10 sm:w-72!" />
        </form>
      </div>

      {matched.length === 0 ? (
        <EmptyState icon={<Receipt />} title="ไม่มีคำสั่งซื้อ" description={q || status ? 'ลองเปลี่ยนตัวกรอง' : 'เมื่อลูกค้าสั่งซื้อ รายการจะขึ้นที่นี่'} />
      ) : (
        <InfiniteList key={JSON.stringify(query)} load={loadMoreAdminOrders} query={query} total={matched.length} version={version}>
          <div className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  <Th>เลขที่</Th>
                  <Th>วันที่</Th>
                  <Th className="w-full">ลูกค้า</Th>
                  <Th>ชำระ</Th>
                  {/* จัดส่งซ่อนต่ำกว่า xl — แถวสูงคงที่ 65 (ชื่อไม่ตัดบรรทัด) จอ 1024 ใส่ไม่พอ · ดูได้ในหน้ารายละเอียด/เมนูจัดส่ง */}
                  <Th className="hidden xl:table-cell">จัดส่ง</Th>
                  <Th className="text-right">ยอด</Th>
                  <Th>สถานะ</Th>
                </tr>
              </thead>
              <tbody>
                {orderRows(first)}
                <MoreRows cols={7} />
              </tbody>
            </Table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {orderCards(first)}
            <MoreCards height="h-[98px]" />
          </ul>
        </InfiniteList>
      )}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn('rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors', active ? 'bg-sea text-white ring-aqua' : 'bg-surface ring-line hover:bg-surface-alt')}>
      {children}
    </Link>
  );
}
