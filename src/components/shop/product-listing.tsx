import Link from 'next/link';
import { SearchX } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { countActiveByCategory } from '@/lib/db/products';
import { ProductCard, ProductGrid } from './product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonStyles } from '@/components/ui/button';
import { ListingToolbar } from './listing-toolbar';
import { ListingLayout } from './listing-layout';
import type { SortValue } from './sort-options';

export { SORT_OPTIONS, parseSort, type SortValue } from './sort-options';

/**
 * หน้ารายการสินค้า ใช้ร่วมกันระหว่าง /products และ /category/[slug]
 * ตัวกรองทั้งหมดเป็น GET query → แชร์ลิงก์ได้ กด back ได้ ไม่ต้องมี client state
 * หมวดหมู่: จอ md+ เป็น card แถบข้างซ้าย (ชื่อ + จำนวนสินค้าชิดขวา — พี่ต่อสั่ง 2026-09-15) · มือถือเป็น dropdown ใต้หัวข้อ
 */
export async function ProductListing({
  title,
  description,
  products,
  categories,
  current,
  q,
  sort,
  basePath,
  renderCard,
}: {
  title: string;
  description?: string;
  products: Product[];
  categories: Category[];
  current?: Category;
  q: string;
  sort: SortValue;
  basePath: string;
  /** ให้ phase โปรโมชันเสียบการ์ดที่มีราคาโปรได้โดยไม่แก้ไฟล์นี้ */
  renderCard?: (product: Product, index: number) => React.ReactNode;
}) {
  const query = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q, sort, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === 'sort' && v === 'newest')) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : '';
  };

  // จำนวน = สินค้าที่เปิดขายทั้งหมดในหมวด (ไม่ใช่ผลค้นหา) ให้ตัวเลขนิ่งตอนพิมพ์ค้น
  const counts = await countActiveByCategory();
  const links = [
    { href: `/products${query({})}`, label: 'ทั้งหมด', count: counts.all, active: !current },
    ...categories.map((c) => ({ href: `/products/category/${c.slug}${query({})}`, label: c.name, icon: c.icon, count: counts.byCategory[c.id] ?? 0, active: current?.id === c.id })),
  ];
  const currentHref = links.find((l) => l.active)?.href ?? links[0].href;

  return (
    <ListingLayout
      links={links}
      title={title}
      description={description}
      toolbar={
        <ListingToolbar
          basePath={basePath}
          q={q}
          sort={sort}
          categoryOptions={links}
          currentCategoryHref={currentHref}
        />
      }
    >
      {products.length === 0 ? (
        <EmptyState
          icon={<SearchX />}
          title={q ? `ไม่พบสินค้าที่ตรงกับ "${q}"` : 'ยังไม่มีสินค้าในหมวดนี้'}
          description="ลองใช้คำค้นอื่น หรือดูสินค้าทั้งหมด"
          action={
            <Link href="/products" className={buttonStyles()}>
              ดูสินค้าทั้งหมด
            </Link>
          }
        />
      ) : (
        <ProductGrid>{products.map((p, i) => (renderCard ? renderCard(p, i) : <ProductCard key={p.id} product={p} priority={i < 4} />))}</ProductGrid>
      )}
    </ListingLayout>
  );
}
