import { Newspaper } from 'lucide-react';
import Link from 'next/link';
import { listArticles } from '@/lib/db/articles';
import { decodeSlug } from '@/lib/validation/common';
import { ArticleCard, ArticleGrid } from '@/components/shop/article-card';
import { ListingLayout } from '@/components/shop/listing-layout';
import { ListingToolbar } from '@/components/shop/listing-toolbar';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonStyles } from '@/components/ui/button';
import { articleCollectionOf, isArticleCollection } from '@/lib/catalog/article-collections';
import { loadArticleAside } from '@/lib/catalog/article-aside';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export const metadata = { title: 'บทความ' };

/**
 * หน้าบทความ โครงเดียวกับหน้าสินค้า/โปรโมชัน (พี่ต่อ 2026-12-14): แผงซ้าย = ทั้งหมด | บทความแนะนำ · ยอดนิยม · ใหม่ | หมวดหมู่ของระบบ
 * ตัวเลข = จำนวนบทความในหมวด/กลุ่ม (ไม่นับคำค้น) · ?category=slug · ?collection=featured|popular|new · ค้นหา ?q= · ไม่มีเรียงลำดับ
 * บทความตั้งเวลาไว้ล่วงหน้า/ฉบับร่างยังไม่ขึ้น
 */
export default async function ArticlesPage({ searchParams }: PageProps<'/articles'>) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const [{ all, groups, links, current, collection }, matched] = await Promise.all([
    loadArticleAside({
      categorySlug: typeof sp.category === 'string' ? decodeSlug(sp.category) : undefined,
      collection: isArticleCollection(sp.collection) ? sp.collection : undefined,
      q,
    }),
    // ค้นในเนื้อหาด้วย (ILIKE ใน DB) — บทความมีไม่มาก ดึงชุดค้นแยกแล้วตัดกับหมวดที่เลือก
    q ? listArticles({ visibleOnly: true, q }) : null,
  ]);

  // ไม่มี dropdown เรียงลำดับ (พี่ต่อ 2026-12-14) — ใหม่สุดก่อน ยกเว้นกลุ่มยอดนิยมเรียงตามยอดอ่าน
  const base = current ? all.filter((a) => a.categoryId === current.id) : collection ? groups[collection] : all;
  const hits = matched ? new Set(matched.map((a) => a.id)) : null;
  const filtered = hits ? base.filter((a) => hits.has(a.id)) : base;
  const shown = collection === 'popular' ? filtered : [...filtered].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const currentHref = links.find((l) => l.active)?.href ?? links[0].href;
  const title = current ? current.name : collection ? articleCollectionOf(collection).label : 'บทความทั้งหมด';
  const filteredAway = Boolean(q || current || collection);

  return (
    <ListingLayout
      links={links}
      title={title}
      count={shown.length}
      kind="article"
      asideLabel="หมวดหมู่บทความ"
      toolbar={
        <ListingToolbar
          basePath="/articles"
          q={q}
          sort="newest"
          sortOptions={null}
          params={current ? { category: current.slug } : collection ? { collection } : undefined}
          placeholder="ค้นหาบทความ"
          categoryOptions={links}
          currentCategoryHref={currentHref}
        />
      }
    >
      {shown.length === 0 ? (
        <EmptyState
          icon={<Newspaper />}
          title={q ? `ไม่พบบทความที่ตรงกับ "${q}"` : current ? `ยังไม่มีบทความในหมวด ${current.name}` : collection ? `ยังไม่มี${articleCollectionOf(collection).label}` : 'ยังไม่มีบทความ'}
          description={filteredAway ? 'ลองดูหมวดอื่น หรือบทความทั้งหมด' : 'ติดตามสาระน่ารู้และวิธีเลือกสินค้าได้เร็ว ๆ นี้'}
          action={
            <Link href={filteredAway ? '/articles' : '/products'} className={buttonStyles()}>
              {filteredAway ? 'ดูบทความทั้งหมด' : 'ดูสินค้าทั้งหมด'}
            </Link>
          }
        />
      ) : (
        <ArticleGrid aside>
          {shown.map((a, i) => (
            <ArticleCard key={a.id} article={a} priority={i < 3} />
          ))}
        </ArticleGrid>
      )}
    </ListingLayout>
  );
}
