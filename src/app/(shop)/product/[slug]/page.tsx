import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findCategory } from '@/lib/db/categories';
import { findProductBySlug, listProductCards } from '@/lib/db/products';
import { soldQty } from '@/lib/db/orders';
import { listProductReviews, productReviewStats } from '@/lib/db/reviews';
import { ProductReviews } from '@/components/shop/product-reviews';
import { Alert } from '@/components/ui/alert';
import { StarRating } from '@/components/shop/star-rating';
import { loadPromotionContext } from '@/lib/promotions/service';
import { displayPrice } from '@/lib/pricing/quote';
import { formatBaht } from '@/lib/money';
import { clockCountdown } from '@/lib/datetime';
import { decodeSlug } from '@/lib/validation/common';
import { Gallery } from '@/components/shop/gallery';
import { shownStampsFor } from '@/lib/stamp-context';
import { BackButton } from '@/components/shop/back-button';
import { BuyNow } from '@/components/shop/buy-now';
import { readCart } from '@/lib/cart/storage';
import { QuickAddButton } from '@/components/shop/quick-add-button';
import { cn } from '@/lib/cn';
import { FilledGrid } from '@/components/shop/filled-grid';
import { FlushTopSync } from '@/components/shop/flush-top-sync';
import { HScroller } from '@/components/shop/h-scroller';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { PriceTag } from '@/components/shop/price-tag';
import { Countdown } from '@/components/shop/countdown';
import { Section } from '@/components/shop/section';
import { Badge } from '@/components/ui/badge';
import { WishlistButton } from '@/components/shop/wishlist-button';
import { ProductTabs } from '@/components/shop/product-tabs';
import { Gift, Tag } from 'lucide-react';
import { pageCounts } from '@/lib/grid-cell';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export async function generateMetadata({ params }: PageProps<'/product/[slug]'>) {
  const { slug } = await params;
  const product = await findProductBySlug(decodeSlug(slug));
  return { title: product?.name ?? 'สินค้า', description: product?.description.slice(0, 160) };
}

