'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/auth/session';
import * as reviews from '@/lib/db/reviews';

/** ซ่อน/แสดงรีวิว — ซ่อนแล้วหน้าร้านไม่แสดงและไม่นับในคะแนนเฉลี่ย ลูกค้ายังเห็นว่าตัวเองรีวิวแล้ว */
export async function toggleReviewHidden(formData: FormData): Promise<void> {
  await requirePermission('article.manage');
  const id = String(formData.get('id') ?? '');
  await reviews.setReviewHidden(id, formData.get('hidden') === '1');
  revalidatePath('/', 'layout');
}

/** ลบรีวิว — ผู้ซื้อรีวิวใหม่ได้ (ใช้กับสแปม/ข้อมูลส่วนตัว ที่เหลือใช้ซ่อน) */
export async function removeReview(formData: FormData): Promise<void> {
  await requirePermission('article.manage');
  await reviews.deleteReview(String(formData.get('id') ?? ''));
  revalidatePath('/', 'layout');
}
