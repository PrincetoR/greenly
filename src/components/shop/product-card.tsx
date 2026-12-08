import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatBaht } from '@/lib/money';
import { ProductImage } from '@/components/product-image';
import { Badge } from '@/components/ui/badge';
import { WishlistButton } from './wishlist-button';
import { QuickAddButton } from './quick-add-button';

/**
 * การ์ดสินค้าในกริด — ราคาที่แสดงส่งมาจากผู้เรียก (หลังคิดโปรแล้ว) ผ่าน priceSlot
 * แถวล่าง: ราคา · หัวใจ · ใส่ตะกร้า — อยู่นอก <Link> เพื่อกดแล้วไม่เปิดหน้าสินค้า
 */
export function ProductCard({
  product,
  priority,
  priceSlot,
  badge,
  tag,
  wishlisted = false,
}: {
  product: Product;
  priority?: boolean;
  priceSlot?: React.ReactNode;
  /** ป้ายโปรโมชัน มุมขวาบนของรูป */
  badge?: React.ReactNode;
  /** ป้ายอื่นที่ไม่ใช่โปร (อันดับขายดี) มุมซ้ายบน */
  tag?: React.ReactNode;
  wishlisted?: boolean;
}) {
  const soldOut = product.stock <= 0;
  return (
    <div className="group card-hover flex flex-col overflow-hidden rounded-card bg-surface border border-line">
      <Link href={`/product/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative overflow-hidden">
          <ProductImage src={product.images[0]} alt={product.name} priority={priority} ratio="landscape" className="w-full transition-transform duration-300 group-hover:scale-[1.03]" />
          <div className="absolute top-2 left-2 flex">{tag}</div>
          <div className="absolute top-2 right-2 flex flex-col items-end gap-1">{badge}</div>
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
              <Badge tone="neutral" className="bg-ink text-white">
                สินค้าหมด
              </Badge>
            </div>
          )}
        </div>
        {/* ชื่อบรรทัดเดียว ตัดด้วย … (title เต็มโชว์ตอน hover) ให้การ์ดทุกใบสูงเท่ากัน */}
        {/* leading-6 เผื่อที่ให้วรรณยุกต์ไทย — truncate (overflow hidden) จะตัดหัวถ้าบรรทัดเตี้ย */}
        <h3 className="truncate px-3 pt-3 text-sm leading-6 font-medium transition-colors group-hover:text-aqua-deep" title={product.name}>
          {product.name}
        </h3>
      </Link>
      <div className="flex items-end justify-between gap-2 px-3 pt-2 pb-3">
        <div className="min-w-0">{priceSlot ?? <p className="font-bold">{formatBaht(product.price)}</p>}</div>
        <div className="flex shrink-0 items-center gap-1.5">
          <WishlistButton productId={product.id} saved={wishlisted} />
          <QuickAddButton productId={product.id} soldOut={soldOut} />
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  // gap 12px ทุกจอ (พี่ต่อสั่ง: ระหว่างการ์ดด้วยกันทั้งหมด 12) — แถบเครื่องมือหน้ารายการใช้ gap เดียวกันให้คอลัมน์ตรง
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