export default async function ProductPage({ params, searchParams }: PageProps<'/product/[slug]'>) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  // เปิดจากการ์ดในบทความลูกค้า → ปุ่มซื้อ/ใส่ตะกร้าพา id บทความไปด้วย (action ตรวจซ้ำว่าเป็นบทความจริงที่เขียนถึงสินค้านี้)
  const refId = typeof sp.ref === 'string' && /^[\w-]{1,64}$/.test(sp.ref) ? sp.ref : undefined;
  const product = await findProductBySlug(decodeSlug(slug));
  if (!product || !product.active) notFound();

  const [category, ctx, related, sold, cart, reviews, reviewStats] = await Promise.all([
    findCategory(product.categoryId),
    loadPromotionContext(),
    // 6 ตัวใหม่สุดในหมวด (+1 เผื่อตัวเอง) — ไม่ต้องดึงทั้งหมวด
    listProductCards({ categoryId: product.categoryId, sort: 'newest', limit: 7 }),
    soldQty(product.id),
    readCart(),
    listProductReviews(product.id),
    productReviewStats(product.id),
  ]);
  const inCart = cart.some((i) => i.productId === product.id);
  const { settings, usage, now } = ctx;
  const others = related.filter((p) => p.id !== product.id).slice(0, 6);
  const lowStock = product.stock > 0 && product.stock <= settings.lowStockThreshold;
  const d = displayPrice(product, ctx.promotions, usage, now);

  /** สิทธิ์โปรที่เหลือสำหรับสินค้าตัวนี้ (ถ้าโปรจำกัดชิ้นต่อสินค้า) */
  const remaining = (promoId: string | undefined, limit: number | null | undefined) => (promoId && limit != null ? Math.max(0, limit - (usage[promoId]?.perProduct[product.id] ?? 0)) : null);
  const discountLeft = remaining(d.promotion?.id, d.promotion?.limits.perProductQty);
  const bogoLeft = remaining(d.bogo?.id, d.bogo?.limits.perProductQty);

  return (
    // แบบ Shopee (พี่ต่อสั่ง 2026-09-15): ไม่มี breadcrumb · มือถือรูปเต็มความกว้างจอ · จอใหญ่ไม่มีปุ่ม "กลับ" แล้ว (พี่ต่อ 2026-12-10)
    // ท้ายหน้าเว้นปกติ — ที่ให้แถบใส่ตะกร้าอยู่ท้าย footer แทน (globals.css [data-buy-bar])
    <div className="pb-8">
      <FlushTopSync />
      <div data-flush-top className="mx-auto max-w-6xl md:px-4 md:pt-4 md:pb-8">
        <div className="grid gap-4 md:grid-cols-2 md:gap-10">
          {/* ไม่มีปุ่มย้อนกลับบนรูปแล้ว (พี่ต่อสั่ง 2026-12-08) — มือถือใช้ปุ่มในแถบล่าง */}
          <div className="relative">
            <Gallery images={product.images} alt={product.name} stamps={await shownStampsFor(product)} />
          </div>

          {/* ไม่มี sticky บนหน้าสินค้ามือถือ (พี่ต่อ 2026-12-11 ลองชื่อ/แท็บ/หัวข้อติดจอแล้วให้เอาออกทั้งหมด — จอมือถือมีหลายขนาด) */}
          <div className="px-4 md:px-0">
            {category && (
              <Link href={`/products/category/${category.slug}`} className="text-sm font-medium text-brand hover:underline">
                {category.name}
              </Link>
            )}
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{product.name}</h1>
            {/* ดาวรีวิว · ขายแล้ว · รหัสสินค้า (พี่ต่อ 2026-12-10) — ดาวจากรีวิวจริงของผู้ซื้อ (2026-12-27) กดแล้วไปแท็บรีวิว */}
            <p className="mt-1 flex flex-wrap items-center gap-y-1 text-xs text-muted [&>*+*]:ml-3 [&>*+*]:border-l [&>*+*]:border-line [&>*+*]:pl-3">
              <a href="#reviews" className="hover:text-aqua-deep">
                <StarRating rating={reviewStats.average} count={reviewStats.count} />
              </a>
              <span>ขายแล้ว {sold.toLocaleString('th-TH')} ชิ้น</span>
              <span>รหัสสินค้า: {product.sku}</span>
            </p>

            <div className="mt-4">
              <PriceTag price={d.price} original={d.original} size="lg" />
            </div>

            {/* กล่องโปรที่ใช้กับสินค้านี้ */}
            {(d.promotion || d.bogo) && (
              <ul className="mt-3 flex flex-col gap-2">
                {d.promotion && (
                  <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-accent-soft px-3 py-2 text-sm">
                    <Tag className="size-4 text-accent" aria-hidden />
                    <span className="font-semibold text-accent">{d.promotion.name}</span>
                    <span className="text-muted">
                      <Countdown to={d.promotion.endsAt} initial={clockCountdown(d.promotion.endsAt, now)} />
                    </span>
                    {discountLeft !== null && <span className="text-muted">· ราคาโปรเหลือ {discountLeft} ชิ้น</span>}
                  </li>
                )}
                {d.bogo && (
                  <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-brand-soft px-3 py-2 text-sm">
                    <Gift className="size-4 text-brand" aria-hidden />
                    <span className="font-semibold text-brand">
                      ซื้อ {d.bogo.bogo!.buyQty} แถม {d.bogo.bogo!.getQty}
                    </span>
                    <span className="text-muted">
                      <Countdown to={d.bogo.endsAt} initial={clockCountdown(d.bogo.endsAt, now)} />
                    </span>
                    {bogoLeft !== null && <span className="text-muted">· ของแถมเหลือ {bogoLeft} ชิ้น</span>}
                  </li>
                )}
              </ul>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {product.stock <= 0 ? <Badge tone="danger">สินค้าหมด</Badge> : lowStock ? <Badge tone="warn">เหลือเพียง {product.stock} ชิ้น</Badge> : <Badge tone="ok">พร้อมส่ง</Badge>}
              {settings.freeShippingMin !== null && <Badge tone="info">ส่งฟรีเมื่อซื้อครบ {formatBaht(settings.freeShippingMin)}</Badge>}
            </div>

            {/* ปุ่มใหญ่ = ซื้อสินค้า (ไปหน้าชำระเงิน) · ใส่ตะกร้าเป็นปุ่มเล็ก [ซื้อสินค้า][ใส่ตะกร้า][หัวใจ] (พี่ต่อ 2026-12-13) */}
            {/* บรรทัดเดียวเสมอ — แท็บเล็ตคอลัมน์ข้อมูลแคบ ~300px เดิม min-w-64 + flex-wrap ทำปุ่มตกบรรทัด (พี่ต่อ 2026-12-13) ปุ่มซื้อหดได้แทน */}
            <div data-buy-actions className="mt-6 hidden md:flex md:items-start md:gap-2">
              <div className="min-w-0 flex-1">
                <BuyNow productId={product.id} stock={product.stock} refId={refId} />
              </div>
              {/* จอใหญ่ = [ซื้อสินค้า][หัวใจ][ตะกร้า] · แถบมือถือยังเป็น [หัวใจ][ตะกร้า][ซื้อสินค้า] (พี่ต่อ 2026-12-13 สลับเฉพาะจอใหญ่) */}
              <WishlistButton productId={product.id} saved={ctx.wishlist.includes(product.id)} variant="button" />
              <QuickAddButton productId={product.id} soldOut={product.stock <= 0} size="bar" inCart={inCart} refId={refId} />
            </div>

            {/* คำอธิบาย (เลข อย. ปริมาณ — แบบหน้า Giffarine) อยู่ใต้ปุ่มซื้อสินค้า · มือถือปุ่มอยู่แถบล่าง จึงต่อจากป้ายสถานะ (ลองย้ายไปต่อจากชื่อแบบตัด 4 บรรทัดแล้วพี่ต่อว่าไม่สวย) */}
            {product.description && (
              <div className="mt-6">
                <h2 className="font-semibold">คำอธิบาย</h2>
                <p className="selectable mt-2 text-muted whitespace-pre-line">{product.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* แท็บใต้รูปและข้อมูลซื้อ กว้างเต็มคอนเทนเนอร์ ไม่จำกัดเท่าคอลัมน์รูป (พี่ต่อ 2026-12-10) */}
        <div className="mt-8 px-4 md:px-0">
          {sp.reviewed && (
            <Alert tone="ok" className="mb-4">
              ขอบคุณสำหรับรีวิว — รีวิวของคุณขึ้นในแท็บรีวิวแล้ว
            </Alert>
          )}
          <ProductTabs
            initial={sp.reviewed ? 'reviews' : undefined}
            tabs={[
              {
                key: 'details',
                label: 'รายละเอียด',
                // กรองซ้ำตอนแสดง เผื่อข้อมูลเก่าที่เข้าฐานข้อมูลทางอื่น
                content: richTextIsEmpty(product.details) ? (
                  <p className="text-muted">ยังไม่มีรายละเอียด</p>
                ) : (
                  <div className="rich-text selectable text-muted" dangerouslySetInnerHTML={{ __html: sanitizeRichText(product.details) }} />
                ),
              },
              {
                key: 'how-to-use',
                label: 'วิธีใช้',
                content: product.howToUse ? <p className="selectable text-muted whitespace-pre-line">{product.howToUse}</p> : <p className="text-muted">ยังไม่มีวิธีใช้</p>,
              },
              { key: 'reviews', label: reviewStats.count ? `รีวิว (${reviewStats.count.toLocaleString('th-TH')})` : 'รีวิว', content: <ProductReviews reviews={reviews} stats={reviewStats} /> },
            ]}
          />
        </div>
      </div>

      {others.length > 0 && (
        <Section title="สินค้าในหมวดเดียวกัน" href={category ? `/products/category/${category.slug}` : '/products'}>
          {/* มือถือ: เห็นทีละ 2 ใบ ปัดไปด้านข้างทีละคู่ (พี่ต่อ 2026-12-11) · จอใหญ่เป็นกริดเหมือนเดิม · ขอบ 16 ทุกความกว้างที่ต่ำกว่า md (ขอบ 4 ของ sm ทำให้หน้าเลื่อนไม่ตรงคู่ จุดบอกหน้าเกิน) */}
          <HScroller ariaLabel="สินค้าในหมวดเดียวกัน" className="md:hidden" pages={pageCounts(others.length, { m: 2, s: 2, l: 2 }, 1)} gridClassName="grid grid-flow-col auto-cols-[calc((100%-0.75rem)/2)] gap-3 py-1 sm:-mx-4! sm:scroll-pl-4! sm:px-4!">
            {others.map((p, i) => (
              <div key={p.id} className={cn('min-w-0', i % 2 === 0 && 'snap-start')}>
                <PromoProductCard product={p} ctx={ctx} />
              </div>
            ))}
          </HScroller>
          <div className="max-md:hidden">
            <FilledGrid
              base={4}
              items={others.map((p) => (
                <PromoProductCard key={p.id} product={p} ctx={ctx} />
              ))}
            />
          </div>
        </Section>
      )}

      {/* หน้าสินค้าไม่มีแถบเมนูล่าง (MobileTabBar ซ่อนเอง) แถบนี้ติดล่างสุดแทน: [ย้อนกลับ] [หัวใจ] [ใส่ตะกร้า] ไอคอนล้วน · [ซื้อสินค้า] เต็มที่เหลือ (พี่ต่อ 2026-12-13 — ลองสลับหัวใจกับตะกร้าแล้วไม่สวย) */}
      <div data-buy-bar className="fixed inset-x-0 bottom-0 z-30 flex items-start gap-2 border-t border-line bg-surface/95 px-3 pt-3 pb-[calc(11px+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {/* สีเทาเดียวกับหัวใจที่ยังไม่กด และไม่แดงตามตอนถูกใจ (พี่ต่อ 2026-12-08) */}
        <BackButton variant="button" fallback={category ? `/products/category/${category.slug}` : '/products'} />
        <WishlistButton productId={product.id} saved={ctx.wishlist.includes(product.id)} variant="button" />
        <QuickAddButton productId={product.id} soldOut={product.stock <= 0} size="bar" inCart={inCart} refId={refId} />
        <div className="min-w-0 flex-1">
          <BuyNow productId={product.id} stock={product.stock} refId={refId} />
        </div>
      </div>
    </div>
  );
}
