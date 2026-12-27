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
  stamps,
  wishlisted = false,
  refId,
}: {
  product: Product;
  priority?: boolean;
  priceSlot?: React.ReactNode;
  /** ป้ายโปรโมชัน มุมขวาบนของรูป */
  badge?: React.ReactNode;
  /** สติกเกอร์ (ProductStamps จากฝั่ง server — ไม่ import ตรงที่นี่ เพราะไฟล์นี้ถูก client component ดึงไปใช้ด้วย) */
  stamps?: React.ReactNode;
  wishlisted?: boolean;
  /** การ์ดในบทความลูกค้า: id บทความ — ส่งต่อไปหน้าสินค้า (?ref=) และปุ่มใส่ตะกร้า ผู้เขียนได้เครดิตเมื่อสั่งซื้อสำเร็จ */
  refId?: string;
}) {
  const soldOut = product.stock <= 0;
  return (
    // กล่องนอกมีไว้ให้ .card-cap (ขอบบนโค้งตอนการ์ดจมใต้แถบค้นหา) — วางในการ์ดเองไม่ได้เพราะ overflow-hidden ตัดและทำให้ sticky ไม่ติดจอ
    <div data-reveal className="card-cap-wrap flex flex-col">
      <i aria-hidden className="card-cap" />
      <div className="group card-hover flex flex-1 flex-col overflow-hidden rounded-card bg-surface border border-line">
      <Link href={`/product/${product.slug}${refId ? `?ref=${refId}` : ''}`} className="flex flex-1 flex-col">
        {/* img-wrap: รูปยังไม่มา = ทั้งกรอบเป็นสี skeleton และซ่อนตรา/ป้าย จนรูปขึ้นพร้อมกัน (globals.css · พี่ต่อ 2026-12-11 เน็ต 3G เห็นตราลอยบนพื้นขาว) */}
        <div className="img-wrap relative overflow-hidden bg-surface">
          {/* contain: รูปสินค้าส่วนใหญ่เป็นจัตุรัสพื้นขาว (Giffarine) — ครอปเป็น 4:3 แล้วดูซูมใกล้กว่าหน้าสินค้าและชนขอบ (พี่ต่อ 2026-12-10) · พื้นขาวทึบอยู่ที่กล่อง (กันพื้น hover ของการ์ดโผล่ข้างรูป) รูปเองโปร่งให้สี skeleton ของกล่องเห็นได้ */}
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            priority={priority}
            ratio="landscape"
            fit="contain"
            size="card"
            className="wrap-img w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {/* ป้ายโปรอยู่บนสุดเสมอ ทับสติกเกอร์ที่มุมเดียวกัน (พี่ต่อ 2026-12-11) — z-[2] เหนือสติกเกอร์และชั้นสินค้าหมด */}
          <div className="absolute top-2 right-2 z-[2] flex flex-col items-end gap-1">{badge}</div>
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
              {/* แบบเดียวกับหน้าสินค้า (danger) · เดิม bg-ink ชนกับพื้นของ tone neutral เหลือตัวขาวบนพื้นขาว มองไม่เห็น (พี่ต่อ 2026-12-11) */}
              <Badge tone="danger" className="border border-danger/50 px-3 py-1 text-sm">
                สินค้าหมด
              </Badge>
            </div>
          )}
          {/* ตราวาดหลังชั้นสินค้าหมด — ตราไม่จางตาม (พี่ต่อ 2026-12-11) */}
          {stamps}
        </div>
        {/* ชื่อบรรทัดเดียว ตัดด้วย … (title เต็มโชว์ตอน hover) ให้การ์ดทุกใบสูงเท่ากัน */}
        {/* leading-6 เผื่อที่ให้วรรณยุกต์ไทย — truncate (overflow hidden) จะตัดหัวถ้าบรรทัดเตี้ย */}
        <h3 className="truncate px-3 pt-3 text-sm leading-6 font-medium transition-colors group-hover:text-aqua-deep" title={product.name}>
          {product.name}
        </h3>
      </Link>
      {/* @container: วัดความกว้างการ์ดจริง (ไม่ใช่จอ) ใช้ได้ทุกกริด/แถวเลื่อน */}
      <div className="@container flex items-end justify-between gap-2 px-3 pt-2 pb-3">
        <div className="min-w-0">{priceSlot ?? <p className="font-bold">{formatBaht(product.price)}</p>}</div>
        <div className="flex shrink-0 items-center gap-1.5">
          {/* ซ่อนหัวใจเมื่อการ์ดกว้างไม่พอใส่ราคา 6 หลัก (฿129,900) + 2 ปุ่ม = มือถือทุกรุ่นในกริด 2 คอลัมน์ (พี่ต่อ 2026-12-11: A55 ราคาหลักหมื่นทับปุ่ม · iPhone 390 เหลือช่องแค่ 5px ก็เสี่ยง) · แท็บเล็ต/คอมการ์ดกว้างพอ ยังแสดง · กดถูกใจได้ในหน้าสินค้า */}
          <span className="contents @max-[172px]:hidden">
            <WishlistButton productId={product.id} saved={wishlisted} />
          </span>
          <QuickAddButton productId={product.id} soldOut={soldOut} refId={refId} />
        </div>
      </div>
      </div>
    </div>
  );
}

/** aside = หน้ารายการที่มีแผงหมวดข้าง (lg+): จอ lg (iPad แนวนอน 1024–1279) เหลือที่ ~756px ถ้า 4 ใบการ์ดกว้าง 180 เบียด (พี่ต่อ 2026-12-11) → 3 ใบ · 4 ใบตั้งแต่ xl */
export function ProductGrid({ children, aside }: { children: React.ReactNode; aside?: boolean }) {
  // gap 12px ทุกจอ (พี่ต่อสั่ง: ระหว่างการ์ดด้วยกันทั้งหมด 12) — แถบเครื่องมือหน้ารายการใช้ gap เดียวกันให้คอลัมน์ตรง
  return <div className={aside ? 'grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4' : 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4'}>{children}</div>;
}
