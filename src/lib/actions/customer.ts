'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { readGuestId } from '@/lib/guest';
import { customerKeysOf, myOrders, purchasedItems } from '@/lib/customer';
import { IMAGE_EXT, storeImage, type StoreResult } from '@/lib/image-store';
import { findOrder } from '@/lib/db/orders';
import { findProduct } from '@/lib/db/products';
import { upsertReview } from '@/lib/db/reviews';
import * as articles from '@/lib/db/articles';
import { normalizeCustomerKey } from '@/lib/pricing/usage';
import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';
import { MAX_REVIEW_IMAGES, MAX_REVIEW_TEXT, customerArticleBody, displayName, excerptFrom } from '@/lib/customer-content';
import { isUploadedImage, slugify } from '@/lib/validation/common';
import { isAdBackground } from '@/lib/ad-designs';
import type { ArticleCoverDesign, Order } from '@/lib/types';

/**
 * งานของลูกค้าที่ซื้อสำเร็จแล้ว (พี่ต่อ 2026-12-27): รีวิว · บทความ · อัปโหลดรูป
 * ไม่มีบัญชี — สิทธิ์มาจากออเดอร์บนเครื่องนี้ (guest id อยู่ใน order.guestIds) ที่สถานะ done เท่านั้น
 */


/** ออเดอร์ที่เครื่องนี้เป็นเจ้าของ + สำเร็จแล้ว + มีสินค้านี้ (ไม่ใช่ของแถม) */
async function ownedDoneOrder(orderId: string, productId: string): Promise<Order | null> {
  const guestId = await readGuestId();
  const order = guestId && orderId ? await findOrder(orderId) : undefined;
  if (!order || !order.guestIds.includes(guestId!) || order.status !== 'done') return null;
  return order.lines.some((l) => l.productId === productId && !l.isGift) ? order : null;
}

/** รูปรีวิว/รูปในบทความ — ย่อขนาดแบบรูปถ่ายเหมือนหลังบ้าน (storeImage) · ต้องมีออเดอร์สำเร็จบนเครื่องนี้ก่อน (กันใช้เป็นที่ฝากรูปฟรี) */
export async function uploadCustomerImage(formData: FormData): Promise<StoreResult> {
  if (!purchasedItems(await myOrders()).length) return { ok: false, error: 'อัปโหลดรูปได้หลังได้รับสินค้าแล้ว' };
  const file = formData.get('file');
  if (!(file instanceof File)) return { ok: false, error: 'ไม่พบไฟล์' };
  if (!IMAGE_EXT[file.type]) return { ok: false, error: 'รองรับเฉพาะ JPG, PNG, WebP, GIF' };
  return storeImage(new Uint8Array(await file.arrayBuffer()), file.type, 'photo');
}

export interface ReviewFormState {
  error?: string;
  values?: { rating?: string; body?: string };
}

export async function saveReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const orderId = String(formData.get('orderId') ?? '');
  const productId = String(formData.get('productId') ?? '');
  const rating = Number(formData.get('rating'));
  const body = String(formData.get('body') ?? '').trim();
  const values = { rating: String(formData.get('rating') ?? ''), body };
  const order = await ownedDoneOrder(orderId, productId);
  if (!order) return { error: 'รีวิวได้เฉพาะสินค้าในคำสั่งซื้อที่ได้รับแล้วจากเครื่องนี้', values };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'กรุณาให้ดาว 1–5 ดวง', values };
  if (body.length > MAX_REVIEW_TEXT) return { error: `เขียนได้ไม่เกิน ${MAX_REVIEW_TEXT} ตัวอักษร`, values };
  // รูปต้องเป็นไฟล์ที่อัปโหลดเข้าระบบแล้วเท่านั้น (ไม่รับลิงก์ภายนอก)
  const images = [...new Set(formData.getAll('images').map(String).filter(isUploadedImage))].slice(0, MAX_REVIEW_IMAGES);
  await upsertReview({ orderId, productId, customerKey: normalizeCustomerKey(order.customer.phone)!, name: displayName(order.customer.name), rating, body, images });
  const product = await findProduct(productId);
  revalidatePath('/', 'layout');
  redirect(product?.active ? `/product/${product.slug}?reviewed=1#reviews` : '/account?reviewed=1');
}

export interface ArticleDraftState {
  errors?: Record<string, string>;
  values?: Record<string, string>;
  message?: string;
}

const COVER_IMAGE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+=*)$/;

