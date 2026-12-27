'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import * as articles from '@/lib/db/articles';
import { findCategory } from '@/lib/db/categories';
import { articleSchema } from '@/lib/validation/article';
import { fieldErrors, formValues, slugify, type FormState } from '@/lib/validation/common';
import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';
import { findProductsByIds, listProductCards } from '@/lib/db/products';
import { storeImage } from '@/lib/image-store';
import { isAdBackground } from '@/lib/ad-designs';
import type { ArticleCoverDesign } from '@/lib/types';

function revalidateArticles() {
  // หน้าร้าน (/articles, /articles/[slug], ค้นหา) และหลังบ้านอ่านชุดเดียวกัน
  revalidatePath('/', 'layout');
}

const COVER_IMAGE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+=*)$/;

/** ค่าออกแบบปก (โหมดออกแบบ) — ไม่ใช่โหมดออกแบบ = null (รูปอัปโหลดเอง) · สินค้าบนปกต้องยังมีอยู่ ≤3 */
async function coverDesignOf(formData: FormData): Promise<ArticleCoverDesign | null> {
  if (formData.get('coverMode') !== 'design') return null;
  const bg = String(formData.get('coverBackground') ?? '');
  const ids = String(formData.get('coverProducts') ?? '')
    .split(',')
    .filter((x) => /^[\w-]{1,64}$/.test(x))
    .slice(0, 3);
  const found = ids.length ? await findProductsByIds(ids) : [];
  return {
    background: isAdBackground(bg) ? bg : 'sea',
    headline: String(formData.get('coverHeadline') ?? '').trim().slice(0, 60),
    sub: String(formData.get('coverSub') ?? '').trim().slice(0, 80),
    products: ids.filter((x) => found.some((p) => p.id === x)),
  };
}

export async function saveArticle(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('article.manage');
  const id = String(formData.get('id') ?? '');
  // ปกที่วาดในเบราว์เซอร์มาเป็น data URL — ตรวจช่องอื่นผ่านก่อนแล้วค่อยอัปโหลด (กรอกผิด = ไม่มีไฟล์ค้าง)
  const rawCover = String(formData.get('cover') ?? '');
  const drawn = rawCover.startsWith('data:') ? (rawCover.length <= 4_000_000 ? COVER_IMAGE.exec(rawCover) : null) : undefined;
  if (drawn === null) return { errors: { cover: 'ภาพปกไม่ถูกต้อง' }, values: formValues(formData) };
  const parsed = articleSchema.safeParse({
    title: formData.get('title'),
    excerpt: formData.get('excerpt') ?? '',
    body: formData.get('body') ?? '',
    author: formData.get('author') ?? '',
    cover: drawn ? '' : rawCover,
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
  const slug = await articles.uniqueArticleSlug(slugify(parsed.data.title) || 'article', id);
  // หมวดที่ส่งมาต้องมีอยู่จริง (ฟอร์มเก่าค้างหน้าไว้ระหว่างหมวดถูกลบ) — ไม่มีแล้ว = ไม่ระบุ
  const categoryId = parsed.data.categoryId && (await findCategory(parsed.data.categoryId)) ? parsed.data.categoryId : null;
  const coverDesign = await coverDesignOf(formData);
  let cover = parsed.data.cover;
  if (drawn) {
    const stored = await storeImage(new Uint8Array(Buffer.from(drawn[2], 'base64')), drawn[1], 'photo');
    if (!stored.ok) return { errors: { cover: stored.error }, values };
    cover = stored.path;
  } else if (coverDesign && !cover && id) {
    // กดบันทึกระหว่างปกยังวาดไม่เสร็จ = คงปกเดิม ไม่ใช่ลบปก
    cover = (await articles.findArticle(id))?.cover ?? null;
  }
  const data = { ...parsed.data, categoryId, body, slug, cover, coverDesign };
  if (id) await articles.updateArticle(id, data);
  else await articles.createArticle(data);
  revalidateArticles();
  redirect('/admin/articles?saved=1');
}

export async function toggleArticlePublished(formData: FormData): Promise<void> {
  await requirePermission('article.manage');
  const id = String(formData.get('id') ?? '');
  const article = await articles.findArticle(id);
  // บทความลูกค้า: เปิด = อนุมัติ → ขึ้นเป็นบทความใหม่ล่าสุด ณ ตอนอนุมัติ (ไม่ใช่ตอนลูกค้าส่ง)
  if (article) await articles.updateArticle(id, { published: !article.published, ...(!article.published && article.authorKey ? { publishedAt: new Date().toISOString() } : {}) });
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
