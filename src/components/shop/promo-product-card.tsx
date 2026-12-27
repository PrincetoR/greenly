import type { Product } from '@/lib/types';
import type { PromotionContext } from '@/lib/promotions/service';
import { displayPrice } from '@/lib/pricing/quote';
import { shownStampsFor } from '@/lib/stamp-context';
import { coversPromoChip } from '@/lib/sticker-art';
import { ProductCard } from './product-card';
import { PriceTag } from './price-tag';
import { PromoBadge } from './promo-badge';
import { StampOverlay } from './stamp-overlay';

/**
 * การ์ดสินค้าที่คิดราคาโปรแล้ว — ใช้แทน ProductCard ทุกที่ที่มี PromotionContext
 * ป้ายขายดี/ใหม่เป็นสติกเกอร์ (หลังบ้าน /admin/stamps ผูกกลุ่มสินค้าขายดี/ใหม่) — มีสติกเกอร์มุมขวาบน/แถบบน = ไม่แสดง chip โปร
 * (ทับที่เดียวกัน · ราคาโปรยังขึ้นที่แถวราคา) chip ขึ้นเฉพาะการ์ดที่มุมนั้นว่าง (พี่ต่อ 2026-12-14)
 */
export async function PromoProductCard({ product, ctx, priority, refId }: { product: Product; ctx: PromotionContext; priority?: boolean; /** บทความลูกค้าที่พามา */ refId?: string }) {
  const d = displayPrice(product, ctx.promotions, ctx.usage, ctx.now);
  const stamps = await shownStampsFor(product);
  return (
    <ProductCard
      product={product}
      priority={priority}
      refId={refId}
      stamps={<StampOverlay stamps={stamps} />}
      wishlisted={ctx.wishlist.includes(product.id)}
      priceSlot={<PriceTag price={d.price} original={d.original} />}
      badge={
        coversPromoChip(stamps) ? null : (
          <>
            {d.promotion && <PromoBadge promotion={d.promotion} />}
            {d.bogo && <PromoBadge promotion={d.bogo} />}
          </>
        )
      }
    />
  );
}
