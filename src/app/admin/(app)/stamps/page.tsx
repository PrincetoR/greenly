import Link from 'next/link';
import { Plus, Stamp as StampIcon } from 'lucide-react';
import { requirePermission } from '@/lib/auth/session';
import { listStamps } from '@/lib/db/stamps';
import { listProducts } from '@/lib/db/products';
import { listCategories } from '@/lib/db/categories';
import { getTheme } from '@/lib/db/theme';
import { COLLECTIONS } from '@/lib/catalog/collections';
import { StampThumb } from '@/components/admin/stamp-thumb';
import { STICKER_STYLES } from '@/lib/sticker-styles';
import { deleteStamp, reorderStamps } from '@/lib/actions/stamps';
import { DragHandle, SortNumber, Sortable } from '@/components/admin/sortable';
import { STAMP_CORNERS, STAMP_SIZES, isFullStamp } from '@/lib/stamps';
import { Table, Td, Th } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { ACTIONS_BOX, ACTIONS_TD, ACTIONS_TH, STATUS_BOX, STATUS_TD, STATUS_TH } from '@/components/admin/table-cols';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';

export const metadata = { title: 'สติกเกอร์' };

const cornerLabel = (c: string) => STAMP_CORNERS.find((x) => x.value === c)?.label ?? c;