/**
 * บทความลูกค้า: หัวข้อ · ภาพปก (วาดในเบราว์เซอร์ ส่งเป็น data URL — อัปโหลดตอนกดส่งเท่านั้น) · เนื้อหา
 * สินค้าในบทความ = ตัวที่ซื้อ วางเป็นบรรทัดแรกให้ (ลอยขวาระดับหัวข้อ) ลูกค้าเพิ่ม/ลด/ย้ายไม่ได้
 * ส่งแล้ว/แก้แล้ว = รอร้านอนุมัติ (published false) — พี่ต่อ 2026-12-27 เลือก "บทความรออนุมัติ"
 */
export async function saveCustomerArticle(_prev: ArticleDraftState, formData: FormData): Promise<ArticleDraftState> {
  const id = String(formData.get('id') ?? '');
  const title = String(formData.get('title') ?? '').trim();
  const rawBody = String(formData.get('body') ?? '');
  const design: ArticleCoverDesign = {
    background: (() => {
      const b = String(formData.get('background') ?? '');
      return isAdBackground(b) ? b : 'sea';
    })(),
    headline: String(formData.get('headline') ?? '').trim().slice(0, 60),
    sub: String(formData.get('sub') ?? '').trim().slice(0, 80),
  };
  const values = { title, body: rawBody, background: design.background, headline: design.headline, sub: design.sub };

  const orders = await myOrders();
  const keys = customerKeysOf(orders);
  const existing = id ? await articles.findArticle(id) : undefined;
  let authorKey: string;
  let authorName: string;
  let productId: string;
  if (id) {
    // แก้ได้เฉพาะบทความของเบอร์ที่เครื่องนี้พิสูจน์แล้ว
    if (!existing?.authorKey || !existing.productId || !keys.includes(existing.authorKey)) return { message: 'ไม่พบบทความ หรือบทความนี้ไม่ได้เขียนจากเบอร์ของคุณ', values };
    authorKey = existing.authorKey;
    authorName = existing.author;
    productId = existing.productId;
  } else {
    productId = String(formData.get('productId') ?? '');
    const order = await ownedDoneOrder(String(formData.get('orderId') ?? ''), productId);
    if (!order) return { message: 'เขียนบทความได้เฉพาะสินค้าในคำสั่งซื้อที่ได้รับแล้วจากเครื่องนี้', values };
    authorKey = normalizeCustomerKey(order.customer.phone)!;
    authorName = displayName(order.customer.name);
    // สินค้าละ 1 บทความต่อเบอร์ — มีแล้วให้กลับไปแก้บทความเดิม
    const dup = (await articles.listCustomerArticles([authorKey])).find((a) => a.productId === productId);
    if (dup) redirect(`/account/articles/${dup.id}`);
  }

  const errors: Record<string, string> = {};
  if (!title) errors.title = 'กรุณาตั้งหัวข้อ';
  else if (title.length > 120) errors.title = 'หัวข้อยาวได้ไม่เกิน 120 ตัวอักษร';
  const body = sanitizeRichText(rawBody);
  if (richTextIsEmpty(body)) errors.body = 'กรุณาเขียนเนื้อหา';
  else if (body.length > 60_000) errors.body = 'เนื้อหายาวเกินไป';
  const product = await findProduct(productId);
  if (!product) return { message: 'ไม่พบสินค้านี้ในร้านแล้ว', values };
  if (Object.keys(errors).length) return { errors, values };

  // ภาพปกใหม่ (data URL) อัปโหลดตอนนี้ · ไม่ได้วาดใหม่ = คงรูปเดิม
  const rawCover = String(formData.get('cover') ?? '');
  let cover = existing?.cover ?? null;
  const draft = rawCover.length <= 4_000_000 ? COVER_IMAGE.exec(rawCover) : null;
  if (draft) {
    const stored = await storeImage(new Uint8Array(Buffer.from(draft[2], 'base64')), draft[1], 'photo');
    if (!stored.ok) return { message: stored.error, values };
    cover = stored.path;
  }

  const now = new Date().toISOString();
  const data = {
    title,
    slug: await articles.uniqueArticleSlug(slugify(title) || 'article', id),
    excerpt: excerptFrom(body),
    body: customerArticleBody(body, product),
    cover,
    coverDesign: design,
    author: authorName,
    categoryId: product.categoryId,
    authorKey,
    productId,
    // ส่ง/แก้ = กลับไปรออนุมัติ
    published: false,
    publishedAt: now,
  };
  if (existing) await articles.updateArticle(existing.id, data);
  else await articles.createArticle({ ...data, featured: false });
  revalidatePath('/', 'layout');
  redirect('/account?article=sent');
}
