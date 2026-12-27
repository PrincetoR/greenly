import 'server-only';
import { arrayContains, desc, eq, sql } from 'drizzle-orm';
import type { Order, OrderEvent, OrderStatus } from '@/lib/types';
import type { PromotionUsageStats } from '@/lib/pricing/types';
import { normalizeCustomerKey } from '@/lib/pricing/usage';
import { db, type DbOrTx } from './client';
import { newId, nowIso } from './ids';
import { fromOrder, toOrder } from './mappers';
import { decrementStockTx } from './products';
import { creditSummaryTx, lockCustomerTx } from './credits';
import { orderCounters, orders, products } from './schema';

/** แก้ order หนึ่งใบแบบ atomic — ล็อกแถว (FOR UPDATE) ระหว่างคิด ทุกการเปลี่ยนสถานะ/ชำระ/จัดส่งใช้ตัวนี้ */
export async function updateOrder(id: string, fn: (order: Order) => Order): Promise<Order | undefined> {
  return db().transaction(async (tx) => {
    const [row] = await tx.select().from(orders).where(eq(orders.id, id)).for('update');
    if (!row) return undefined;
    const next: Order = { ...fn(toOrder(row)), id, updatedAt: nowIso() };
    const [saved] = await tx.update(orders).set(fromOrder(next)).where(eq(orders.id, id)).returning();
    return toOrder(saved);
  });
}

/** เพิ่มเหตุการณ์ในไทม์ไลน์ของออเดอร์ (ใช้ร่วมกับ updateOrder) */
export function withEvent(order: Order, type: OrderEvent['type'], by: string, note: string): Order {
  return { ...order, history: [...order.history, { at: nowIso(), type, by, note }] };
}

export async function listOrders(opts: { status?: OrderStatus } = {}): Promise<Order[]> {
  const q = db().select().from(orders);
  const rows = opts.status ? await q.where(eq(orders.status, opts.status)).orderBy(desc(orders.createdAt)) : await q.orderBy(desc(orders.createdAt));
  return rows.map(toOrder);
}

/**
 * ยอดใช้โปร — ผลเท่ากับ `usageFromOrders` (pure, มี test) แต่ให้ DB รวมแทนการดึงออเดอร์ทุกใบมาคิดทุกหน้า
 * (เดิมทุกหน้าร้านดึงออเดอร์ทั้งตารางมานับ — พี่ต่อ 2026-12-13 ให้ไล่ performance) · แก้นิยามที่หนึ่งต้องแก้อีกที่ด้วย
 * GROUPING SETS: แถวระดับโปร (นับออเดอร์ไม่ซ้ำ) + แถวโปร×สินค้า (รวมชิ้น)
 */
export async function promotionUsageStats(promotionIds: string[], customerKey?: string | null): Promise<Record<string, PromotionUsageStats>> {
  const stats: Record<string, PromotionUsageStats> = {};
  for (const id of promotionIds) stats[id] = { totalUses: 0, perProduct: {}, byCustomer: 0 };
  if (promotionIds.length === 0) return stats;
  const key = normalizeCustomerKey(customerKey);
  const mine = key ? sql`count(DISTINCT o.id) FILTER (WHERE regexp_replace(coalesce(o.customer->>'phone', ''), ${'\\D'}, '', 'g') = ${key})` : sql`0`;
  const r = await db().execute<{ pid: string; prod: string | null; whole: number; uses: number; qty: number; mine: number }>(sql`
    SELECT u->>'promotionId' AS pid, u->>'productId' AS prod, GROUPING(u->>'productId')::int AS whole,
      count(DISTINCT o.id)::int AS uses, coalesce(sum((u->>'qty')::int), 0)::int AS qty, (${mine})::int AS mine
    FROM ${orders} o, jsonb_array_elements(o.promotion_usages) AS u
    WHERE o.status <> 'cancelled' AND u->>'promotionId' IN (${sql.join(promotionIds.map((id) => sql`${id}`), sql`, `)})
    GROUP BY GROUPING SETS ((u->>'promotionId'), (u->>'promotionId', u->>'productId'))`);
  for (const row of r.rows) {
    const s = stats[row.pid];
    if (!s) continue;
    if (row.whole) {
      s.totalUses = row.uses;
      s.byCustomer = row.mine;
    } else if (row.prod) s.perProduct[row.prod] = row.qty;
  }
  return stats;
}

/**
 * สินค้าขายดีเรียงจำนวนชิ้น แล้วรายได้ — นิยามเดียวกับ `topProducts` (แดชบอร์ด) แต่ให้ DB รวม
 * ไม่นับออเดอร์ที่ยกเลิกและของแถม · since = null คือทั้งหมด
 */
