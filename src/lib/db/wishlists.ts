import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { db } from './client';
import { wishlistItems } from './schema';

/** รายการโปรดผูก guest id — คืน productId เรียงตามเวลาที่กด */
export async function readWishlist(guestId: string): Promise<string[]> {
  const rows = await db().select({ productId: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.guestId, guestId)).orderBy(asc(wishlistItems.createdAt));
  return rows.map((r) => r.productId);
}

/** สลับสถานะ — คืน true ถ้าตอนนี้อยู่ในรายการโปรด (ลบได้ = เคยมี → ตอนนี้ไม่มี · ไม่งั้นเพิ่ม) */
export async function toggleWishlistItem(guestId: string, productId: string): Promise<boolean> {
  const removed = await db()
    .delete(wishlistItems)
    .where(and(eq(wishlistItems.guestId, guestId), eq(wishlistItems.productId, productId)))
    .returning({ productId: wishlistItems.productId });
  if (removed.length > 0) return false;
  await db().insert(wishlistItems).values({ guestId, productId }).onConflictDoNothing();
  return true;
}
