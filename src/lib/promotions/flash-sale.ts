import type { Product, Promotion } from '@/lib/types';
import type { PromotionUsageStats } from '@/lib/pricing/types';
import { displayPrice } from '@/lib/pricing/quote';

export interface FlashItem {
  product: Product;
  price: number;
  original: number;
  /** % ที่ลด (ปัดเศษ) — ใช้เรียงและโชว์ป้าย */
  percent: number;
  promotion: Promotion;
  /** ชิ้นที่ยังได้ราคานี้ (จำกัดต่อสินค้าของโปร เทียบกับสต็อก) · null = โปรไม่จำกัดชิ้น */
  left: number | null;
  /** ชิ้นที่ขายในราคาโปรไปแล้ว */
  sold: number;
  /** เพดานชิ้นต่อสินค้าของโปร (ทำแถบความคืบหน้า) · null = ไม่จำกัด */
  cap: number | null;
}

/**
 * Flash Sale หน้าแรก (พี่ต่อ 2026-12-11): สินค้าที่ได้ราคาจากโปร "ลดราคา" (type discount) ตอนนี้ ลดมากสุดก่อน
 * ราคามาจาก displayPrice ตัวเดียวกับการ์ดสินค้า — ไม่คิดส่วนลดเอง · ไม่เอาของหมด/ปิดขาย · คูปอง/ซื้อแถมไม่นับ
 * เรียง % ที่ลดมากสุด แล้วบาทที่ลดมากสุด แล้วชื่อ (ลำดับคงที่ทุกครั้ง)
 */
export function pickFlashSale(products: Product[], promotions: Promotion[], usage: Record<string, PromotionUsageStats>, now: Date, limit = 18): FlashItem[] {
  const items: FlashItem[] = [];
  for (const product of products) {
    if (!product.active || product.stock <= 0) continue;
    const d = displayPrice(product, promotions, usage, now);
    if (!d.promotion || d.promotion.type !== 'discount' || d.price >= d.original) continue;
    const cap = d.promotion.limits.perProductQty;
    const sold = usage[d.promotion.id]?.perProduct[product.id] ?? 0;
    items.push({
      product,
      price: d.price,
      original: d.original,
      percent: Math.round(((d.original - d.price) / d.original) * 100),
      promotion: d.promotion,
      left: cap === null ? null : Math.max(0, Math.min(cap - sold, product.stock)),
      sold,
      cap,
    });
  }
  return items
    .sort((a, b) => b.percent - a.percent || b.original - b.price - (a.original - a.price) || a.product.name.localeCompare(b.product.name, 'th'))
    .slice(0, limit);
}

/** โปรที่จบเร็วสุดในรายการ — นับถอยหลังบนหัวการ์ด */
export function flashEndsAt(items: FlashItem[]): string | null {
  return items.reduce<string | null>((min, i) => (min === null || i.promotion.endsAt < min ? i.promotion.endsAt : min), null);
}
