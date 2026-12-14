import Link from 'next/link';
import { Zap } from 'lucide-react';
import type { FlashItem } from '@/lib/promotions/flash-sale';
import { formatBaht } from '@/lib/money';
import { HScroller } from './h-scroller';
import { pageCounts } from '@/lib/grid-cell';
import { FlashCountdown } from './flash-countdown';
import { ProductImage } from '@/components/product-image';

/** คอลัมน์ต่อหน้า (มือถือ / sm / lg) — แถวเดียวเลื่อนข้างทีละหน้า */
const COLS = { m: 3, s: 4, l: 6 };

/**
 * การ์ดยาว Flash Sale ใต้หมวดหมู่หน้าแรก (พี่ต่อ 2026-12-11) — สินค้าจากโปร "ลดราคา" ที่ใช้งานอยู่ ลดมากสุดก่อน (pickFlashSale)
 * หัวการ์ด: สายฟ้า + Flash Sale + นับถอยหลังโปรที่จบเร็วสุด + ดูทั้งหมด · ตัวการ์ด: แถวเดียวเลื่อนข้าง (HScroller) ทีละหน้า
 * ตัวการ์ดมี class cap (ขอบโค้งตอนจมใต้ header) จึงห้ามมี padding — ใส่ที่กล่องข้างใน
 */
export function FlashSale({ items, endsAt, now }: { items: FlashItem[]; endsAt: string; now: Date }) {
  const snap = (i: number) => [i % COLS.m === 0 ? 'max-sm:snap-start' : '', i % COLS.s === 0 ? 'sm:max-lg:snap-start' : '', i % COLS.l === 0 ? 'lg:snap-start' : ''].join(' ');
  // ช่องเติมหน้าสุดท้ายให้เต็มต่อ breakpoint (เลื่อนสุดแล้วไม่ค้างครึ่งหน้า)
  const need = (c: number) => Math.ceil(items.length / c) * c;
  const fillers = Array.from({ length: Math.max(need(COLS.m), need(COLS.s), need(COLS.l)) - items.length }, (_, k) => {
    const i = items.length + k;
    return { i, className: [i >= need(COLS.m) ? 'max-sm:hidden' : '', i >= need(COLS.s) ? 'sm:max-lg:hidden' : '', i >= need(COLS.l) ? 'lg:hidden' : ''].join(' ') };
  });

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="flash-sale-title">
      <div className="cap rounded-card border border-line bg-surface">
        {/* หัวการ์ดพื้นชมพูอ่อนไล่ไปขาว — สีเดียวกับตัวเลขส่วนลด (accent) */}
        {/* มือถือ (ต่ำกว่า sm) สองบรรทัดเสมอ: นับถอยหลังเริ่มตรงตัว "Flash Sale" · สายฟ้า 48 อยู่กึ่งกลางสองบรรทัด (64) ห่างข้อความ 16
            เล็กกว่าวงกลมหมวดหมู่ (56) และไม่ตรงแนวกัน — ลองให้เท่า/ตรงแนวแล้วตาไปเทียบกับข้างบน ไม่สวย (พี่ต่อ 2026-12-14) · ดูทั้งหมดชิดบรรทัดแรก (พี่ต่อ 2026-12-14)
            sm+ บรรทัดเดียว สายฟ้า 32 · บังคับตกบรรทัดตาม breakpoint ไม่ใช่ตามที่ว่าง ไม่งั้นขนาดไอคอนรู้ไม่ได้ว่าสองบรรทัดหรือเปล่า */}
        <div className="flex items-start justify-between gap-3 rounded-t-card bg-linear-to-r from-accent-soft via-accent-soft/60 to-surface px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-4 sm:items-start sm:gap-2">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-white sm:size-8" aria-hidden>
              <Zap className="size-6 fill-current sm:size-4.5" />
            </span>
            <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
              <h2 id="flash-sale-title" className="text-xl leading-8 font-bold sm:text-2xl">
                Flash Sale
              </h2>
              <FlashCountdown to={endsAt} serverNow={now.toISOString()} />
            </div>
          </div>
          <Link href="/promotions" className="shrink-0 text-sm leading-8 font-semibold text-accent hover:underline">
            ดูทั้งหมด
          </Link>
        </div>
        <div className="px-4 pt-3 pb-4 sm:px-5">
          <HScroller ariaLabel="Flash Sale" activeDot="bg-accent" pages={pageCounts(items.length, COLS, 1)} gridClassName="grid grid-flow-col auto-cols-[calc((100%-24px)/3)] gap-3 sm:auto-cols-[calc((100%-36px)/4)] lg:auto-cols-[calc((100%-60px)/6)]">
            {items.map((it, i) => (
              <div key={it.product.id} className={snap(i)}>
                <FlashTile item={it} />
              </div>
            ))}
            {fillers.map((f) => (
              <div key={`fill-${f.i}`} aria-hidden className={f.className} />
            ))}
          </HScroller>
        </div>
      </div>
    </section>
  );
}

/** ช่องสินค้า: รูป + ป้าย -% · ชื่อ · ราคาโปร/ราคาเดิม · แถบสิทธิ์ที่เหลือ (โปรจำกัดชิ้น) หรือจำนวนที่ขายแล้ว */
function FlashTile({ item }: { item: FlashItem }) {
  const { product, price, original, percent, left, sold, cap } = item;
  const usedPct = cap ? Math.min(100, Math.round(((cap - (left ?? 0)) / cap) * 100)) : 0;
  return (
    <Link href={`/product/${product.slug}`} className="group flex h-full flex-col gap-1.5">
      <div className="img-wrap relative overflow-hidden rounded-md border border-line bg-surface">
        <ProductImage src={product.images[0]} alt={product.name} fit="contain" size="card" className="wrap-img w-full transition-transform duration-300 group-hover:scale-105" />
        <span className="absolute top-1.5 left-1.5 z-[2] rounded-full bg-accent px-1.5 py-0.5 text-xs font-bold text-white">-{percent}%</span>
      </div>
      <p className="truncate text-sm leading-6 group-hover:text-aqua-deep" title={product.name}>
        {product.name}
      </p>
      <p className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
        <span className="text-base font-bold text-accent">{formatBaht(price)}</span>
        <span className="text-xs text-muted line-through">{formatBaht(original)}</span>
      </p>
      {cap !== null ? (
        <div className="mt-auto">
          <div className="h-1.5 overflow-hidden rounded-full bg-accent-soft" aria-hidden>
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(usedPct, 6)}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted">{left === 0 ? 'หมดสิทธิ์แล้ว' : `เหลือ ${left} ชิ้นในราคานี้`}</p>
        </div>
      ) : (
        <p className="mt-auto text-xs text-muted">{sold > 0 ? `ขายแล้ว ${sold} ชิ้น` : 'ราคาพิเศษช่วงนี้'}</p>
      )}
    </Link>
  );
}
