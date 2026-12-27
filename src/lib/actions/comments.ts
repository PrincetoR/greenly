'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth/session';
import { isStaffRole, roleCan } from '@/lib/auth/roles';
import { findArticle, isVisible } from '@/lib/db/articles';
import * as comments from '@/lib/db/comments';
import { COMMENT_MAX } from '@/lib/comment-rules';

/**
 * คอมเมนต์ใต้บทความ (พี่ต่อ 2026-12-27): เฉพาะคนที่ login (ลูกค้า/พนักงาน) · ขึ้นทันที · พนักงานสิทธิ์ article.manage ซ่อน/ลบได้ · เจ้าของลบของตัวเองได้
 * ตอบกลับชั้นเดียว — ตอบคำตอบ = ผูกกับคอมเมนต์บนสุดของกระทู้นั้น
 */
export interface CommentState {
  error?: string;
  /** ข้อความเดิมตอนส่งไม่ผ่าน — React รีเซ็ตฟอร์มหลัง action จึงต้องคืนให้ */
  body?: string;
  /** เปลี่ยนทุกครั้งที่ส่งสำเร็จ — ฟอร์มใช้ล้างช่องพิมพ์/ปิดช่องตอบกลับ */
  sent?: number;
}

async function revalidateArticle(articleId: string) {
  const a = await findArticle(articleId);
  if (a) revalidatePath(`/articles/${a.slug}`);
  revalidatePath('/account');
}

export async function postComment(_prev: CommentState, formData: FormData): Promise<CommentState> {
  const session = await getSession();
  if (!session) return { error: 'เข้าสู่ระบบก่อนแสดงความคิดเห็น' };
  const articleId = String(formData.get('articleId') ?? '');
  const body = String(formData.get('body') ?? '').trim();
  if (!body) return { error: 'พิมพ์ความคิดเห็นก่อนส่ง' };
  if (body.length > COMMENT_MAX) return { error: `ยาวได้ไม่เกิน ${COMMENT_MAX} ตัวอักษร`, body };
  const article = await findArticle(articleId);
  if (!article || !isVisible(article)) return { error: 'ไม่พบบทความนี้', body };

  let parentId: string | null = String(formData.get('parentId') ?? '') || null;
  if (parentId) {
    const parent = await comments.findComment(parentId);
    if (!parent || parent.articleId !== articleId) return { error: 'ไม่พบความคิดเห็นที่จะตอบ', body };
    parentId = parent.parentId ?? parent.id;
  }
  await comments.createComment({ articleId, parentId, userId: session.user.id, name: session.user.name, staff: isStaffRole(session.role), body });
  revalidatePath(`/articles/${article.slug}`);
  revalidatePath('/account');
  return { sent: Date.now() };
}

export async function toggleCommentHidden(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || !roleCan(session.role, 'article.manage')) return;
  const id = String(formData.get('id') ?? '');
  const c = await comments.findComment(id);
  if (!c) return;
  await comments.setCommentHidden(id, !c.hidden);
  await revalidateArticle(c.articleId);
}

export async function removeComment(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const c = await comments.findComment(String(formData.get('id') ?? ''));
  if (!c || (c.userId !== session.user.id && !roleCan(session.role, 'article.manage'))) return;
  await comments.deleteComment(c.id);
  await revalidateArticle(c.articleId);
}
