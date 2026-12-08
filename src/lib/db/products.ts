import 'server-only';
import { and, count, eq, gte, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Product } from '@/lib/types';
import { db, type DbOrTx } from './client';
import { newId, nowIso } from './ids';
import { likePattern } from './like';
import { fromProduct, patchDates, toProduct } from './mappers';
import { products } from './schema';

export interface ProductQuery {
  /** ค้นหาจากชื่อ / sku / คำอธิบาย (ไม่สนตัวพิมพ์) */
  q?: string;
  categoryId?: string;
  activeOnly?: boolean;
  featuredOnly?: boolean;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'name';
}

export async function listProducts(query: ProductQuery = {}): Promise<Product[]> {
  const where: SQL[] = [];
  if (query.activeOnly) where.push(eq(products.active, true));
  if (query.featuredOnly) where.push(eq(products.featured, true));
  if (query.categoryId) where.push(eq(products.categoryId, query.categoryId));
  const q = query.q?.trim();
  if (q) {
    const p = likePattern(q);
    where.push(or(ilike(products.name, p), ilike(products.sku, p), ilike(products.description, p))!);
  }
  const items = (await db().select().from(products).where(and(...where))).map(toProduct);

  // เรียงใน JS ให้ได้ลำดับเดียวกับเดิม (ชื่อภาษาไทยใช้ localeCompare('th') — collation ของ DB ขึ้นกับ locale เครื่อง)
  switch (query.sort) {
    case 'price-asc':
      return items.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return items.sort((a, b) => b.price - a.price);
    case 'name':
      return items.sort((a, b) => a.name.localeCompare(b.name, 'th'));
    case 'newest':
    default:
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

/** จำนวนสินค้าที่เปิดขายต่อหมวด (ตัวเลขท้ายชื่อหมวดใน card หมวดหมู่) · `all` = รวมทุกหมวด */
export async function countActiveByCategory(): Promise<{ all: number; byCategory: Record<string, number> }> {
  const rows = await db().select({ categoryId: products.categoryId, n: count() }).from(products).where(eq(products.active, true)).groupBy(products.categoryId);
  const byCategory: Record<string, number> = {};
  let all = 0;
  for (const r of rows) {
    byCategory[r.categoryId] = r.n;
    all += r.n;
  }
  return { all, byCategory };
}

export async function findProduct(id: string): Promise<Product | undefined> {
  const [r] = await db().select().from(products).where(eq(products.id, id));
  return r && toProduct(r);
}

export async function findProductBySlug(slug: string): Promise<Product | undefined> {
  const [r] = await db().select().from(products).where(eq(products.slug, slug));
  return r && toProduct(r);
}

export async function findProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  return (await db().select().from(products).where(inArray(products.id, ids))).map(toProduct);
}

export async function createProduct(input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
  const now = nowIso();
  const product: Product = { id: newId('p'), ...input, createdAt: now, updatedAt: now };
  await db().insert(products).values(fromProduct(product));
  return product;
}

export async function updateProduct(id: string, patch: Partial<Omit<Product, 'id' | 'createdAt'>>): Promise<Product | undefined> {
  const set = patchDates({ ...patch, updatedAt: nowIso() }, ['updatedAt']);
  const [r] = await db().update(products).set(set).where(eq(products.id, id)).returning();
  return r && toProduct(r);
}

export async function deleteProduct(id: string): Promise<void> {
  await db().delete(products).where(eq(products.id, id));
}

/**
 * ตัด stock ด้วย UPDATE แบบมีเงื่อนไข (stock >= qty) — DB ตัดสินเองแบบ atomic สั่งพร้อมกันกี่คนก็ไม่ติดลบ
 * คืน id ที่ไม่พอ · ผู้เรียกต้องอยู่ใน transaction และ rollback เมื่อมีตัวไม่พอ (ดู createOrderWithStock ใน orders.ts)
 */
export async function decrementStockTx(tx: DbOrTx, items: { productId: string; qty: number }[]): Promise<string[]> {
  const shortage: string[] = [];
  for (const { productId, qty } of items) {
    const done = await tx
      .update(products)
      .set({ stock: sql`${products.stock} - ${qty}`, updatedAt: sql`now()` })
      .where(and(eq(products.id, productId), eq(products.active, true), gte(products.stock, qty)))
      .returning({ id: products.id });
    if (done.length === 0) shortage.push(productId);
  }
  return shortage;
}

/** คืน stock เมื่อยกเลิก order — สินค้าที่ถูกลบไปแล้วข้าม (UPDATE ไม่เจอแถวก็ไม่เป็นไร) */
export async function restoreStock(items: { productId: string; qty: number }[]): Promise<void> {
  const back = new Map<string, number>();
  for (const i of items) back.set(i.productId, (back.get(i.productId) ?? 0) + i.qty);
  await db().transaction(async (tx) => {
    for (const [productId, qty] of back) {
      if (qty <= 0) continue;
      await tx.update(products).set({ stock: sql`${products.stock} + ${qty}`, updatedAt: sql`now()` }).where(eq(products.id, productId));
    }
  });
}
