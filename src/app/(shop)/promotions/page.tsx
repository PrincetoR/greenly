import Link from 'next/link';
import { Tag } from 'lucide-react';
import type { Category, Product, Promotion } from '@/lib/types';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { loadPromotionContext } from '@/lib/promotions/service';
import { promotionStatus } from '@/lib/pricing/status';
import { describePromotion } from '@/lib/promotions/describe';
import { decodeSlug } from '@/lib/validation/common';
import { PromoCard } from '@/components/shop/promo-card';
import { ListingLayout } from '@/components/shop/listing-layout';
import { ListingToolbar } from '@/components/shop/listing-toolbar';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonStyles } from '@/components/ui/button';

export const metadata = { title: 'โปรโมชัน' };

// โปรไม่มีราคาให้เรียง จึงใช้ตัวเลือกของตัวเอง
const SORT_OPTIONS = [
  { value: 'ending', label: 'ใกล้หมดเวลา' },
  { value: 'newest', label: 'ใหม่ล่าสุด' },
];

/**
 * หมวดที่โปรเกี่ยวข้อง: ทั้งร้าน = null (นับ/แสดงในทุกหมวด เพราะใช้ได้ทั้งหมด — พี่ต่อสั่ง) · ระบุหมวด = หมวดนั้น · ระบุสินค้า = หมวดของสินค้าเหล่านั้น
 */
function promoCategoryIds(promo: Promotion, products: Product[]): Set<string> | null {
  if (promo.scope.kind === 'all') return null;
  if (promo.scope.kind === 'categories') return new Set(promo.scope.ids);
  const ids = new Set(promo.scope.ids);
  return new Set(products.filter((p) => ids.has(p.id)).map((p) => p.categoryId));
}

/**
 * หน้าโปรโมชัน โครงเดียวกับหน้ารายการสินค้า (พี่ต่อสั่ง): card หมวดหมู่ซ้าย (ตัวเลข = จำนวนโปรที่เข้าร่วม) + แถวค้นหา/เรียงลำดับ
 * ค้นจากชื่อ ประโยคสรุป และโค้ดคูปอง (เหมือนหน้า /search)
 * เลือกหมวด (?category=slug) → โปรที่ใช้กับหมวดนั้น + โปรทั้งร้าน · มือถือเป็น dropdown ใต้หัวข้อ
 * ไม่มีหัวข้อย่อย "กำลังใช้งาน / เร็ว ๆ นี้" (พี่ต่อเอาออก) — เรียง live ก่อน scheduled ป้ายสถานะอยู่บนการ์ดแล้ว
 */
export default async function PromotionsPage({ searchParams }: PageProps<'/promotions'>) {
  const sp = await searchParams;
  const [{ promotions, usage, now }, categories, products] = await Promise.all([loadPromotionContext(), listCategories({ activeOnly: true }), listProducts()]);
  const slug = typeof sp.category === 'string' ? decodeSlug(sp.category) : '';
  const current: Category | undefined = slug ? categories.find((c) => c.slug === slug) : undefined;

  const visible = promotions
    .map((p) => ({ p, status: promotionStatus(p, now, usage[p.id]), cats: promoCategoryIds(p, products) }))
    .filter((x) => x.status === 'live' || x.status === 'scheduled');
  const inCategory = (x: (typeof visible)[number], id: string) => x.cats === null || x.cats.has(id);
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = sp.sort === 'newest' ? 'newest' : 'ending';
  const names = { categories: new Map(categories.map((c) => [c.id, c.name])), products: new Map(products.map((p) => [p.id, p.name])) };
  const needle = q.toLowerCase();
  const shown = visible.filter(
    (x) => (!current || inCategory(x, current.id)) && (!q || `${x.p.name} ${describePromotion(x.p, names)} ${x.p.coupon?.code ?? ''}`.toLowerCase().includes(needle)),
  );
  // ที่ใช้ได้ตอนนี้ขึ้นก่อนเสมอ ไม่ว่าจะเรียงแบบไหน
  const live = shown
    .filter((x) => x.status === 'live')
    .sort((a, b) => (sort === 'newest' ? b.p.startsAt.localeCompare(a.p.startsAt) : a.p.endsAt.localeCompare(b.p.endsAt)));
  const upcoming = shown.filter((x) => x.status === 'scheduled').sort((a, b) => a.p.startsAt.localeCompare(b.p.startsAt));

  // เปลี่ยนหมวดแล้วคำค้น/การเรียงยังอยู่ เหมือนหน้าสินค้า
  const href = (category?: string) => {
    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (q) query.set('q', q);
    if (sort !== 'ending') query.set('sort', sort);
    const s = query.toString();
    return s ? `/promotions?${s}` : '/promotions';
  };
  const links = [
    { href: href(), label: 'ทั้งหมด', count: visible.length, active: !current },
    ...categories.map((c) => ({ href: href(c.slug), label: c.name, icon: c.icon, count: visible.filter((x) => inCategory(x, c.id)).length, active: current?.id === c.id })),
  ];
  const currentHref = links.find((l) => l.active)?.href ?? links[0].href;
  const title = current ? current.name : 'โปรโมชันทั้งหมด';

  return (
    <ListingLayout
      links={links}
      title={title}
      toolbar={
        <ListingToolbar
          basePath="/promotions"
          q={q}
          sort={sort}
          sortOptions={SORT_OPTIONS}
          params={current ? { category: current.slug } : undefined}
          placeholder="ค้นหาโปรโมชัน"
          categoryOptions={links}
          currentCategoryHref={currentHref}
        />
      }
    >
      {shown.length === 0 ? (
        <EmptyState
          icon={<Tag />}
          title={q ? `ไม่พบโปรโมชันที่ตรงกับ "${q}"` : current ? `ยังไม่มีโปรโมชันในหมวด ${current.name}` : 'ตอนนี้ยังไม่มีโปรโมชัน'}
          description={q ? 'ลองใช้คำค้นอื่น หรือดูโปรทั้งหมด' : current ? 'ลองดูหมวดอื่น หรือโปรทั้งหมด' : 'ติดตามโปรใหม่ได้ที่นี่'}
          action={
            <Link href={q || current ? '/promotions' : '/products'} className={buttonStyles()}>
              {q || current ? 'ดูโปรโมชันทั้งหมด' : 'ดูสินค้าทั้งหมด'}
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {[...live, ...upcoming].map(({ p, status }) => (
            <PromoCard key={p.id} promo={p} status={status} usage={usage[p.id]} categories={categories} products={products} now={now} />
          ))}
        </div>
      )}
    </ListingLayout>
  );
}
