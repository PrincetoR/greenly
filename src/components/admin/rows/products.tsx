import 'server-only';
import Link from 'next/link';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { getSettings } from '@/lib/db/settings';
import { toggleProductActive } from '@/lib/actions/catalog';
import { formatBaht } from '@/lib/money';
import type { Product } from '@/lib/types';
import { ProductImage } from '@/components/product-image';
import { Td } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button, buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { ACTIONS_BOX, ACTIONS_TD, STATUS_BOX, STATUS_TD } from '@/components/admin/table-cols';

export type AdminProductQuery = { q: string; categoryId: string; status: string };

/** สินค้าตามตัวกรองของหน้า /admin/products — หน้าและ action โหลดชุดถัดไปใช้ตัวเดียวกัน ช่วงจึงต่อกันพอดี */
export async function findAdminProducts({ q, categoryId, status }: AdminProductQuery) {
  const [all, categories, settings] = await Promise.all([listProducts({ q, categoryId: categoryId || undefined, sort: 'newest' }), listCategories(), getSettings()]);
  const threshold = settings.lowStockThreshold;
  const products = all.filter((p) => {
    if (status === 'active') return p.active;
    if (status === 'inactive') return !p.active;
    if (status === 'low') return p.stock <= threshold;
    return true;
  });
  return { products, categories, threshold };
}

type Ctx = { catName: Map<string, string>; threshold: number };
export const productRowCtx = (categories: { id: string; name: string }[], threshold: number): Ctx => ({ catName: new Map(categories.map((c) => [c.id, c.name])), threshold });

/** แถวตาราง (จอ lg+) */
export function productRows(products: Product[], { catName, threshold }: Ctx) {
  return products.map((p) => (
    <tr key={p.id} className="hover:bg-surface-alt/50">
      <Td>
        <ProductImage src={p.images[0]} alt="" size="thumb" className="size-10 min-w-10 rounded-md" />
      </Td>
      {/* max-w-0 ให้คอลัมน์ w-full หดตามที่เหลือจริง — ไม่งั้นชื่อยาวดันตารางล้นการ์ด แล้ว truncate ไม่ทำงาน · title โชว์ชื่อเต็มตอนชี้ · leading-6 กันวรรณยุกต์ไทยโดน overflow ตัดหัว */}
      <Td className="max-w-0">
        <Link href={`/admin/products/${p.id}`} title={p.name} className="block truncate leading-6 font-medium hover:text-aqua-deep">
          {p.name}
        </Link>
        <p className="truncate font-mono text-xs text-muted">{p.sku}</p>
      </Td>
      {/* หมวดหมู่แสดงเฉพาะจอ xl — จอ lg ใส่แล้วตารางล้นการ์ด (ยังกรองหมวดได้จากแถวค้นหา) · ต่ำกว่า lg ใช้การ์ดแทนตาราง */}
      <Td className="hidden whitespace-nowrap text-muted xl:table-cell">{catName.get(p.categoryId) ?? '—'}</Td>
      <Td className="pl-10 text-right font-medium whitespace-nowrap">{formatBaht(p.price, { decimals: true })}</Td>
      <Td className="pl-10 text-right whitespace-nowrap">
        <StockCell stock={p.stock} threshold={threshold} />
      </Td>
      <Td className={STATUS_TD}>
        <span className={STATUS_BOX}>
          <StatusBadges product={p} />
        </span>
      </Td>
      <Td className={ACTIONS_TD}>
        <div className={ACTIONS_BOX}>
          <RowActions id={p.id} active={p.active} />
        </div>
      </Td>
    </tr>
  ));
}

/** การ์ด (ต่ำกว่า lg) */
export function productCards(products: Product[], { catName, threshold }: Ctx) {
  return products.map((p) => (
    <li key={p.id} className="cap rounded-card border border-line bg-surface">
      <div className="flex gap-3 p-3">
      <ProductImage src={p.images[0]} alt="" size="thumb" className="size-20 shrink-0 rounded-md" />
      <div className="min-w-0 flex-1">
        <Link href={`/admin/products/${p.id}`} className="line-clamp-2 font-medium hover:text-aqua-deep">
          {p.name}
        </Link>
        <p className="text-xs text-muted">
          {p.sku} · {catName.get(p.categoryId) ?? '—'}
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-semibold">{formatBaht(p.price, { decimals: true })}</span>
          <StockCell stock={p.stock} threshold={threshold} />
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <StatusBadges product={p} />
          <RowActions id={p.id} active={p.active} />
        </div>
      </div>
    </div>
    </li>
  ));
}

function StockCell({ stock, threshold }: { stock: number; threshold: number }) {
  if (stock === 0) return <span className="font-semibold text-danger-ink">หมด</span>;
  if (stock <= threshold) return <span className="font-semibold text-warn">{stock} ใกล้หมด</span>;
  return <span>{stock}</span>;
}

/** สถานะขายอย่างเดียว — ไม่มีชิป "แนะนำ" (พี่ต่อเอาออก 2026-12-09 · ยังตั้งได้ในหน้าแก้ไขสินค้า) */
function StatusBadges({ product }: { product: { active: boolean } }) {
  return <span className="inline-flex flex-wrap gap-1">{product.active ? <Badge tone="ok">เปิดขาย</Badge> : <Badge>ปิดขาย</Badge>}</span>;
}

function RowActions({ id, active }: { id: string; active: boolean }) {
  return (
    <div className="flex gap-1">
      <Link href={`/admin/products/${id}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        แก้ไข
      </Link>
      <form action={toggleProductActive}>
        <input type="hidden" name="id" value={id} />
        {/* ปิดขาย = แดงละมุนแบบหัวใจที่กดแล้ว (ขอบ danger/50 พื้น danger-soft ตัวอักษร danger) — พี่ต่อสั่ง 2026-12-09 */}
        <Button type="submit" variant={active ? 'danger' : 'ghost'} size="sm" className={active ? 'border border-danger/50 text-danger!' : 'border border-transparent'}>
          {/* ปิด/เปิด (พี่ต่อ 2026-12-13 — เดิม ปิดขาย/เปิดขาย) ซ้อนสองคำในช่องเดียว ปุ่มกว้างคงที่ สลับแล้วไม่ขยาย */}
          <span className="grid justify-items-center">
            <span className={cn('col-start-1 row-start-1', !active && 'invisible')} aria-hidden={!active || undefined}>
              ปิด
            </span>
            <span className={cn('col-start-1 row-start-1', active && 'invisible')} aria-hidden={active || undefined}>
              เปิด
            </span>
          </span>
        </Button>
      </form>
    </div>
  );
}
