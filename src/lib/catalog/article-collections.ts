import type { Article, CategoryIconName } from '@/lib/types';

/**
 * กลุ่มพิเศษในแผงข้างหน้าบทความ (พี่ต่อ 2026-12-14): ทั้งหมด | แนะนำ · ยอดนิยม · มาใหม่ | หมวดหมู่ของระบบ
 * ไอคอนและคำชุดเดียวกับหน้าสินค้า/โปรโมชัน (พี่ต่อ 2026-12-27) · title = ชื่อหน้า · pure module ใช้ได้ทั้ง server และ client
 */
export const ARTICLE_COLLECTIONS = [
  { key: 'featured', label: 'แนะนำ', title: 'บทความแนะนำ', icon: 'star' },
  { key: 'popular', label: 'ยอดนิยม', title: 'บทความยอดนิยม', icon: 'crown' },
  { key: 'new', label: 'มาใหม่', title: 'บทความมาใหม่', icon: 'sparkles' },
] as const satisfies readonly { key: string; label: string; title: string; icon: CategoryIconName }[];

export type ArticleCollectionKey = (typeof ARTICLE_COLLECTIONS)[number]['key'];

export const isArticleCollection = (v: unknown): v is ArticleCollectionKey => ARTICLE_COLLECTIONS.some((c) => c.key === v);
export const articleCollectionOf = (key: ArticleCollectionKey) => ARTICLE_COLLECTIONS.find((c) => c.key === key)!;

/** ยอดนิยม/ใหม่เป็นอันดับ ไม่ใช่ทุกบทความ — ตัดที่เท่านี้ (2 แถวของกริด 3 คอลัมน์) */
export const ARTICLE_GROUP_SIZE = 6;

const newestFirst = (a: Article, b: Article) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id);

/**
 * บทความในกลุ่ม (รับเฉพาะที่ลูกค้าเห็นแล้ว) — เรียงตามความหมายของกลุ่ม
 * แนะนำ = ติ๊กแนะนำทั้งหมด ใหม่สุดก่อน · ยอดนิยม = เปิดอ่านมากสุด (ยังไม่มีคนอ่านไม่นับ) · ใหม่ = ใหม่สุด
 */
export function pickArticleGroup(key: ArticleCollectionKey, articles: readonly Article[]): Article[] {
  if (key === 'featured') return articles.filter((a) => a.featured).sort(newestFirst);
  if (key === 'popular') {
    return articles
      .filter((a) => a.views > 0)
      .sort((a, b) => b.views - a.views || newestFirst(a, b))
      .slice(0, ARTICLE_GROUP_SIZE);
  }
  return [...articles].sort(newestFirst).slice(0, ARTICLE_GROUP_SIZE);
}

