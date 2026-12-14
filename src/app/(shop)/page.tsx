import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { Category } from '@/lib/types';
import { listCategories } from '@/lib/db/categories';
import { listProductCards } from '@/lib/db/products';
import { getHomepage } from '@/lib/db/homepage';
import { HeroSlider } from '@/components/shop/hero-slider';
import { HeroHeaderSync } from '@/components/shop/hero-header-sync';
import { HScroller } from '@/components/shop/h-scroller';
import { CAT_COLS, PROMO_COLS, gridCell, pageCounts, pageFillers, pageSnapClass } from '@/lib/grid-cell';
import { WelcomePopup } from '@/components/shop/welcome-popup';
import { loadBestsellers } from '@/lib/catalog/collection-products';
import { productsForPromotions } from '@/lib/promotions/scope-products';
import { loadPromotionContext } from '@/lib/promotions/service';
import { promotionStatus } from '@/lib/pricing/status';
import { FilledGrid } from '@/components/shop/filled-grid';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { PromoCard } from '@/components/shop/promo-card';
import { FlashSale } from '@/components/shop/flash-sale';
import { flashEndsAt, pickFlashSale } from '@/lib/promotions/flash-sale';
import { Section } from '@/components/shop/section';
import { SideIcon } from '@/components/side-icons';
import { ProductImage } from '@/components/product-image';

