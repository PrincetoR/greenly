import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './client';
import { carts } from './schema';

/**
 * ตะกร้าฝั่ง server ผูกกับ guest id — เก็บแค่ productId/qty และโค้ดคูปอง
 * ราคาไม่เก็บ เพราะต้องคิดใหม่ทุกครั้งจาก pricing engine
 */
export interface CartRecord {
  items: { productId: string; qty: number }[];
  couponCode: string | null;
  updatedAt: string;
}

const EMPTY: CartRecord = { items: [], couponCode: null, updatedAt: '' };

export async function readCartRecord(guestId: string): Promise<CartRecord> {
  const [r] = await db().select().from(carts).where(eq(carts.guestId, guestId));
  return r ? { items: r.items, couponCode: r.couponCode ?? null, updatedAt: r.updatedAt.toISOString() } : EMPTY;
}

export async function saveCartRecord(guestId: string, patch: Partial<Omit<CartRecord, 'updatedAt'>>): Promise<CartRecord> {
  return db().transaction(async (tx) => {
    const [cur] = await tx.select().from(carts).where(eq(carts.guestId, guestId)).for('update');
    const now = new Date();
    const saved: CartRecord = {
      items: patch.items ?? cur?.items ?? [],
      couponCode: patch.couponCode !== undefined ? patch.couponCode : (cur?.couponCode ?? null),
      updatedAt: now.toISOString(),
    };
    // ตะกร้าว่างและไม่มีคูปอง → ลบแถวทิ้ง ไม่ให้ตารางบวมด้วย guest ที่ไม่เคยซื้อ
    if (saved.items.length === 0 && !saved.couponCode) {
      await tx.delete(carts).where(eq(carts.guestId, guestId));
      return saved;
    }
    await tx
      .insert(carts)
      .values({ guestId, items: saved.items, couponCode: saved.couponCode, updatedAt: now })
      .onConflictDoUpdate({ target: carts.guestId, set: { items: saved.items, couponCode: saved.couponCode, updatedAt: now } });
    return saved;
  });
}
