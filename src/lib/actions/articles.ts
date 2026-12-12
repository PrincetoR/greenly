'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import * as articles from '@/lib/db/articles';
import { articleSchema } from '@/lib/validation/article';
import { fieldErrors, formValues, slugify, type FormState } from '@/lib/validation/common';
import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';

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
  const data = { ...parsed.data, body, slug };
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
