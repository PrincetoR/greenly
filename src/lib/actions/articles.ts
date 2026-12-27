'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import * as articles from '@/lib/db/articles';
import { findCategory } from '@/lib/db/categories';
import { articleSchema } from '@/lib/validation/article';
import { fieldErrors, formValues, slugify, type FormState } from '@/lib/validation/common';
import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';
import { listProductCards } from '@/lib/db/products';

function revalidateArticles() {
  // หน้าร้าน (/articles, /articles/[slug], ค้นหา) และหลังบ้านอ่านชุดเดียวกัน
  revalidatePath('/', 'layout');
}

export async function saveArticle(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('article.manage');
  const id = String(formData.get('id') ?? '');
  const parsed = articleSchema.safeParse({
    title: formData.get('title'),
    excerpt: formData.get('excerpt') ?? '',
    body: formData.get('body') ?? '',
    author: formData.get('author') ?? '',
    cover: formData.get('cover') ?? '',
    categoryId: formData.get('categoryId') ?? '',
    featured: formData.get('featured'),
    published: formData.get('published'),
    publishedAt: formData.get('publishedAt') ?? '',
  });
  const values = formValues(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  // เนื้อหาเป็น HTML จากตัวแก้ไข — กรองก่อนเก็บ (หน้าร้านกรองซ้ำอีกชั้น) · ตัวแก้ไขว่างมักเหลือ <br>
  const body = sanitizeRichText(parsed.data.body);
  if (richTextIsEmpty(body)) return { errors: { body: 'กรุณากรอกเนื้อหา' }, values };

  // ไม่มีช่อง slug แล้ว (พี่ต่อ 2026-12-13) — URL มาจากหัวข้อเหมือนหมวดหมู่ เปลี่ยนหัวข้อ = URL เปลี่ยน
  // หัวข้อซ้ำกันได้ในบทความ จึงต่อเลขท้ายแทนการแจ้ง error
  const slug = await uniqueSlug(slugify(parsed.data.title) || 'article', id);
  // หมวดที่ส่งมาต้องมีอยู่จริง (ฟอร์มเก่าค้างหน้าไว้ระหว่างหมวดถูกลบ) — ไม่มีแล้ว = ไม่ระบุ
  const categoryId = parsed.data.categoryId && (await findCategory(parsed.data.categoryId)) ? parsed.data.categoryId : null;
  const data = { ...parsed.data, categoryId, body, slug };
  if (id) await articles.updateArticle(id, data);
  else await articles.createArticle(data);
  revalidateArticles();
  redirect('/admin/articles?saved=1');
}

async function uniqueSlug(base: string, id: string): Promise<string> {
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const dup = await articles.findArticleBySlug(slug);
    if (!dup || dup.id === id) return slug;
  }
}

export async function toggleArticlePublished(formData: FormData): Promise<void> {
  await requirePermission('article.manage');
  const id = String(formData.get('id') ?? '');
  const article = await articles.findArticle(id);
  if (article) await articles.updateArticle(id, { published: !article.published });
  revalidateArticles();
}

export async function deleteArticle(formData: FormData): Promise<void> {
  await requirePermission('article.manage');
  await articles.deleteArticle(String(formData.get('id') ?? ''));
  revalidateArticles();
  redirect('/admin/articles');
}

/**
 * นับการเปิดอ่าน (บทความยอดนิยม) — เรียกจากหน้าบทความครั้งเดียวต่อแท็บ ไม่ต้อง login
 * ไม่ revalidate: ยอดอ่านไม่ต้องสดทันที หน้ารายการได้ค่าใหม่ตอนโหลดครั้งถัดไป
 */
export async function countArticleView(id: string): Promise<void> {
  if (typeof id !== 'string' || !/^[\w-]{1,64}$/.test(id)) return;
  await articles.countArticleView(id);
}

export interface ArticleProductHit {
  id: string;
  name: string;
  sku: string;
  image: string | null;
}

/**
 * ค้นสินค้าให้ปุ่ม "อ้างอิงสินค้า" ในตัวแก้ไขบทความ (พี่ต่อ 2026-12-14) — ชื่อ/รหัสสินค้า เฉพาะที่เปิดขาย 8 ตัว ใหม่สุดก่อน
 * ส่งกลับแค่ช่องที่ใช้แสดงในรายการ ไม่ส่งรายละเอียด/ราคา
 */
export async function searchArticleProducts(q: string): Promise<ArticleProductHit[]> {
  await requirePermission('article.manage');
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const items = await listProductCards({ q: query || undefined, sort: 'newest', limit: 8 });
  return items.map((p) => ({ id: p.id, name: p.name, sku: p.sku, image: p.images[0] ?? null }));
}
