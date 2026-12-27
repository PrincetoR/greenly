import 'server-only';
import { and, asc, count, desc, eq, getTableColumns, gte, ilike, inArray, notInArray, or, sql, type SQL } from 'drizzle-orm';
import type { Product, PromotionScope } from '@/lib/types';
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

/**
 * ช่องที่การ์ด/รายการหน้าร้านใช้ — ไม่ดึง details / how_to_use / description (~80% ของขนาดตาราง)
 * เดิมหน้าแรกดึงสินค้าครบทุกช่อง 3 รอบต่อการเปิด (พี่ต่อ 2026-12-13 ให้ไล่ performance) · 3 ช่องนี้คืนเป็น '' — ห้ามเอาไปแสดง/บันทึกกลับ
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- ตัด 3 ช่องนี้ออกจาก select
const { description: _description, details: _details, howToUse: _howToUse, ...cardColumns } = getTableColumns(products);
const toCard = (r: Omit<typeof products.$inferSelect, 'description' | 'details' | 'howToUse'>): Product => toProduct({ ...r, description: '', details: '', howToUse: '' });

export interface CardQuery {
  /** ชื่อ / รหัสสินค้า / คำอธิบาย — ค้นใน SQL จึงยังหาจากคำอธิบายได้แม้ไม่ดึงช่องนั้นกลับมา */
  q?: string;
  categoryId?: string;
  /** ค่าเริ่มต้น true — หน้าร้านเห็นเฉพาะที่เปิดขาย */
  activeOnly?: boolean;
  /** true = เฉพาะแนะนำ · false = เฉพาะที่ไม่แนะนำ · ไม่ใส่ = ทั้งหมด */
  featured?: boolean;
  ids?: string[];
  /** สินค้าที่อยู่ใน scope ของโปร (`matchesScope` ฉบับ SQL) */
  scope?: PromotionScope;
  sort?: 'newest' | 'price-asc' | 'price-desc';
  limit?: number;
  offset?: number;
}

function cardWhere(query: CardQuery): SQL | undefined {
  const where: SQL[] = [];
  if (query.activeOnly !== false) where.push(eq(products.active, true));
  if (query.featured !== undefined) where.push(eq(products.featured, query.featured));
  if (query.categoryId) where.push(eq(products.categoryId, query.categoryId));
  if (query.ids) where.push(inArray(products.id, query.ids));
  if (query.scope?.kind === 'categories') where.push(inArray(products.categoryId, query.scope.ids));
  if (query.scope?.kind === 'products') where.push(inArray(products.id, query.scope.ids));
  const q = query.q?.trim();
  if (q) {
    const p = likePattern(q);
    where.push(or(ilike(products.name, p), ilike(products.sku, p), ilike(products.description, p))!);
  }
  return and(...where);
}

/** ชุดว่างที่ inArray ใช้ไม่ได้ — ตอบว่างเลยไม่ต้องถาม DB */
const emptyQuery = (query: CardQuery) => query.ids?.length === 0 || (query.scope && query.scope.kind !== 'all' && query.scope.ids.length === 0);

/**
 * สินค้าสำหรับการ์ดหน้าร้าน เรียง + ตัดชุดใน SQL (หน้ารายการส่งทีละ 12 ไม่ต้องดึงทั้งตาราง)
 * ลำดับต้องคงที่ระหว่างชุด (โหลดต่อด้วย offset) → ปิดท้ายด้วย id เสมอ
 */
export async function listProductCards(query: CardQuery = {}): Promise<Product[]> {
  if (emptyQuery(query)) return [];
  const order =
    query.sort === 'price-asc'
      ? [asc(products.price), desc(products.createdAt), asc(products.id)]
      : query.sort === 'price-desc'
        ? [desc(products.price), desc(products.createdAt), asc(products.id)]
        : [desc(products.createdAt), asc(products.id)];
  const base = db().select(cardColumns).from(products).where(cardWhere(query)).orderBy(...order).$dynamic();
  if (query.limit !== undefined) base.limit(query.limit);
  if (query.offset) base.offset(query.offset);
  return (await base).map(toCard);
}