/** สติกเกอร์: โลโก้ PNG เล็ก ๆ ซ้อนมุมรูปสินค้า — มีได้หลายแบบ แล้วเลือกใช้ในหน้าสินค้า หรือตั้งให้ใช้กับทุกสินค้า */
export default async function StampsPage({ searchParams }: PageProps<'/admin/stamps'>) {
  await requirePermission('catalog.manage');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const [all, products, categories, theme] = await Promise.all([listStamps(), listProducts(), listCategories(), getTheme()]);
  // ค้นแบบเดียวกับหน้าหมวดหมู่ (พี่ต่อ 2026-12-10) — ลากจัดลำดับตอนกรองอยู่ได้ mergeOrder คงลำดับของตราที่ซ่อนไว้
  const stamps = q ? all.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())) : all;
  const usedBy = (id: string, all: boolean) => (all ? products.length : products.filter((p) => p.stampIds.includes(id)).length);
  // ผูกทั้งกลุ่ม: ชื่อกลุ่ม/หมวด (หลายกลุ่มนับรวม) — ต่อด้วยจำนวนสินค้าที่เลือกรายตัว
  const groupText = (s: (typeof all)[number]) => {
    const names = [...s.groups.collections.map((k) => COLLECTIONS.find((c) => c.key === k)?.label ?? k), ...s.groups.categoryIds.map((id) => `หมวด ${categories.find((c) => c.id === id)?.name ?? '?'}`)];
    return names.length === 0 ? '' : names.length === 1 ? names[0] : `${names.length} กลุ่ม`;
  };
  // ขนาดของแบบออกแบบในระบบเรียกตามระดับของรูปทรงนั้น (เหมือนในฟอร์ม)
  const sizeLabel = (s: (typeof all)[number]) => (s.design ? (['เล็ก', 'กลาง', 'ใหญ่'][STICKER_STYLES[s.design.style]?.sizes.indexOf(s.size) ?? -1] ?? `${s.size}%`) : (STAMP_SIZES.find((z) => z.value === s.size)?.label ?? s.size));

  return (
    <div>
      <h1 className="sr-only">สติกเกอร์</h1>
      {/* แถวค้นหาแบบหน้าหมวดหมู่ · หัวตารางติดจอแบบหน้าสินค้า (พี่ต่อ 2026-12-10) — แถวสูง 40 เท่าปุ่มขนาดปกติ + StickyMeasure ให้หัวติดตรงจุดเริ่ม ไม่ขยับ */}
      <form className={`grid auto-rows-[2.5rem] gap-3 sm:grid-cols-[1fr_auto_auto] ${STICKY_BAR}`}>
        <StickyMeasure />
        <input type="search" name="q" defaultValue={q} placeholder="ค้นหาสติกเกอร์" aria-label="ค้นหาสติกเกอร์" className="h-10" />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          ค้นหา
        </Button>
        {/* กว้างเท่ากันทั้งหน้าหมวดหมู่และสติกเกอร์ (8.75rem = ปุ่ม "สร้างโปรโมชัน" ที่ยาวสุด · ใช้ค่าเดียวกันทุกหน้า) สลับหน้าแล้วปุ่มไม่ขยับ — พี่ต่อ 2026-12-12 */}
        <Link href="/admin/stamps/new" className={buttonStyles({ className: 'h-auto! min-h-10 sm:min-w-[8.75rem] sm:justify-start' })}>
          <Plus className="size-4" aria-hidden />
          เพิ่มสติกเกอร์
        </Link>
      </form>
      {sp.saved && (
        <Alert tone="ok" className="mb-3">
          บันทึกสติกเกอร์แล้ว
        </Alert>
      )}
      {stamps.length === 0 ? (
        q ? (
          <EmptyState icon={<StampIcon />} title="ไม่พบสติกเกอร์" description="ลองเปลี่ยนคำค้น" />
        ) : (
          <EmptyState icon={<StampIcon />} title="ยังไม่มีสติกเกอร์" description="แปะบนรูปสินค้าได้ทุกแบบ เช่น โลโก้แบรนด์ หรือแถบโปร 12.12 ส่งฟรี" />
        )
      ) : (
        <Table stickyHead>
          <thead>
            <tr>
              {/* ด้ามจับแยกคอลัมน์จากเลขลำดับ (พี่ต่อ 2026-12-10) · ต่ำกว่า lg ระยะแคบลงให้ตารางพอดีการ์ดจอ 768 */}
              <Th className="w-px pr-0 pl-2 lg:pl-3" />
              <Th className="w-px px-1.5! text-right! lg:px-3!">ลำดับ</Th>
              {/* ระยะคอลัมน์แบบหน้าสินค้า (พี่ต่อ 2026-12-10): ตรากินที่เหลือ อื่น ๆ กว้างตามเนื้อหา + lg:pl-10 · สถานะกึ่งกลาง */}
              <Th className="w-full pl-6">สติกเกอร์</Th>
              {/* จอ md ซ่อน — หัวตารางติดจอทำให้ตารางเลื่อนข้างไม่ได้ ต้องพอดีการ์ด */}
              <Th className="hidden w-px lg:table-cell lg:pl-10">มุมที่แสดง</Th>
              <Th className="w-px pl-6 lg:pl-10">ใช้กับ</Th>
              {/* สถานะกว้างคงที่ (กล่องข้างใน w-14 — width ที่ตัวเซลล์ไม่มีผลเมื่อคอลัมน์ชื่อเป็น w-full) เท่าหน้าหมวดหมู่ — สลับหน้าไปมาแล้วคอลัมน์อยู่ที่เดิม (พี่ต่อ 2026-12-10) */}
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
            onReorder={reorderStamps}
            items={stamps.map((s) => ({
              id: s.id,
              node: (
                <tr data-sort-row={s.id} className="hover:bg-surface-alt/50">
                  <Td className="py-1.5 pr-0 pl-2 lg:pl-3">
                    <DragHandle id={s.id} label={s.name} number={false} />
                  </Td>
                  <Td className="px-1.5! text-right lg:px-3!">
                    <SortNumber id={s.id} />
                  </Td>
                  <Td className="max-w-0 pl-6 font-medium">
                    <span className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface-alt" aria-hidden>
                        <StampThumb stamp={s} theme={theme} px={32} />
                      </span>
                      {/* แถวสูงเท่าหน้าหมวดหมู่: ชื่อบรรทัดเดียว ย่อ … ชี้ดูชื่อเต็ม */}
                      <span className="truncate leading-6" title={s.name}>
                        {s.name}
                      </span>
                    </span>
                  </Td>
                  <Td className="hidden lg:pl-10 whitespace-nowrap lg:table-cell">
                    {cornerLabel(s.corner)}
                    {!isFullStamp(s.corner) && <> · {sizeLabel(s)}</>}
                  </Td>
                  <Td className="pl-6 whitespace-nowrap lg:pl-10">{s.applyAll ? <Badge tone="brand">ทุกสินค้า</Badge> : <Link href={`/admin/stamps/${s.id}?show=products#stamp-products`} className="text-sm underline-offset-2 hover:text-aqua-deep hover:underline" title="ดูสินค้าที่ใช้ / ถอดออก">{groupText(s) ? (usedBy(s.id, false) ? `${groupText(s)} + ${usedBy(s.id, false)} สินค้า` : groupText(s)) : `${usedBy(s.id, false)} สินค้า`}</Link>}</Td>
                  <Td className={STATUS_TD}>
                    <span className={STATUS_BOX}>{s.active ? <Badge tone="ok">เปิด</Badge> : <Badge>ปิด</Badge>}</span>
                  </Td>
                  <Td className={ACTIONS_TD}>
                    <div className={ACTIONS_BOX}>
                      <Link href={`/admin/stamps/${s.id}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                        แก้ไข
                      </Link>
                      <form action={deleteStamp}>
                        <input type="hidden" name="id" value={s.id} />
                        <ConfirmButton variant="danger" size="sm" className="border border-danger/50 text-danger!" message={`ลบสติกเกอร์ "${s.name}" ? สินค้าที่เลือกสติกเกอร์นี้ไว้จะไม่แสดงอีก`}>
                          ลบ
                        </ConfirmButton>
                      </form>
                    </div>
                  </Td>
                </tr>
              ),
            }))}
          />
        </Table>
      )}
    </div>
  );
}

