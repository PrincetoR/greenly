import Link from 'next/link';
import { categoryOptionIcon } from '@/components/category-option-icon';
import { requirePermission } from '@/lib/auth/session';
import { loadMoreAdminProducts } from '@/lib/actions/admin-lists';
import { sliceBatch } from '@/lib/admin-batch';
import { findAdminProducts, productCards, productRowCtx, productRows } from '@/components/admin/rows/products';
import { InfiniteList, MoreCards, MoreRows } from '@/components/admin/infinite-list';
import { Table, Th } from '@/components/ui/table';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { ACTIONS_BOX, ACTIONS_TH, STATUS_BOX, STATUS_TH } from '@/components/admin/table-cols';
import { EmptyState } from '@/components/ui/empty-state';
import { Package, Plus } from 'lucide-react';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';

export const metadata = { title: 'สินค้าทั้งหมด' };

export default async function ProductsPage({ searchParams }: PageProps<'/admin/products'>) {
  await requirePermission('catalog.manage');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const categoryId = typeof sp.category === 'string' ? sp.category : '';
  const status = typeof sp.status === 'string' ? sp.status : '';

  const query = { q, categoryId, status };
  const { products, categories, threshold } = await findAdminProducts(query);
  // ส่งแค่ชุดแรก ที่เหลือโหลดตอนเลื่อน (พี่ต่อ 2026-12-10: 929 ตัวทีเดียว ~11 MB ช้ามาก)
  const first = sliceBatch(products);
  const ctx = productRowCtx(categories, threshold);
  // เวลาที่สร้างหน้า — เปลี่ยนเมื่อ action แก้ข้อมูลแล้วหน้าถูกดึงใหม่ ให้รายการที่โหลดต่อไว้ดึงใหม่ตาม
  // eslint-disable-next-line react-hooks/purity
  const version = Date.now();

  return (
    <div>
      {/* ไม่แสดงหัวหน้า/จำนวนรายการ (พี่ต่อสั่ง 2026-12-08) — เมนูซ้ายบอกอยู่แล้ว · h1 คงไว้ให้โปรแกรมอ่านหน้าจอ */}
      <h1 className="sr-only">สินค้าทั้งหมด</h1>

      {/* แถวสูง 40 เท่าปุ่มขนาดปกติ (พี่ต่อ 2026-12-10) · เต็มพิกเซล (ช่องกรอกเดิม 43.6 จาก line-height 1.6) — หัวตารางติดจอตรงจุดเริ่มพอดี ไม่ขยับเศษพิกเซลตอนเริ่มเลื่อน (พี่ต่อ 2026-12-10) */}
      <form className={`grid auto-rows-[2.5rem] gap-3 sm:grid-cols-[1fr_1fr_auto_auto] lg:grid-cols-[1fr_180px_128px_auto_auto] ${STICKY_BAR}`}>
        <StickyMeasure />
        <input type="search" name="q" defaultValue={q} placeholder="ค้นหาชื่อ / รหัสสินค้า" aria-label="ค้นหาสินค้า" className="h-10 sm:col-span-4 lg:col-span-1" />
        <Select muted name="category" defaultValue={categoryId} aria-label="กรองหมวดหมู่" options={[{ value: '', label: 'ทุกหมวดหมู่', icon: categoryOptionIcon() }, ...categories.map((c) => ({ value: c.id, label: c.name, icon: categoryOptionIcon(c.icon) }))]} />
        <Select
          muted
          name="status"
          defaultValue={status}
          aria-label="กรองสถานะ"
          options={[
            { value: '', label: 'ทุกสถานะ' },
            { value: 'active', label: 'เปิดขาย' },
            { value: 'inactive', label: 'ปิดขาย' },
            { value: 'low', label: 'ใกล้หมด' },
          ]}
        />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          ค้นหา
        </Button>
        <Link href="/admin/products/new" className={buttonStyles({ className: 'h-auto! min-h-10 sm:min-w-[8.75rem] sm:justify-start' })}>
          <Plus className="size-4" aria-hidden />
          เพิ่มสินค้าใหม่
        </Link>
      </form>

      {sp.saved && <Alert tone="ok" className="mb-3">บันทึกสินค้าแล้ว</Alert>}

      {products.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title="ไม่พบสินค้า"
          description={q || categoryId || status ? 'ลองเปลี่ยนคำค้นหรือตัวกรอง' : 'เริ่มจากเพิ่มสินค้าชิ้นแรก'}
          action={
            <Link href="/admin/products/new" className={buttonStyles()}>
              เพิ่มสินค้า
            </Link>
          }
        />
      ) : (
        <InfiniteList key={JSON.stringify(query)} load={loadMoreAdminProducts} query={query} total={products.length} version={version}>
          <div className="hidden lg:block">
            <Table stickyHead>
              <thead>
                <tr>
                  {/* พื้นที่เหลือให้คอลัมน์สินค้า (w-full) · คอลัมน์อื่นกว้างเท่าเนื้อหา (w-px) — ไม่ให้มีช่องว่างโล่งข้างสถานะ (พี่ต่อ 2026-12-09) */}
                  <Th className="w-px" />
                  <Th className="w-full">สินค้า</Th>
                  <Th className="hidden w-px xl:table-cell">หมวดหมู่</Th>
                  <Th className="w-px pl-10 text-right">ราคา</Th>
                  <Th className="w-px pl-10 text-right">คงเหลือ</Th>
                  <Th className={STATUS_TH}>
                    <span className={STATUS_BOX}>สถานะ</span>
                  </Th>
                  <Th className={ACTIONS_TH}>
                    <span className={ACTIONS_BOX}>จัดการ</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {productRows(first, ctx)}
                <MoreRows cols={6} />
              </tbody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {productCards(first, ctx)}
            <MoreCards height="h-28" />
          </ul>
        </InfiniteList>
      )}
    </div>
  );
}

