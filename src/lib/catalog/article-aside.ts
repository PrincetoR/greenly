import 'server-only';
import type { Article, Category } from '@/lib/types';
import { listArticles } from '@/lib/db/articles';
import { listCategories } from '@/lib/db/categories';
import type { CategoryLink } from '@/components/shop/category-aside';
import { ARTICLE_COLLECTIONS, pickArticleGroup, type ArticleCollectionKey } from './article-collections';

/**
 * แผงข้างของบทความ — ใช้ทั้งหน้ารายการ (/articles) และหน้าอ่าน (/articles/[slug]) ให้แผงเหมือนกันทุกพิกเซล
 * (พี่ต่อ 2026-12-14: เปิดบทความแล้วแผงข้างยังอยู่) · ตัวเลข = บทความที่ขึ้นแล้ว ไม่นับคำค้น
 * active: หมวด (slug จาก URL หรือ id ของบทความที่เปิด) หรือกลุ่ม · ไม่ระบุ/หมวดปิดไปแล้ว = "ทั้งหมด"
 */
export async function loadArticleAside(opts: { categorySlug?: string; categoryId?: string | null; collection?: ArticleCollectionKey; q?: string } = {}) {
  const { q = '' } = opts;
  const [all, categories] = await Promise.all([listArticles({ visibleOnly: true }), listCategories({ activeOnly: true })]);
  const groups = Object.fromEntries(ARTICLE_COLLECTIONS.map((c) => [c.key, pickArticleGroup(c.key, all)])) as Record<ArticleCollectionKey, Article[]>;
  const current: Category | undefined = categories.find((c) => (opts.categorySlug ? c.slug === opts.categorySlug : opts.categoryId ? c.id === opts.categoryId : false));
  const collection = current ? undefined : opts.collection;

  // เปลี่ยนหมวดแล้วคำค้นยังอยู่ เหมือนหน้าสินค้า/โปรโมชัน
  const href = (category?: string, group?: ArticleCollectionKey) => {
    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (group) query.set('collection', group);
    if (q) query.set('q', q);
    const s = query.toString();
    return s ? `/articles?${s}` : '/articles';
  };
  const heading = (title: string, count: number) => ({ title, count: q ? null : count });
  const links: CategoryLink[] = [
    { href: href(), label: 'ทั้งหมด', count: all.length, active: !current && !collection, pinned: true, heading: heading('บทความทั้งหมด', all.length) },
    ...ARTICLE_COLLECTIONS.map((c) => {
      const count = groups[c.key].length;
      return { href: href(undefined, c.key), label: c.label, icon: c.icon, count, active: collection === c.key, group: true, heading: heading(c.label, count) };
    }),
    ...categories.map((c) => {
      const count = all.filter((a) => a.categoryId === c.id).length;
      return { href: href(c.slug), label: c.name, icon: c.icon, count, active: current?.id === c.id, heading: heading(c.name, count) };
    }),
  ];
  return { all, groups, links, current, collection };
}
