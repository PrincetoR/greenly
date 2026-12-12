import type { Category, Product, Promotion } from '@/lib/types';
import { describePromotion, describePromotionParts, shortDiscount } from '@/lib/promotions/describe';
import { clockCountdown } from '@/lib/datetime';
import { formatBaht } from '@/lib/money';
import type { PromoCardData } from './promo-card-view';

/** ลิงก์ที่พาไปดูสินค้าในโปร — หมวดเดียวใช้หน้าหมวด นอกนั้นใช้หน้ารวมกรองด้วย promo */
export function promoHref(promo: Pick<Promotion, 'id' | 'scope'>, categories: Category[]): string {
  if (promo.scope.kind === 'categories' && promo.scope.ids.length === 1) {
    const c = categories.find((c) => c.id === promo.scope.ids[0]);
    if (c) return `/products/category/${c.slug}`;
  }
  return `/products?promo=${promo.id}`;
}

type PromoForCard = Pick<Promotion, 'id' | 'name' | 'type' | 'scope' | 'discount' | 'coupon' | 'bogo' | 'limits' | 'startsAt' | 'endsAt'>;

/**
 * ข้อมูลการ์ดโปรโมชัน (pure) — หน้าร้าน (PromoCard ฝั่ง server) กับตัวอย่างในฟอร์มหลังบ้าน (client) ใช้ตัวเดียวกัน
 * การ์ดตัวอย่างในฟอร์มจึงหน้าตาเหมือนที่ลูกค้าเห็นทุกจุด (พี่ต่อ 2026-12-13)
 */
export function buildPromoCardData({
  promo,
  live,
  left,
  categories,
  products,
  now,
}: {
  promo: PromoForCard;
  live: boolean;
  /** สิทธิ์คงเหลือ · null = ไม่จำกัด */
  left: number | null;
  categories: Category[];
  products: Product[];
  now: Date;
}): PromoCardData {
  const names = { categories: new Map(categories.map((c) => [c.id, c.name])), products: new Map(products.map((p) => [p.id, p.name])) };

  // สินค้า/หมวดที่โปรครอบคลุม (โชว์ในป๊อปอัป) — ทั้งร้านไม่ต้องลิสต์
  const scopeItems: PromoCardData['scopeItems'] =
    promo.scope.kind === 'products'
      ? promo.scope.ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)).map((p) => ({ label: p.name, sub: formatBaht(p.price), href: `/product/${p.slug}` }))
      : promo.scope.kind === 'categories'
        ? promo.scope.ids.map((id) => categories.find((c) => c.id === id)).filter((c): c is Category => Boolean(c)).map((c) => ({ label: c.name, sub: `${products.filter((p) => p.categoryId === c.id && p.active).length} สินค้า`, href: `/products/category/${c.slug}` }))
        : [];

  const conditions: string[] = [];
  if (promo.discount?.minPrice) conditions.push(`เฉพาะสินค้าราคาตั้งแต่ ${formatBaht(promo.discount.minPrice)}`);
  if (promo.coupon?.minSubtotal) conditions.push(`ยอดสั่งซื้อขั้นต่ำ ${formatBaht(promo.coupon.minSubtotal)}`);
  if (promo.coupon?.freeShipping) conditions.push('ส่งฟรี');
  if (promo.limits.totalUses !== null) conditions.push(`จำกัด ${promo.limits.totalUses.toLocaleString('th-TH')} สิทธิ์ทั้งโปร`);
  if (promo.limits.perProductQty !== null) conditions.push(`ลดได้สูงสุด ${promo.limits.perProductQty} ชิ้นต่อสินค้า`);
  if (promo.limits.perCustomer !== null) conditions.push(`ใช้ได้ ${promo.limits.perCustomer} ครั้งต่อลูกค้า (นับจากเบอร์โทร)`);

  // ฟอร์มที่ยังกรอกวันเวลาไม่ครบ → ไม่มีนับถอยหลัง (clockCountdown ได้ NaN)
  const target = live ? promo.endsAt : promo.startsAt;
  const parts = describePromotionParts(promo, names);
  return {
    id: promo.id,
    type: promo.type,
    name: promo.name,
    description: describePromotion(promo, names),
    summary: parts.what,
    discount: shortDiscount(promo),
    live,
    startsAt: promo.startsAt,
    endsAt: promo.endsAt,
    countdownInitial: Number.isFinite(new Date(target).getTime()) ? clockCountdown(target, now) : null,
    left,
    couponCode: promo.coupon?.code ?? null,
    scopeKind: promo.scope.kind,
    scopeItems,
    conditions,
    href: promoHref(promo, categories),
  };
}
