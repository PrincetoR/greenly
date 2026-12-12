import type { Category, Product, Promotion } from '@/lib/types';
import { promotionStatus, type PromotionStatus } from '@/lib/pricing/status';
import type { PromotionUsageStats } from '@/lib/pricing/types';
import { PromoCardView } from './promo-card-view';
import { buildPromoCardData, promoHref } from './promo-card-data';

/**
 * การ์ดโปรโมชัน (server): เตรียมข้อมูลที่ต้องใช้ (ประโยคสรุป · สิทธิ์เหลือ · สินค้า/หมวดในโปร · เงื่อนไข) แล้วส่งให้ PromoCardView (client)
 * ซึ่งวาดการ์ดแบบย่อ (ชื่อ 1 บรรทัด · สถานะ · คำอธิบาย 1 บรรทัด = ทำอะไร — ช่วงเวลา/เงื่อนไขอยู่ในป๊อปอัป) และเปิดป๊อปอัปรายละเอียดเต็มเมื่อกด (พี่ต่อสั่ง)
 */
export function PromoCard({
  promo,
  status,
  usage,
  categories,
  products,
  now,
}: {
  promo: Promotion;
  status: PromotionStatus;
  usage?: PromotionUsageStats;
  categories: Category[];
  products: Product[];
  now: Date;
}) {
  const left = promo.limits.totalUses !== null ? Math.max(0, promo.limits.totalUses - (usage?.totalUses ?? 0)) : null;
  return <PromoCardView data={buildPromoCardData({ promo, live: status === 'live', left, categories, products, now })} />;
}

export { promotionStatus, promoHref };
