import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './client';
import { carts } from './schema';

/**
 * ตะกร้าฝั่ง server ผูกกับ guest id — เก็บแค่ productId/qty และโค้ดคูปอง
 * ราคาไม่เก็บ เพราะต้องคิดใหม่ทุกครั้งจาก pricing engine
 */
export type CartRefs = Record<string, { articleId: string; at: string }>;

export interface CartRecord {
  items: { productId: string; qty: number }[];
  couponCode: string | null;
  /** productId → บทความลูกค้าที่พามาใส่ตะกร้า (เครดิตผู้เขียน) · ไฟล์เก่า/สคริปต์ไม่มี = ว่าง */
  refs?: CartRefs;
  updatedAt: string;
}

const EMPTY: CartRecord = { items: [], couponCode: null, refs: {}, updatedAt: '' };

export async function readCartRecord(guestId: string): Promise<CartRecord> {
  const [r] = await db().select().from(carts).where(eq(carts.guestId, guestId));
  return r ? { items: r.items, couponCode: r.couponCode ?? null, refs: r.refs ?? {}, updatedAt: r.updatedAt.toISOString() } : EMPTY;
}

export async function saveCartRecord(guestId: string, patch: Partial<Omit<CartRecord, 'updatedAt'>>): Promise<CartRecord> {
  return db().transaction(async (tx) => {
    const [cur] = await tx.select().from(carts).where(eq(carts.guestId, guestId)).for('update');
    const now = new Date();
    const saved: CartRecord = {
      items: patch.items ?? cur?.items ?? [],
      couponCode: patch.couponCode !== undefined ? patch.couponCode : (cur?.couponCode ?? null),
      refs: patch.refs ?? cur?.refs ?? {},
      updatedAt: now.toISOString(),
    };
    // ตะกร้าว่างและไม่มีคูปอง → ลบแถวทิ้ง ไม่ให้ตารางบวมด้วย guest ที่ไม่เคยซื้อ
    if (saved.items.length === 0 && !saved.couponCode) {
      await tx.delete(carts).where(eq(carts.guestId, guestId));
      return saved;
    }
    await tx
      .insert(carts)
      .values({ guestId, items: saved.items, couponCode: saved.couponCode, refs: saved.refs, updatedAt: now })
      .onConflictDoUpdate({ target: carts.guestId, set: { items: saved.items, couponCode: saved.couponCode, refs: saved.refs, updatedAt: now } });
    return saved;
  });
}
