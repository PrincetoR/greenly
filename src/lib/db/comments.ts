import 'server-only';
import { and, asc, eq, or, sql } from 'drizzle-orm';
import type { ArticleComment } from '@/lib/types';
import { db } from './client';
import { newId, nowIso } from './ids';
import { fromComment, toComment } from './mappers';
import { articleComments } from './schema';

/** คอมเมนต์ของบทความ เก่าก่อน (อ่านเป็นบทสนทนา) · withHidden = พนักงานที่ดูแลบทความเห็นที่ซ่อนด้วย */
export async function listArticleComments(articleId: string, withHidden = false): Promise<ArticleComment[]> {
  const rows = await db()
    .select()
    .from(articleComments)
    .where(withHidden ? eq(articleComments.articleId, articleId) : and(eq(articleComments.articleId, articleId), eq(articleComments.hidden, false)))
    .orderBy(asc(articleComments.createdAt));
  return rows.map(toComment);
}

/** จำนวนคอมเมนต์ที่หน้าร้านเห็นต่อบทความ (โพสต์บนโปรไฟล์) — คำตอบที่ตอบคอมเมนต์ที่ถูกซ่อนไม่นับ เพราะไม่ขึ้นหน้าร้าน */
export async function countArticleComments(articleIds: string[]): Promise<Map<string, number>> {
  if (!articleIds.length) return new Map();
  const r = await db().execute<{ article_id: string; n: number }>(sql`
    SELECT c.article_id, count(*)::int AS n FROM ${articleComments} c
    LEFT JOIN ${articleComments} p ON p.id = c.parent_id
    WHERE c.article_id IN (${sql.join(articleIds.map((id) => sql`${id}`), sql`, `)}) AND c.hidden = false AND (c.parent_id IS NULL OR p.hidden = false)
    GROUP BY 1`);
  return new Map(r.rows.map((x) => [x.article_id, Number(x.n)]));
}

export async function findComment(id: string): Promise<ArticleComment | undefined> {
  const [r] = await db().select().from(articleComments).where(eq(articleComments.id, id));
  return r && toComment(r);
}

export async function createComment(input: Pick<ArticleComment, 'articleId' | 'parentId' | 'userId' | 'name' | 'staff' | 'body'>): Promise<ArticleComment> {
  const at = nowIso();
  const c: ArticleComment = { id: newId('cm'), ...input, hidden: false, createdAt: at, updatedAt: at };
  await db().insert(articleComments).values(fromComment(c));
  return c;
}

export async function setCommentHidden(id: string, hidden: boolean): Promise<void> {
  await db().update(articleComments).set({ hidden, updatedAt: new Date() }).where(eq(articleComments.id, id));
}

/** ลบคอมเมนต์ — คอมเมนต์บนสุดลบคำตอบทั้งกระทู้ไปด้วย (ไม่มี foreign key แบบเดียวกับรีวิว) */
export async function deleteComment(id: string): Promise<void> {
  await db().delete(articleComments).where(or(eq(articleComments.id, id), eq(articleComments.parentId, id)));
}