export async function topSellingProductIds(since: Date | null, limit: number, opts: { categoryId?: string } = {}): Promise<string[]> {
  const r = await db().execute<{ pid: string }>(sql`
    SELECT l->>'productId' AS pid
    FROM ${orders} o, jsonb_array_elements(o.lines) AS l
    WHERE o.status <> 'cancelled' AND coalesce((l->>'isGift')::boolean, false) = false ${since ? sql`AND o.created_at >= ${since}` : sql``}
      ${opts.categoryId ? sql`AND l->>'productId' IN (SELECT ${products.id} FROM ${products} WHERE ${products.categoryId} = ${opts.categoryId} AND ${products.active})` : sql``}
    GROUP BY 1
    ORDER BY sum((l->>'qty')::int) DESC, sum((l->>'unitPrice')::bigint * (l->>'qty')::int - (l->>'discount')::bigint) DESC, 1
    LIMIT ${limit}`);
  return r.rows.map((x) => x.pid);
}

/** คำสั่งซื้อของลูกค้าคนนี้ (guest id) ล่าสุดก่อน */
export async function listOrdersByGuest(guestId: string): Promise<Order[]> {
  const rows = await db().select().from(orders).where(arrayContains(orders.guestIds, [guestId])).orderBy(desc(orders.createdAt));
  return rows.map(toOrder);
}

export async function findOrder(id: string): Promise<Order | undefined> {
  const [r] = await db().select().from(orders).where(eq(orders.id, id));
  return r && toOrder(r);
}

export async function findOrderByNo(orderNo: string): Promise<Order | undefined> {
  const [r] = await db().select().from(orders).where(eq(orders.orderNo, orderNo.trim().toUpperCase()));
  return r && toOrder(r);
}

/**
 * ผูก order เข้ากับ guest id ปัจจุบัน เมื่อพิสูจน์ได้ว่ารู้เบอร์โทรที่ใช้สั่ง
 * = วิธี "เข้าถึงออเดอร์เก่าจากเครื่องอื่น" โดยไม่ต้องมีบัญชี · คืน order ถ้าสำเร็จ
 */
export async function claimOrder(orderNo: string, phone: string, guestId: string): Promise<Order | undefined> {
  const key = normalizeCustomerKey(phone);
  if (!key) return undefined;
  const order = await findOrderByNo(orderNo);
  if (!order || normalizeCustomerKey(order.customer.phone) !== key) return undefined;
  if (order.guestIds.includes(guestId)) return order;
  const [r] = await db()
    .update(orders)
    .set({ guestIds: sql`array_append(${orders.guestIds}, ${guestId})`, updatedAt: sql`now()` })
    .where(sql`${orders.id} = ${order.id} AND NOT (${guestId} = ANY(${orders.guestIds}))`)
    .returning();
  return r ? toOrder(r) : findOrder(order.id);
}

/**
 * เลขที่ order อ่านง่าย: OD-20260912-0007 (running ต่อวัน UTC) — นับด้วยแถว order_counters ที่ถูกล็อกใน transaction
 * แถวของวันนั้นยังไม่มี (เช่นเพิ่งนำเข้าข้อมูล) → เริ่มต่อจากจำนวนออเดอร์ของวันนั้นที่มีอยู่
 */
async function nextOrderNo(tx: DbOrTx, now: Date): Promise<string> {
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `OD-${ymd}-`;
  const [{ last }] = await tx
    .insert(orderCounters)
    .values({ day: ymd, last: sql`(SELECT count(*)::int FROM ${orders} WHERE ${orders.orderNo} LIKE ${prefix + '%'}) + 1` })
    .onConflictDoUpdate({ target: orderCounters.day, set: { last: sql`${orderCounters.last} + 1` } })
    .returning({ last: orderCounters.last });
  return `${prefix}${String(last).padStart(4, '0')}`;
}

type NewOrder = Omit<Order, 'id' | 'orderNo' | 'createdAt' | 'updatedAt'>;

async function insertOrder(tx: DbOrTx, input: NewOrder): Promise<Order> {
  const now = new Date();
  const order: Order = { id: newId('o'), orderNo: await nextOrderNo(tx, now), ...input, createdAt: now.toISOString(), updatedAt: now.toISOString() };
  await tx.insert(orders).values(fromOrder(order));
  return order;
}

export async function createOrder(input: NewOrder): Promise<Order> {
  return db().transaction((tx) => insertOrder(tx, input));
}

