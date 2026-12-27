import 'server-only';
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Review } from '@/lib/types';
import { db } from './client';
import { newId, nowIso } from './ids';
import { likePattern } from './like';
import { fromReview, toReview } from './mappers';
import { products, reviews } from './schema';

/** รีวิวที่หน้าร้านเห็น (ไม่ซ่อน) ของสินค้าหนึ่งตัว ใหม่สุดก่อน */
export async function listProductReviews(productId: string, limit = 50): Promise<Review[]> {
  const rows = await db()
    .select()
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.hidden, false)))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
  return rows.map(toReview);
}

export interface ReviewStats {
  count: number;
  average: number;
  /** จำนวนรีวิวต่อดาว [1..5] */
  byStar: [number, number, number, number, number];
}

export async function productReviewStats(productId: string): Promise<ReviewStats> {
  const r = await db().execute<{ rating: number; n: number }>(sql`
    SELECT ${reviews.rating} AS rating, count(*)::int AS n FROM ${reviews}
    WHERE ${reviews.productId} = ${productId} AND ${reviews.hidden} = false GROUP BY 1`);
  const byStar: ReviewStats['byStar'] = [0, 0, 0, 0, 0];
  let sum = 0;
  let count = 0;
  for (const row of r.rows) {
    const star = Number(row.rating);
    const n = Number(row.n);
    if (star >= 1 && star <= 5) byStar[star - 1] = n;
    sum += star * n;
    count += n;
  }
  return { count, average: count ? sum / count : 0, byStar };
}

export async function findReview(orderId: string, productId: string): Promise<Review | undefined> {
  const [r] = await db().select().from(reviews).where(and(eq(reviews.orderId, orderId), eq(reviews.productId, productId)));
  return r && toReview(r);
}

/** รีวิวของออเดอร์หลายใบ (หน้าโปรไฟล์ — รู้ว่าสินค้าไหนรีวิวแล้ว) */
export async function reviewsForOrders(orderIds: string[]): Promise<Review[]> {
  if (!orderIds.length) return [];
  return (await db().select().from(reviews).where(inArray(reviews.orderId, orderIds))).map(toReview);
}

/** 1 รีวิวต่อสินค้าต่อออเดอร์ — ส่งซ้ำ = แก้รีวิวเดิม (คงเวลาสร้างและสถานะซ่อนที่ร้านตั้งไว้) */
export async function upsertReview(input: Pick<Review, 'productId' | 'orderId' | 'customerKey' | 'name' | 'rating' | 'body' | 'images'>): Promise<Review> {
  const at = nowIso();
  const fresh: Review = { id: newId('r'), ...input, hidden: false, createdAt: at, updatedAt: at };
  const [r] = await db()
    .insert(reviews)
    .values(fromReview(fresh))
    .onConflictDoUpdate({
      target: [reviews.orderId, reviews.productId],
      set: { rating: input.rating, body: input.body, images: input.images, name: input.name, updatedAt: new Date(at) },
    })
    .returning();
  return toReview(r);
}

export async function setReviewHidden(id: string, hidden: boolean): Promise<void> {
  await db().update(reviews).set({ hidden, updatedAt: sql`now()` }).where(eq(reviews.id, id));
}

export async function deleteReview(id: string): Promise<void> {
  await db().delete(reviews).where(eq(reviews.id, id));
}

export interface AdminReviewRow extends Review {
  productName: string;
  productSlug: string;
  productImage: string | null;
}

/** หลังบ้าน: ค้นจากชื่อสินค้า/ชื่อผู้รีวิว/เนื้อหา · ทีละชุด ใหม่สุดก่อน */
function adminWhere(opts: { q?: string; hidden?: boolean }): SQL | undefined {
  const where: SQL[] = [];
  const q = opts.q?.trim();
  if (q) {
    const p = likePattern(q);
    where.push(or(ilike(products.name, p), ilike(reviews.name, p), ilike(reviews.body, p))!);
  }
  if (opts.hidden !== undefined) where.push(eq(reviews.hidden, opts.hidden));
  return and(...where);
}

/** จำนวนตามตัวกรองเดียวกับ findAdminReviews (InfiniteList ต้องรู้ว่ามีกี่แถว) */
export async function countAdminReviews(opts: { q?: string; hidden?: boolean } = {}): Promise<number> {
  const [row] = await db().select({ n: sql<number>`count(*)::int` }).from(reviews).leftJoin(products, eq(products.id, reviews.productId)).where(adminWhere(opts));
  return Number(row?.n ?? 0);
}

export async function findAdminReviews(opts: { q?: string; hidden?: boolean; offset?: number; limit?: number } = {}): Promise<AdminReviewRow[]> {
  const rows = await db()
    .select({ r: reviews, name: products.name, slug: products.slug, images: products.images })
    .from(reviews)
    .leftJoin(products, eq(products.id, reviews.productId))
    .where(adminWhere(opts))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(opts.limit ?? 20)
    .offset(opts.offset ?? 0);
  return rows.map((x) => ({ ...toReview(x.r), productName: x.name ?? '(สินค้าถูกลบ)', productSlug: x.slug ?? '', productImage: x.images?.[0] ?? null }));
}