/** คอลัมน์ต่อแถวของแถวเลื่อนข้าง (มือถือ / sm / lg) — 2 แถวต่อหน้า */

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  // ดึงเฉพาะที่หน้าใช้ (เดิมดึงสินค้าทุกตัวทุกช่อง 3 รอบ + ออเดอร์ทุกใบ 2 รอบต่อการเปิด — พี่ต่อ 2026-12-13 ให้ไล่ performance)
  const [ctx, categories, featured, newest, newestPlain, best, home, sp] = await Promise.all([
    loadPromotionContext(),
    listCategories({ activeOnly: true }),
    listProductCards({ featured: true, sort: 'newest' }),
    listProductCards({ sort: 'newest', limit: 9 }),
    // เติมสินค้าแนะนำที่มีไม่ถึง 9 ตัว — ต้องเป็นตัวที่ไม่ได้แนะนำ ดึงแยกให้ได้ครบ 9 แน่ ๆ
    listProductCards({ featured: false, sort: 'newest', limit: 9 }),
    loadBestsellers(),
    getHomepage(),
    searchParams,
  ]);
  const slides = home.slides.filter((s) => s.active && s.slot === 'main');
  const sideBanners = home.slides.filter((s) => s.active && s.slot === 'side');
  const { settings, promotions, usage, now } = ctx;
  const live = promotions.filter((p) => promotionStatus(p, now, usage[p.id]) === 'live');

  // สินค้าขายดี — นิยามเดียวกับแผงข้าง "สินค้าขายดี" ในหน้ารายการ (pickBestsellers)
  const bestsellers = best.products.slice(0, 9);
  const bestsellersHint = best.hint;
  // สินค้าที่การ์ดโปร/Flash Sale ต้องใช้ — โปรลดราคาทั้งร้านต้องคิดราคาทุกตัว (ดึงเฉพาะช่องที่การ์ดใช้)
  const allProducts = await productsForPromotions(live, { wholeStore: live.some((p) => p.type === 'discount' && p.scope.kind === 'all') });

  // Flash Sale = สินค้าจากโปรลดราคาที่ใช้งานอยู่ ลดมากสุดก่อน (พี่ต่อ 2026-12-11)
  const flash = pickFlashSale(allProducts, promotions, usage, now);
  const flashEnd = flashEndsAt(flash);

  // แนะนำมีน้อยกว่า 9 ตัว เติมด้วยสินค้าใหม่ให้พอเต็มแถวบนทุกจอ
  const recommended = [...featured, ...newestPlain].slice(0, 9);

  return (
    // ไม่มี scroll snap แนวตั้งทุกหน้า รวมแถบแบนเนอร์ (พี่ต่อลอง CSS snap 2026-11-07 และ JS ยุบจังหวะเดียว 2026-11-28 — ไม่เอาทั้งคู่ เลื่อนแล้วค้าง/หงุดหงิด)
    <div className="pb-8">
      {/* ป๊อปอัปตอนเข้าเว็บ (ตั้งค่าที่หลังบ้าน › หน้าแรก) · ?popup=1 บังคับโชว์เพื่อดูตัวอย่าง */}
      <WelcomePopup popup={home.popup} force={sp.popup === '1'} />

      {/*
       * แบนเนอร์: สไลด์จากหลังบ้าน · ไม่มีสไลด์ใหญ่ที่เปิดอยู่ = ภาพค่าตั้งต้น (ลำดับ 0) เต็มแถว ไม่มีภาพขวา (พี่ต่อ 2026-12-11)
       * แถบขาวสุดจอ ต่อจาก header (ใช้เส้นขอบล่างของ header เป็นเส้นบน) มีเส้นขอบล่างของตัวเอง · h1 ซ่อนไว้ให้ SEO/screen reader
       */}
      <div className="bg-surface border-b border-line" data-hero-band>
        <HeroHeaderSync />
        <h1 className="sr-only">{settings.storeName}</h1>
        {slides.length > 0 ? (
          <HeroSlider slides={slides} side={sideBanners} autoplaySeconds={home.autoplaySeconds} />
        ) : (
          <HeroSlider slides={[{ id: 'default', ...home.fallback, title: settings.storeName, active: true, sortOrder: 0, slot: 'main' }]} side={[]} autoplaySeconds={0} />
        )}
      </div>

      {/*
       * หมวดหมู่เป็นการ์ด 2 แถว เรียงซ้าย→ขวาแล้วลงแถวล่าง แล้วเลื่อนไปทางข้างทีละหน้า (พี่ต่อสั่ง): มือถือแถวละ 3 · แท็บเล็ต 4 · จอใหญ่ 8
       * มีรูปใช้รูป ไม่มีใช้ไอคอน · HScroller ใส่จุดบอกหน้า/ขอบจาง/ปุ่มให้รู้ว่าเลื่อนได้
       */}
      <Section title="หมวดหมู่" href="/products">
        {/* scroll container เป็น grid เอง (ไม่กำหนด grid-rows-2 — แถวที่ 2 เกิดเองเมื่อมีของ ไม่งั้นแถวว่างกินที่) */}
        <HScroller ariaLabel="หมวดหมู่" pages={pageCounts(categories.length, CAT_COLS)} gridClassName="grid auto-cols-[calc((100%-24px)/3)] gap-3 sm:auto-cols-[calc((100%-36px)/4)] lg:auto-cols-[calc((100%-84px)/8)]">
          {categories.map((c, i) => (
            <div key={c.id} className={`hs-cell ${pageSnapClass(i, CAT_COLS)}`} style={gridCell(i, CAT_COLS)}>
              <CategoryCard c={c} index={i} />
            </div>
          ))}
          {/* ช่องว่างเติมหน้าสุดท้ายให้เต็ม — เลื่อนแล้วเห็นหน้าถัดไปเต็ม ๆ ไม่ค้างครึ่งหน้า (พี่ต่อสั่ง) */}
          {pageFillers(categories.length, CAT_COLS).map((f) => (
            <div key={`fill-${f.i}`} aria-hidden className={`hs-cell ${f.className}`} style={gridCell(f.i, CAT_COLS)} />
          ))}
        </HScroller>
      </Section>

      {/* Flash Sale การ์ดยาวใต้หมวดหมู่ — ไม่มีโปรลดราคาที่ใช้งานอยู่ = ไม่แสดง */}
      {flash.length > 0 && flashEnd && <FlashSale items={flash} endsAt={flashEnd} now={now} />}

      {/* โปรที่กำลังใช้งาน — โผล่/หายเองตามเวลาและ quota */}
      {live.length > 0 && (
        <Section title="โปรโมชันตอนนี้" description="ราคาโปรมีผลอัตโนมัติ ไม่ต้องทำอะไรเพิ่ม" href="/promotions">
          {/* 2 แถว เรียงซ้าย→ขวาแล้วลงแถวล่าง: จอใหญ่ 2 ใบ/แถว (4 ใบ/หน้า) · มือถือ 1 ใบ/แถว (2 ใบ/หน้า) แล้วเลื่อนข้าง — มีจุด/ขอบจาง/ปุ่มบอกว่าเลื่อนได้ (พี่ต่อสั่ง) */}
          <HScroller ariaLabel="โปรโมชันตอนนี้" pages={pageCounts(live.length, PROMO_COLS)} gridClassName="grid auto-cols-[100%] gap-3 sm:auto-cols-[calc((100%-12px)/2)]">
            {live.map((p, i) => (
              <div key={p.id} className={`hs-cell h-full ${pageSnapClass(i, PROMO_COLS)}`} style={gridCell(i, PROMO_COLS)}>
                <PromoCard promo={p} status="live" usage={usage[p.id]} categories={categories} products={allProducts} now={now} />
              </div>
            ))}
            {pageFillers(live.length, PROMO_COLS).map((f) => (
              <div key={`fill-${f.i}`} aria-hidden className={`hs-cell ${f.className}`} style={gridCell(f.i, PROMO_COLS)} />
            ))}
          </HScroller>
        </Section>
      )}

      {featured.length > 0 && (
        <Section title="สินค้าแนะนำ" href="/products/featured">
          <FilledGrid
            rows={2}
            items={recommended.map((p, i) => (
              <PromoProductCard key={p.id} product={p} ctx={ctx} priority={i < 4} />
            ))}
          />
        </Section>
      )}

      {bestsellers.length > 0 && (
        <Section title="สินค้าขายดี" description={bestsellersHint} href="/products/bestsellers">
          <FilledGrid
            rows={2}
            items={bestsellers.map((p, i) => (
              <PromoProductCard key={p.id} product={p} ctx={ctx} rank={i + 1} />
            ))}
          />
        </Section>
      )}

      <Section title="สินค้าใหม่" href="/products/new">
        <FilledGrid
          rows={2}
          items={newest.slice(0, 9).map((p) => (
            <PromoProductCard key={p.id} product={p} ctx={ctx} />
          ))}
        />
      </Section>
    </div>
  );
}

