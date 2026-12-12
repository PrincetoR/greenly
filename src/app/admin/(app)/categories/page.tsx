import Link from 'next/link';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { deleteCategory, reorderCategories } from '@/lib/actions/catalog';
import { DragHandle, SortNumber, Sortable } from '@/components/admin/sortable';
import { Table, Td, Th } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FolderOpen, Plus } from 'lucide-react';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { ACTIONS_BOX, ACTIONS_TD, ACTIONS_TH, STATUS_BOX, STATUS_TD, STATUS_TH } from '@/components/admin/table-cols';
import { SideIcon } from '@/components/side-icons';
import { ProductImage } from '@/components/product-image';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';

export const metadata = { title: 'หมวดหมู่' };

export default async function CategoriesPage({ searchParams }: PageProps<'/admin/categories'>) {
  await requirePermission('catalog.manage');
  const sp = await searchParams;
  const { error, count } = sp;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const [all, products] = await Promise.all([listCategories(), listProducts()]);
  const categories = q ? all.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : all;
  const countOf = (id: string) => products.filter((p) => p.categoryId === id).length;

  return (
    <div>
      {/* ไม่แสดงหัวหน้า เหมือนหน้าสินค้า (พี่ต่อสั่ง 2026-12-08) */}
      <h1 className="sr-only">หมวดหมู่</h1>

      {/* หัวตารางติดจอแบบหน้าสินค้า (พี่ต่อ 2026-12-10) — แถวสูง 40 เท่าปุ่มขนาดปกติ + StickyMeasure ให้หัวติดตรงจุดเริ่ม ไม่ขยับ */}
      <form className={`grid auto-rows-[2.5rem] gap-3 sm:grid-cols-[1fr_auto_auto] ${STICKY_BAR}`}>
        <StickyMeasure />
        <input type="search" name="q" defaultValue={q} placeholder="ค้นหาหมวดหมู่" aria-label="ค้นหาหมวดหมู่" className="h-10" />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          ค้นหา
        </Button>
        {/* กว้างเท่ากันทั้งหน้าหมวดหมู่และสติกเกอร์ (8.75rem = ปุ่ม "สร้างโปรโมชัน" ที่ยาวสุด · ใช้ค่าเดียวกันทุกหน้า) สลับหน้าแล้วปุ่มไม่ขยับ — พี่ต่อ 2026-12-12 */}
        <Link href="/admin/categories/new" className={buttonStyles({ className: 'h-auto! min-h-10 sm:min-w-[8.75rem] sm:justify-start' })}>
          <Plus className="size-4" aria-hidden />
          เพิ่มหมวดหมู่
        </Link>
      </form>

      {sp.saved && (
        <Alert tone="ok" className="mb-3">
          บันทึกหมวดหมู่แล้ว
        </Alert>
      )}
      {error === 'inuse' && (
        <Alert tone="warn" className="mb-3">
          ลบไม่ได้ — มีสินค้า {count} รายการอยู่ในหมวดนี้ ย้ายสินค้าออกก่อน
        </Alert>
      )}

      {categories.length === 0 && <EmptyState icon={<FolderOpen />} title="ไม่พบหมวดหมู่" description={q ? 'ลองเปลี่ยนคำค้น' : 'เริ่มจากเพิ่มหมวดหมู่แรก'} />}

      {/* ตารางบน desktop */}
      <div className={categories.length ? 'hidden md:block' : 'hidden'}>
        <Table stickyHead>
          <thead>
            <tr>
              {/* ด้ามจับแยกคอลัมน์จากเลขลำดับ (พี่ต่อ 2026-12-10) · ต่ำกว่า lg ระยะแคบลงให้ตารางพอดีการ์ดจอ 768 */}
              <Th className="w-px pr-0 pl-2 lg:pl-3" />
              <Th className="w-px px-1.5! text-right! lg:px-3!">ลำดับ</Th>
              {/* ระยะคอลัมน์แบบหน้าสินค้า (พี่ต่อ 2026-12-10): คอลัมน์หมวดหมู่กินที่เหลือ อื่น ๆ กว้างตามเนื้อหา + pl-6 lg:pl-10 · สถานะกึ่งกลาง */}
              <Th className="w-full pl-6">หมวดหมู่</Th>
              <Th className="w-px pl-6 lg:pl-10 text-right">สินค้า</Th>
              {/* สถานะกว้างคงที่ (กล่องข้างใน w-14 — width ที่ตัวเซลล์ไม่มีผลเมื่อคอลัมน์ชื่อเป็น w-full) เท่าหน้าสติกเกอร์ — สลับหน้าไปมาแล้วคอลัมน์อยู่ที่เดิม (พี่ต่อ 2026-12-10) */}
              <Th className={STATUS_TH}>
                <span className={STATUS_BOX}>สถานะ</span>
              </Th>
              <Th className={ACTIONS_TH}>
                <span className={ACTIONS_BOX}>จัดการ</span>
              </Th>
            </tr>
          </thead>
          <Sortable
            as="tbody"
            onReorder={reorderCategories}
            items={categories.map((c) => ({
              id: c.id,
              node: (
                <tr data-sort-row={c.id} className="icon-hover hover:bg-surface-alt/50">
                  <Td className="py-1.5 pr-0 pl-2 lg:pl-3">
                    <DragHandle id={c.id} label={c.name} number={false} />
                  </Td>
                  <Td className="px-1.5! text-right lg:px-3!">
                    <SortNumber id={c.id} />
                  </Td>
                  <Td className="max-w-0 pl-6 font-medium">
                    <span className="flex items-center gap-3">
                      {c.image ? (
                        <ProductImage src={c.image} alt="" size="thumb" fit="contain" className="size-10 shrink-0" />
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-sea text-white [&_svg]:size-5" aria-hidden>
                          <SideIcon name={c.icon ?? 'shopping-bag'} />
                        </span>
                      )}
                      {/* แถวสูงเท่าหน้าสติกเกอร์: รูป 40 + ชื่อบรรทัดเดียว ย่อ … ชี้ดูชื่อเต็ม */}
                      <span className="truncate leading-6" title={c.name}>
                        {c.name}
                      </span>
                    </span>
                  </Td>
                  <Td className="pl-6 lg:pl-10 text-right">{countOf(c.id)}</Td>
                  <Td className={STATUS_TD}>
                    <span className={STATUS_BOX}>{c.active ? <Badge tone="ok">แสดง</Badge> : <Badge>ซ่อน</Badge>}</span>
                  </Td>
                  <Td className={ACTIONS_TD}>
                    <div className={ACTIONS_BOX}>
                      <RowActions id={c.id} name={c.name} inUse={countOf(c.id) > 0} />
                    </div>
                  </Td>
                </tr>
              ),
            }))}
          />
        </Table>
      </div>

      {/* card list บนมือถือ */}
      <Sortable
        as="ul"
        className="flex flex-col gap-3 md:hidden"
        onReorder={reorderCategories}
        items={categories.map((c) => ({
          id: c.id,
          node: (
            <li data-sort-row={c.id} className="cap rounded-card border border-line bg-surface"><div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1">
                  <DragHandle id={c.id} label={c.name} />
                  <p className="truncate font-medium">{c.name}</p>
                </div>
                {c.active ? <Badge tone="ok">แสดง</Badge> : <Badge>ซ่อน</Badge>}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-muted">สินค้า {countOf(c.id)}</span>
                <RowActions id={c.id} name={c.name} inUse={countOf(c.id) > 0} />
              </div>
            </div></li>
          ),
        }))}
      />
    </div>
  );
}

function RowActions({ id, name, inUse }: { id: string; name: string; inUse: boolean }) {
  return (
    <div className="flex gap-1">
      <Link href={`/admin/categories/${id}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        แก้ไข
      </Link>
      <form action={deleteCategory}>
        <input type="hidden" name="id" value={id} />
        {/* ลบ = แดงละมุนแบบปุ่มปิดขายหน้าสินค้า (พี่ต่อ 2026-12-10) */}
        <ConfirmButton variant="danger" size="sm" className="border border-danger/50 text-danger!" disabled={inUse} title={inUse ? 'ย้ายสินค้าออกจากหมวดก่อน' : undefined} message={`ลบหมวดหมู่ "${name}" ?`}>
          ลบ
        </ConfirmButton>
      </form>
    </div>
  );
}
