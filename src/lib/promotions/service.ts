import 'server-only';
import { promotionUsageStats } from '@/lib/db/orders';
import { listPromotions } from '@/lib/db/promotions';
import { getSettings } from '@/lib/db/settings';
import { readMyWishlist } from '@/lib/wishlist/storage';
import type { PromotionUsageStats } from '@/lib/pricing/types';
import type { Promotion, Settings } from '@/lib/types';

export interface PromotionContext {
  promotions: Promotion[];
  usage: Record<string, PromotionUsageStats>;
  settings: Settings;
  now: Date;
  /** productId ที่ลูกค้าคนนี้กดหัวใจไว้ — การ์ดสินค้าใช้แสดงสถานะหัวใจ */
  wishlist: string[];
}

/**
 * ทุกอย่างที่ pricing engine ต้องใช้ โหลดครั้งเดียวต่อ request
 * customerKey ใส่เมื่อรู้เบอร์ลูกค้า (checkout) เพื่อให้ byCustomer ถูกนับ
 */
export async function loadPromotionContext(customerKey?: string | null): Promise<PromotionContext> {
  const [promotions, settings, wishlist] = await Promise.all([listPromotions(), getSettings(), readMyWishlist()]);
  // ยอดใช้โปรให้ DB รวม (เดิมดึงออเดอร์ทุกใบมานับทุกหน้า — พี่ต่อ 2026-12-13) · นิยามเดียวกับ usageFromOrders
  const usage = await promotionUsageStats(promotions.map((p) => p.id), customerKey);
  return { promotions, usage, settings, now: new Date(), wishlist };
}