/**
 * จังหวะของไอคอนหมวดหน้าแรก [รอบละกี่วินาที, เริ่มกลางรอบตรงไหน] — ขยับตลอดแบบสุ่ม (พี่ต่อสั่ง)
 * รอบยาวไม่เท่ากันและไม่ลงตัวกัน จังหวะจึงเหลื่อมกันไปเรื่อย ๆ ไม่พร้อมเพรียง โดยไม่ต้องใช้ JS สุ่ม
 */
const PACE = [
  [2.9, 0.4], [3.7, 2.6], [2.5, 1.5], [4.3, 0.9], [3.1, 2.1], [3.9, 3.3], [2.7, 0.2], [4.7, 1.8], [3.3, 1.1],
];

function CategoryCard({ c, index }: { c: Category; index: number }) {
  const [duration, offset] = PACE[index % PACE.length];
  return (
    <Link href={`/products/category/${c.slug}`} data-reveal data-cap className="group card-hover flex h-full flex-col items-center gap-2 rounded-card bg-surface p-3 text-center border border-line">
      {/* รูปหมวด = สี่เหลี่ยมธรรมดา ไม่มีกรอบวงกลม (พี่ต่อ: ให้อัปโหลด PNG ไม่มีพื้นหลัง/พื้นสีเดียวกับการ์ด จะได้ไม่ถูกตัด) · ไม่มีรูป = ไอคอนในวงกลม */}
      {c.image ? (
        <ProductImage src={c.image} alt="" size="thumb" fit="contain" className="size-14" />
      ) : (
        <span
          className="icon-live flex size-14 items-center justify-center rounded-full bg-aqua text-white [&>svg]:size-7"
          style={{ '--si-duration': `${duration}s`, '--si-offset': `${offset}s` } as CSSProperties}
          aria-hidden
        >
          <SideIcon name={c.icon ?? 'shopping-bag'} />
        </span>
      )}
      <span className="line-clamp-2 text-xs leading-5 font-medium group-hover:text-aqua-deep sm:text-sm">{c.name}</span>
    </Link>
  );
}