export async function countProductCards(query: CardQuery = {}): Promise<number> {
  if (emptyQuery(query)) return 0;
  const [row] = await db().select({ n: count() }).from(products).where(cardWhere(query));
  return row?.n ?? 0;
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

export async function countProducts(): Promise<number> {
  const [row] = await db().select({ n: count() }).from(products);
  return Number(row?.n ?? 0);
}

/**
 * รูปสินค้าจริง 1 รูปไว้วางใต้ตัวอย่างสติกเกอร์ (พี่ต่อ 2026-12-12 ให้เห็นเหมือนการ์ดจริง)
 * มี stampId = สินค้าที่ใช้สติกเกอร์นี้ก่อน · ไม่งั้นสินค้าแนะนำ แล้วใหม่สุด — อ่านแถวเดียว ไม่โหลดทั้งตาราง
 */
export async function sampleProductImage(stampId?: string): Promise<string | null> {
  const [row] = await db()
    .select({ images: products.images })
    .from(products)
    .where(and(eq(products.active, true), sql`jsonb_array_length(${products.images}) > 0`))
    .orderBy(...(stampId ? [sql`(${products.stampIds} ? ${stampId}) desc`] : []), sql`${products.featured} desc`, sql`${products.createdAt} desc`)
    .limit(1);
  return row?.images[0] ?? null;
}

/** สินค้าที่ติ๊กสติกเกอร์นี้ไว้รายตัว (สติกเกอร์แบบใช้กับทุกสินค้าไม่ถูกเก็บในสินค้า) */
export async function listProductsWithStamp(stampId: string): Promise<Product[]> {
  const rows = await db().select().from(products).where(sql`${products.stampIds} ? ${stampId}`);
  return rows.map(toProduct).sort((a, b) => a.name.localeCompare(b.name, 'th'));
}

/** ตัวกรองของการ์ด "เพิ่มสินค้า": หมวด หรือกลุ่ม (แนะนำ = featured · ขายดี/ใหม่ = รายการ id ที่ฝั่ง action คิดมาแล้ว) */
export interface StampProductFilter {
  categoryId?: string;
  featured?: boolean;
  ids?: string[];
}

/** เงื่อนไขชุดเดียวของการ์ด "เพิ่มสินค้า" — ค้นทีละหน้า กับ "เพิ่มทั้งหมด" ต้องได้ชุดเดียวกัน */
function withoutStampWhere(stampId: string, q: string, exclude: string[], filter: StampProductFilter): SQL {
  const where: SQL[] = [sql`not (${products.stampIds} ? ${stampId})`];
  if (filter.categoryId) where.push(eq(products.categoryId, filter.categoryId));
  if (filter.featured) where.push(eq(products.featured, true));
  if (filter.ids) where.push(filter.ids.length ? inArray(products.id, filter.ids) : sql`false`);
  // หน้าเพิ่มสติกเกอร์ยังไม่มี id — ตัวที่เลือกไว้ในหน้า (ยังไม่บันทึก) ส่งมาให้ตัดออก
  if (exclude.length) where.push(notInArray(products.id, exclude));
  const text = q.trim();
  if (text) {
    const p = likePattern(text);
    where.push(or(ilike(products.name, p), ilike(products.sku, p))!);
  }
  return and(...where)!;
}

/** สินค้าที่ยังไม่ได้ติ๊กสติกเกอร์นี้ (การ์ด "เพิ่มสินค้า" ในหน้าแก้ไขสติกเกอร์) — ใหม่สุดก่อน ทีละ `limit` · total = ทั้งชุดที่ตรงเงื่อนไข */
export async function searchProductsWithoutStamp(stampId: string, q: string, limit: number, exclude: string[] = [], filter: StampProductFilter = {}): Promise<{ items: Product[]; more: boolean; total: number }> {
  const where = withoutStampWhere(stampId, q, exclude, filter);
  const [rows, [{ n }]] = await Promise.all([db().select().from(products).where(where).orderBy(sql`${products.createdAt} desc`).limit(limit + 1), db().select({ n: count() }).from(products).where(where)]);
  return { items: rows.slice(0, limit).map(toProduct), more: rows.length > limit, total: n };
}

/** ทั้งชุดที่ตรงเงื่อนไข (ปุ่ม "เพิ่มทั้งหมด") — ใหม่สุดก่อน ไม่เกิน `cap` ตัว */
export async function listProductsWithoutStamp(stampId: string, q: string, exclude: string[] = [], filter: StampProductFilter = {}, cap = 5000): Promise<Product[]> {
  const rows = await db().select().from(products).where(withoutStampWhere(stampId, q, exclude, filter)).orderBy(sql`${products.createdAt} desc`).limit(cap);
  return rows.map(toProduct);
}

/** แปะสติกเกอร์ให้สินค้า (ตัวที่มีอยู่แล้วข้าม) · คืนจำนวนที่เพิ่ม */
export async function attachStamp(stampId: string, productIds: string[]): Promise<number> {
  if (productIds.length === 0) return 0;
  const rows = await db()
    .update(products)
    .set({ stampIds: sql`${products.stampIds} || jsonb_build_array(${stampId}::text)`, updatedAt: new Date() })
    .where(and(inArray(products.id, productIds), sql`not (${products.stampIds} ? ${stampId})`))
    .returning({ id: products.id });
  return rows.length;
}

/** ถอดสติกเกอร์ออกจากสินค้า — ไม่ระบุสินค้า = ทุกตัวที่ผูกไว้ · คืนจำนวนที่ถอด */
export async function detachStamp(stampId: string, productIds?: string[]): Promise<number> {
  const where = [sql`${products.stampIds} ? ${stampId}`];
  if (productIds) {
    if (productIds.length === 0) return 0;
    where.push(inArray(products.id, productIds));
  }
  const rows = await db()
    .update(products)
    .set({ stampIds: sql`${products.stampIds} - ${stampId}::text`, updatedAt: new Date() })
    .where(and(...where))
    .returning({ id: products.id });
  return rows.length;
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

/**
 * สินค้าแนะนำท้ายบทความ (lib/catalog/article-products.ts): แต่ละคำอยู่ในชื่อสินค้าที่เปิดขายกี่ตัว + จำนวนทั้งร้าน
 * คำถามเดียว (count filter ต่อคำ) — ไม่ดึงแถวสินค้า
 */
export async function nameKeywordCounts(keywords: string[]): Promise<{ counts: Record<string, number>; total: number }> {
  const cols: Record<string, SQL<number>> = {};
  keywords.forEach((k, i) => {
    cols[`k${i}`] = sql<number>`count(*) filter (where ${products.name} ilike ${likePattern(k)})`.mapWith(Number);
  });
  const [row] = await db()
    .select({ total: count(), ...cols })
    .from(products)
    .where(eq(products.active, true));
  const counts: Record<string, number> = {};
  keywords.forEach((k, i) => (counts[k] = Number((row as Record<string, number> | undefined)?.[`k${i}`] ?? 0)));
  return { counts, total: row?.total ?? 0 };
}

/** id + ชื่อ + หมวด ของสินค้าที่เปิดขายซึ่งชื่อมีคำใดคำหนึ่ง (ใหม่สุดก่อน) — แค่สองช่อง ใช้ให้คะแนนก่อนดึงการ์ดตัวที่เลือก */
export async function productsMatchingNames(keywords: string[]): Promise<{ id: string; name: string; categoryId: string }[]> {
  if (!keywords.length) return [];
  return db()
    .select({ id: products.id, name: products.name, categoryId: products.categoryId })
    .from(products)
    .where(and(eq(products.active, true), or(...keywords.map((k) => ilike(products.name, likePattern(k))))))
    .orderBy(desc(products.createdAt), asc(products.id));
}
