import { SearchX } from 'lucide-react';
import { listCategories } from '@/lib/db/categories';
import { listProductCards } from '@/lib/db/products';
import { productsForPromotions } from '@/lib/promotions/scope-products';
import { listArticles } from '@/lib/db/articles';
import { loadPromotionContext } from '@/lib/promotions/service';
import { promotionStatus } from '@/lib/pricing/status';
import { describePromotion } from '@/lib/promotions/describe';
import { SearchBox } from '@/components/shop/search-box';
import { PromoCard } from '@/components/shop/promo-card';
import { ProductGrid } from '@/components/shop/product-card';
import { ArticleCard, ArticleGrid } from '@/components/shop/article-card';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { EmptyState } from '@/components/ui/empty-state';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export const metadata = { title: 'ค้นหา' };

/**
 * ค้นหาทั้งเว็บ (พี่ต่อสั่ง 2026-09-15): หน้ามีแค่ header + ช่องค้นหา · พิมพ์แล้วแสดง "โปรโมชัน" ก่อน แล้วค่อย "สินค้า" แยกหัวเรื่อง
 * โปรที่ค้นเจอ = กำลังใช้งาน/เร็ว ๆ นี้ ที่ชื่อ/ประโยคสรุป/โค้ดคูปองมีคำค้น · สินค้า = ชื่อ/SKU/คำอธิบาย (listProducts q) · บทความ = หัวข้อ/สรุป/เนื้อหา
 */
export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  // ยังไม่พิมพ์ = มีแค่ช่องค้นหา ไม่แตะฐานข้อมูล (พี่ต่อ 2026-12-08: ค่อยโหลดตอนค้นหา)
  if (!q) {
    return (
      <div data-search-page className="mx-auto max-w-6xl px-4 pt-4 pb-8">
        <SearchBox q="" />
      </div>
    );
  }
  const [ctx, categories, products, articles] = await Promise.all([
    loadPromotionContext(),
    listCategories({ activeOnly: true }),
    listProductCards({ q, sort: 'newest' }),
    listArticles({ visibleOnly: true, q }),
  ]);
  const { promotions, usage, now } = ctx;
  // ชื่อสินค้าในโปร/การ์ดโปร — เฉพาะสินค้าที่โปรอ้างถึง ไม่ใช่ทั้งร้าน
  const allProducts = await productsForPromotions(promotions);
  const names = { categories: new Map(categories.map((c) => [c.id, c.name])), products: new Map(allProducts.map((p) => [p.id, p.name])) };
  const needle = q.toLowerCase();
  const promos = promotions
    .map((p) => ({ p, status: promotionStatus(p, now, usage[p.id]) }))
    .filter(({ p, status }) => (status === 'live' || status === 'scheduled') && `${p.name} ${describePromotion(p, names)} ${p.coupon?.code ?? ''}`.toLowerCase().includes(needle));
  const none = promos.length === 0 && products.length === 0 && articles.length === 0;

  return (
    // data-search-page: globals.css ซ่อน footer เว็บ — หน้ามีแค่ header กับช่องค้นหา (+ แถบเมนูล่างมือถือ — พี่ต่อขอให้คงไว้)
    // data-search-result/q: ไอคอนโปรไฟล์บนมือถือ (search-lens.tsx) อ่านไปแสดงท่าเจอ/ไม่เจอ
    <div data-search-page data-search-result={none ? 'none' : 'found'} data-search-q={q} className="mx-auto max-w-6xl px-4 pt-4 pb-8">
      <SearchBox q={q} />

      {promos.length > 0 && (
        <section className="mt-6" aria-labelledby="search-promos">
          <h2 id="search-promos" className="mb-3 text-lg font-bold">
            โปรโมชัน <span className="text-sm font-normal text-muted">({promos.length})</span>
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {promos.map(({ p, status }) => (
              <PromoCard key={p.id} promo={p} status={status} usage={usage[p.id]} categories={categories} products={allProducts} now={now} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mt-6" aria-labelledby="search-products">
          <h2 id="search-products" className="mb-3 text-lg font-bold">
            สินค้า <span className="text-sm font-normal text-muted">({products.length})</span>
          </h2>
          <ProductGrid>
            {products.map((p, i) => (
              <PromoProductCard key={p.id} product={p} ctx={ctx} priority={i < 4} />
            ))}
          </ProductGrid>
        </section>
      )}

      {articles.length > 0 && (
        <section className="mt-6" aria-labelledby="search-articles">
          <h2 id="search-articles" className="mb-3 text-lg font-bold">
            บทความ <span className="text-sm font-normal text-muted">({articles.length})</span>
          </h2>
          <ArticleGrid>
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </ArticleGrid>
        </section>
      )}

      {none && (
        /* เว้นจากช่องค้นหาเท่าระยะของหมวดผลลัพธ์ */
        <div className="mt-6">
          <EmptyState icon={<SearchX />} title={`ไม่พบ "${q}"`} description="ลองคำอื่น หรือสะกดให้สั้นลง" />
        </div>
      )}
    </div>
  );
}
