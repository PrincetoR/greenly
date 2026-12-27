import { notFound } from 'next/navigation';
import Link from 'next/link';
import { findArticleBySlug, isVisible } from '@/lib/db/articles';
import { loadArticleAside } from '@/lib/catalog/article-aside';
import { CategoryAside } from '@/components/shop/category-aside';
import { decodeSlug } from '@/lib/validation/common';
import { formatDate } from '@/lib/datetime';
import { ArticleBody } from '@/components/shop/article-body';
import { ArticleComments } from '@/components/shop/article-comments';
import { ArticleCover } from '@/components/shop/article-card';
import { loadArticleProducts } from '@/lib/catalog/article-recommend';
import { loadPromotionContext } from '@/lib/promotions/service';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { HScroller } from '@/components/shop/h-scroller';
import { pageCounts } from '@/lib/grid-cell';
import { cn } from '@/lib/cn';
import { BackButton } from '@/components/shop/back-button';
import { ArticleViewPing } from '@/components/shop/article-view-ping';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export async function generateMetadata({ params }: PageProps<'/articles/[slug]'>) {
  const { slug } = await params;
  const article = await findArticleBySlug(decodeSlug(slug));
  return article ? { title: article.title, description: article.excerpt } : { title: 'ไม่พบบทความ' };
}

/**
 * หน้าอ่านบทความ — แผงหมวดซ้ายยังอยู่เหมือนหน้ารายการ (พี่ต่อ 2026-12-14 "เปิดบทความแล้วแถบข้างยังอยู่") ไฮไลต์หมวดของบทความ
 * เนื้อหาเต็มคอลัมน์ขวา · จอที่มีแผง (lg+) ไม่มีปุ่มกลับ · ต่ำกว่า lg ไม่มีแผงจึงมีปุ่มกลับ
 * ท้ายหน้า = สินค้าแนะนำ (พี่ต่อ 2026-12-14 แทนบทความอื่น → สินค้าในหมวดเดียวกัน → สินค้าแนะนำ): สินค้าที่ชื่อมีคำจากชื่อบทความก่อน (บทความมัทฉะ → สินค้ามัทฉะ)
 * แล้วเติมด้วยสินค้าในหมวดของบทความ (`loadArticleProducts`) · การ์ดสินค้าแบบหน้าสินค้า: มือถือเลื่อนข้างทีละ 2 ใบ · md–lg แถวเดียว 3 ใบ · xl 4 ใบ
 */
export default async function ArticlePage({ params }: PageProps<'/articles/[slug]'>) {
  const { slug } = await params;
  const article = await findArticleBySlug(decodeSlug(slug));
  // ฉบับร่าง/ตั้งเวลาไว้ = ยังไม่มีในสายตาลูกค้า
  if (!article || !isVisible(article)) notFound();

  const [{ links, current }, { products, keyword }, ctx] = await Promise.all([
    loadArticleAside({ categoryId: article.categoryId }),
    // 6 ตัว เท่าหน้าสินค้า — มือถือเลื่อนครบ 6 · จอใหญ่ใช้ 3–4 ใบแรก
    loadArticleProducts(article),
    loadPromotionContext(),
  ]);
  // ดูทั้งหมด: ค้นด้วยคำที่จับได้ · ไม่มีคำ = หน้าหมวดของบทความ · ไม่มีหมวด = กลุ่มสินค้าแนะนำ
  const moreHref = keyword ? `/products?q=${encodeURIComponent(keyword)}` : current ? `/products/category/${current.slug}` : '/products/featured';

  return (
    // โครงเดียวกับ ListingLayout (คอลัมน์แผง + เนื้อหา) แผงจึงอยู่ตำแหน่งเดิมตอนกดจากหน้ารายการ
    <div className="mx-auto max-w-6xl px-4 pb-8 lg:grid lg:grid-cols-[var(--aside-w)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-4">
      <CategoryAside links={links} label="หมวดหมู่บทความ" />
      <div className="min-w-0 pt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <BackButton fallback="/articles" className="lg:hidden" />
        <ArticleViewPing id={article.id} />

        {/* การ์ดขาวใบใหญ่แบบการ์ดสินค้า (พี่ต่อ 2026-12-14): รูปปกชิดขอบบนการ์ด แล้วพื้นขาวเป็นเนื้อหาต่อลงมา
            รูปปกขึ้นก่อนหัวข้อ · ขอบบนการ์ดเสมอขอบบนแผงหมวด · card-cap = มุมโค้งตอนการ์ดเลื่อนจมใต้ header (การ์ด overflow-hidden จึงใช้แบบกล่องนอก) */}
        <div className="card-cap-wrap mt-3 lg:mt-0">
          <i aria-hidden className="card-cap" />
          <article className="overflow-hidden rounded-card border border-line bg-surface">
            {article.cover && <ArticleCover src={article.cover} alt={article.title} priority />}
            <div className="p-5 sm:p-8">
              <ArticleBody
                body={article.body}
                ctx={ctx}
                refId={article.authorKey ? article.id : undefined}
                heading={<h1 className="article-title text-2xl leading-10 font-bold sm:text-3xl sm:leading-12">{article.title}</h1>}
              />
              {/* วันที่ · ผู้เขียน ไว้ท้ายสุดของบทความ (พี่ต่อ 2026-12-14) */}
              <p className="mt-8 border-t border-line pt-4 text-sm text-muted">
                {formatDate(article.publishedAt)}
                {article.author && ` · โดย ${article.author}`}
                {article.authorKey && ' · ลูกค้าที่ซื้อสินค้านี้'}
              </p>
              <ArticleComments articleId={article.id} />
            </div>
          </article>
        </div>

        {products.length > 0 && (
          <section className="mt-10" aria-labelledby="related-products">
            {/* หัวแบบ Section (หน้าสินค้า) — Section มี container ของตัวเอง ใช้ในคอลัมน์ไม่ได้ */}
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 id="related-products" className="text-xl font-bold sm:text-2xl">
                สินค้าแนะนำ
              </h2>
              <Link href={moreHref} className="shrink-0 text-sm font-semibold text-aqua-deep hover:underline">
                ดูทั้งหมด
              </Link>
            </div>
            {/* มือถือ: เห็นทีละ 2 ใบ ปัดทีละคู่ — ลอกจากหน้าสินค้า (ขอบ 16 ทุกความกว้างที่ต่ำกว่า md) */}
            <HScroller ariaLabel="สินค้าแนะนำ" className="md:hidden" pages={pageCounts(products.length, { m: 2, s: 2, l: 2 }, 1)} gridClassName="grid grid-flow-col auto-cols-[calc((100%-0.75rem)/2)] gap-3 py-1 sm:-mx-4! sm:scroll-pl-4! sm:px-4!">
              {products.map((p, i) => (
                <div key={p.id} className={cn('min-w-0', i % 2 === 0 && 'snap-start')}>
                  <PromoProductCard product={p} ctx={ctx} />
                </div>
              ))}
            </HScroller>
            {/* md+: แถวเดียว — คอลัมน์เท่ากริดหน้ารายการที่มีแผง (3 ใบ · xl 4 ใบ) ใบที่ 4 ซ่อนจนถึง xl */}
            <div className="grid grid-cols-3 gap-3 max-md:hidden xl:grid-cols-4">
              {products.slice(0, 4).map((p, i) => (
                <div key={p.id} className={cn('min-w-0', i === 3 && 'max-xl:hidden')}>
                  <PromoProductCard product={p} ctx={ctx} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