class StockShortage extends Error {
  constructor(public ids: string[]) {
    super('stock shortage');
  }
}

class CreditShortage extends Error {
  constructor(public balance: number) {
    super('credit shortage');
  }
}

/**
 * checkout: ตัด stock + สร้างออเดอร์ใน transaction เดียว — ตัวใดไม่พอ rollback ทั้งหมด (ไม่มี stock หายแบบไม่มีออเดอร์)
 * ใช้เครดิต (input.creditUsed > 0) = ล็อกเลขลูกค้าแล้วตรวจยอดคงเหลือใน transaction เดียวกัน — สองแท็บใช้ก้อนเดียวกันซ้ำไม่ได้
 * คืน { order } หรือ { shortage: id สินค้าที่ไม่พอ } หรือ { creditShortage: ยอดที่เหลือจริง }
 */
export async function createOrderWithStock(
  input: NewOrder,
  stock: { productId: string; qty: number }[],
): Promise<{ order: Order; shortage?: undefined; creditShortage?: undefined } | { order?: undefined; shortage: string[]; creditShortage?: undefined } | { order?: undefined; shortage?: undefined; creditShortage: number }> {
  try {
    const order = await db().transaction(async (tx) => {
      const used = input.creditUsed ?? 0;
      const key = normalizeCustomerKey(input.customer.phone);
      if (used > 0) {
        if (!key) throw new CreditShortage(0);
        await lockCustomerTx(tx, key);
        const { balance } = await creditSummaryTx(tx, key);
        if (balance < used) throw new CreditShortage(Math.max(0, balance));
      }
      const shortage = await decrementStockTx(tx, stock);
      if (shortage.length > 0) throw new StockShortage(shortage);
      return insertOrder(tx, input);
    });
    return { order };
  } catch (e) {
    if (e instanceof StockShortage) return { shortage: e.ids };
    if (e instanceof CreditShortage) return { creditShortage: e.balance };
    throw e;
  }
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
  const [r] = await db().update(orders).set({ status, updatedAt: sql`now()` }).where(eq(orders.id, id)).returning();
  return r && toOrder(r);
}

/**
 * จำนวนชิ้นที่ขายแล้วของสินค้าหนึ่งตัว (หน้าสินค้า "ขายแล้ว") — นับจาก orders เหมือน usage ของโปร: ไม่นับ cancelled และไม่นับของแถม
 * รวมใน SQL (jsonb_array_elements) แทนโหลดทุกใบมานับใน JS เพราะหน้าสินค้าเปิดบ่อย
 */
/** ยอดขายรวม (ชิ้น) ของสินค้าหลายตัวในคำถามเดียว — นิยามเดียวกับ soldQty · ตัวที่ไม่เคยขายไม่อยู่ใน Map */
export async function soldQtyByProduct(ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const r = await db().execute<{ pid: string; n: number }>(sql`
    SELECT l->>'productId' AS pid, sum((l->>'qty')::int)::int AS n
    FROM ${orders}, jsonb_array_elements(${orders.lines}) AS l
    WHERE ${orders.status} <> 'cancelled' AND coalesce((l->>'isGift')::boolean, false) = false
      AND l->>'productId' IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
    GROUP BY 1`);
  return new Map(r.rows.map((x) => [x.pid, Number(x.n)]));
}

export async function soldQty(productId: string): Promise<number> {
  const r = await db().execute<{ n: number }>(sql`
    SELECT coalesce(sum((l->>'qty')::int), 0)::int AS n
    FROM ${orders}, jsonb_array_elements(${orders.lines}) AS l
    WHERE ${orders.status} <> 'cancelled' AND l->>'productId' = ${productId} AND coalesce((l->>'isGift')::boolean, false) = false`);
  return r.rows[0]?.n ?? 0;
}

/** ออเดอร์ของคนอื่นที่ซื้อผ่านบทความของเบอร์เหล่านี้ — ใช้คิดยอดรวมในโปรไฟล์ผู้เขียนเท่านั้น (ห้ามส่งรายละเอียดผู้ซื้อออกหน้า) */
export async function listOrdersReferringAuthors(keys: string[]): Promise<Order[]> {
  if (!keys.length) return [];
  const rows = await db()
    .select()
    .from(orders)
    .where(sql`exists (select 1 from jsonb_array_elements(${orders.referrals}) r where r->>'authorKey' in (${sql.join(keys.map((k) => sql`${k}`), sql`, `)}))`);
  return rows.map(toOrder);
}
