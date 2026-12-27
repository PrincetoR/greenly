import 'server-only';
import { and, desc, eq, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Article } from '@/lib/types';
import { db } from './client';
import { newId, nowIso } from './ids';
import { likePattern } from './like';
import { fromArticle, patchDates, toArticle } from './mappers';
import { articleComments, articles } from './schema';

/** บทความที่ลูกค้าเห็น = เผยแพร่แล้ว และถึงเวลาโพสต์ (ตั้งเวลาล่วงหน้าได้เหมือนโปรโมชัน) */
export function isVisible(a: Article, now: Date = new Date()): boolean {
  return a.published && new Date(a.publishedAt).getTime() <= now.getTime();
}

export async function listArticles(opts: { visibleOnly?: boolean; q?: string; now?: Date } = {}): Promise<Article[]> {
  const where: SQL[] = [];
  if (opts.visibleOnly) where.push(eq(articles.published, true), lte(articles.publishedAt, opts.now ?? new Date()));
  const needle = opts.q?.trim();
  if (needle) {
    const p = likePattern(needle);
    where.push(or(ilike(articles.title, p), ilike(articles.excerpt, p), ilike(articles.body, p))!);
  }
  // ใหม่สุดขึ้นก่อน — ฉบับร่างที่ยังไม่ตั้งเวลาก็เรียงตาม publishedAt เหมือนกัน
  const rows = await db().select().from(articles).where(and(...where)).orderBy(desc(articles.publishedAt));
  return rows.map(toArticle);
}

export async function findArticle(id: string): Promise<Article | undefined> {
  const [r] = await db().select().from(articles).where(eq(articles.id, id));
  return r && toArticle(r);
}

export async function findArticleBySlug(slug: string): Promise<Article | undefined> {
  const [r] = await db().select().from(articles).where(eq(articles.slug, slug));
  return r && toArticle(r);
}

export async function createArticle(input: Omit<Article, 'id' | 'createdAt' | 'updatedAt' | 'views'>): Promise<Article> {
  const at = nowIso();
  const article: Article = { id: newId('a'), ...input, views: 0, createdAt: at, updatedAt: at };
  await db().insert(articles).values(fromArticle(article));
  return article;
}

export async function updateArticle(id: string, patch: Partial<Omit<Article, 'id' | 'createdAt'>>): Promise<Article | undefined> {
  const set = patchDates({ ...patch, updatedAt: nowIso() }, ['publishedAt', 'updatedAt']);
  const [r] = await db().update(articles).set(set).where(eq(articles.id, id)).returning();
  return r && toArticle(r);
}

export async function deleteArticle(id: string): Promise<void> {
  // คอมเมนต์ไม่มี foreign key (แบบเดียวกับรีวิว) — ลบตามบทความเอง
  await db().delete(articleComments).where(eq(articleComments.articleId, id));
  await db().delete(articles).where(eq(articles.id, id));
}

/** เปิดอ่าน +1 (ยอดนิยม) — นับเฉพาะบทความที่ลูกค้าเห็นได้ ไม่แตะ updatedAt (ไม่ใช่การแก้บทความ) */
export async function countArticleView(id: string, now: Date = new Date()): Promise<void> {
  await db()
    .update(articles)
    .set({ views: sql`${articles.views} + 1` })
    .where(and(eq(articles.id, id), eq(articles.published, true), lte(articles.publishedAt, now)));
}

/** บทความของลูกค้า (เลขลูกค้าใดก็ได้ในชุด) ใหม่สุดก่อน — หน้าโปรไฟล์ */
export async function listCustomerArticles(keys: string[]): Promise<Article[]> {
  if (!keys.length) return [];
  const rows = await db().select().from(articles).where(inArray(articles.authorKey, keys)).orderBy(desc(articles.updatedAt));
  return rows.map(toArticle);
}

/** บทความลูกค้าหลายบทความ (ตรวจตะกร้าที่ใส่ของจากบทความตอนสั่งซื้อ) */
export async function findArticlesByIds(ids: string[]): Promise<Article[]> {
  if (!ids.length) return [];
  return (await db().select().from(articles).where(inArray(articles.id, ids))).map(toArticle);
}

/** URL จากหัวข้อ — ซ้ำต่อเลขท้าย (-2 -3) · id = บทความที่กำลังแก้ (slug เดิมของตัวเองไม่นับว่าซ้ำ) */
export async function uniqueArticleSlug(base: string, id: string): Promise<string> {
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const dup = await findArticleBySlug(slug);
    if (!dup || dup.id === id) return slug;
  }
}
