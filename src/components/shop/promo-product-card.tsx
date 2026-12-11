import type { Product } from '@/lib/types';
import type { PromotionContext } from '@/lib/promotions/service';
import { displayPrice } from '@/lib/pricing/quote';
import { ProductCard } from './product-card';
import { PriceTag } from './price-tag';
import { PromoBadge } from './promo-badge';
import { ProductStamps } from './product-stamps';

/**
 * การ์ดสินค้าที่คิดราคาโปรแล้ว — ใช้แทน ProductCard ทุกที่ที่มี PromotionContext
 * rank = อันดับขายดี (หน้าแรก) แสดงเป็นป้ายเล็กมุมซ้ายบนของรูป (ป้ายโปรอยู่ขวาบน)
 */
export function PromoProductCard({ product, ctx, priority, rank }: { product: Product; ctx: PromotionContext; priority?: boolean; rank?: number }) {
  const d = displayPrice(product, ctx.promotions, ctx.usage, ctx.now);
  return (
    <ProductCard
      product={product}
      priority={priority}
      stamps={<ProductStamps product={product} />}
      wishlisted={ctx.wishlist.includes(product.id)}
      priceSlot={<PriceTag price={d.price} original={d.original} />}
      tag={rank ? <span className="flex h-5 items-center rounded-full bg-aqua px-2 text-[11px] font-bold text-white">ขายดี #{rank}</span> : null}
      badge={
        <>
          {d.promotion && <PromoBadge promotion={d.promotion} />}
          {d.bogo && <PromoBadge promotion={d.bogo} />}
        </>
      }
    />
  );
}
