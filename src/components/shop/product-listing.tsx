import Link from 'next/link';
import { SearchX } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { countActiveByCategory } from '@/lib/db/products';
import { ProductCard, ProductGrid } from './product-card';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonStyles } from '@/components/ui/button';
import { ListingToolbar } from './listing-toolbar';
import { ListingLayout } from './listing-layout';
import { LoadMore } from './load-more';
import { BATCH } from '@/lib/catalog/batch';
import { COLLECTIONS, type CollectionKey } from '@/lib/catalog/collections';
import { collectionCounts } from '@/lib/catalog/collection-products';
import type { SortValue } from './sort-options';
import { listingKey } from '@/lib/catalog/listing-key';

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
  total = products.length,
  categories,
  current,
  collection,
  rankOrder,
  q,
  sort,
  basePath,
  promoId,
  version,
  renderCard,
}: {
  title: string;
  description?: string;
  /** ชุดแรก (หรือทั้งหมด) — ส่วนที่เหลือ LoadMore ขอทีละ BATCH */
  products: Product[];
  /** จำนวนทั้งหมดที่ตรงเงื่อนไข (ไม่ใส่ = products.length) */
  total?: number;
  categories: Category[];
  current?: Category;
  /** หน้า /products/<กลุ่ม> (สินค้าแนะนำ/ขายดี/ใหม่) */
  collection?: CollectionKey;
  /** รายการเรียงตามอันดับ (ขายดีที่ยังไม่ได้เลือกการเรียง) — ชุดที่โหลดต่อต้องเรียงแบบเดียวกัน */
  rankOrder?: boolean;
  q: string;
  sort: SortValue;
  basePath: string;
  promoId?: string;
  /** เวลาที่สร้างหน้า ให้ LoadMore รู้ว่าข้อมูลถูกดึงใหม่หรือเป็นหน้าที่จำไว้ */
  version: number;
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
  const [counts, groups] = await Promise.all([countActiveByCategory(), collectionCounts()]);
  const links = [
    { href: `/products${query({})}`, label: 'ทั้งหมด', count: counts.all, active: !current && !collection, pinned: true, heading: { title: q ? `ผลการค้นหา "${q}"` : 'สินค้าทั้งหมด', count: q ? null : counts.all } },
    // กลุ่มพิเศษต่อจาก "ทั้งหมด" เป็นต้นรายการที่เลื่อนในแผง (พี่ต่อ 2026-12-10: นิ่งแค่ "ทั้งหมด")
    ...COLLECTIONS.map((c) => ({ href: `/products/${c.key}${query({})}`, label: c.label, icon: c.icon, count: groups[c.key], active: collection === c.key, group: true, heading: { title: c.label, count: q ? null : groups[c.key] } })),
    ...categories.map((c) => {
      const count = counts.byCategory[c.id] ?? 0;
      return { href: `/products/category/${c.slug}${query({})}`, label: c.name, icon: c.icon, count, active: current?.id === c.id, heading: { title: c.name, count: q ? null : count } };
    }),
  ];
  const currentHref = links.find((l) => l.active)?.href ?? links[0].href;
  const more = { categorySlug: current?.slug, collection, q, sort: rankOrder ? 'rank' : sort, promoId };

  return (
    <ListingLayout
      links={links}
      title={title}
      count={total}
      description={description}
      sort={sort}
      here={promoId ? listingKey(`/products?promo=${encodeURIComponent(promoId)}`) ?? undefined : undefined}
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
        <ProductGrid aside>
          {products.slice(0, BATCH).map((p, i) => (renderCard ? renderCard(p, i) : <ProductCard key={p.id} product={p} priority={i < 4} />))}
          {total > BATCH && <LoadMore key={JSON.stringify(more)} query={more} total={total} version={version} />}
        </ProductGrid>
      )}
    </ListingLayout>
  );
}
