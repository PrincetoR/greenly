import { Search } from 'lucide-react';
import { categoryOptionIcon } from '@/components/category-option-icon';
import { HScroller } from '@/components/shop/h-scroller';
import { HeroHeaderSync } from '@/components/shop/hero-header-sync';
import { ProductGrid } from '@/components/shop/product-card';
import { FilledGrid } from '@/components/shop/filled-grid';
import { Section } from '@/components/shop/section';
import { PROMO_SORT_OPTIONS, SORT_OPTIONS } from '@/components/shop/sort-options';
import { ArticleGrid } from '@/components/shop/article-card';
import { ARTICLE_COLLECTIONS } from '@/lib/catalog/article-collections';
import { Select } from '@/components/ui/select';
import { CAT_COLS, PROMO_COLS, gridCell, pageCounts, pageFillers } from '@/lib/grid-cell';
import { Bone, BoneCard, productCards, times } from './parts';
import { COLLECTIONS } from '@/lib/catalog/collections';
import { slugify } from '@/lib/validation/common';
import type { CategoryIconName } from '@/lib/types';

/** หมวดที่เปิดอยู่ — ชื่อให้การ์ดหมวดหน้าแรกสูงเท่าจริง · ไอคอนให้ dropdown หมวดในโครงตรงกับที่เพิ่งเลือก */
export type SkeletonCategory = { name: string; icon: CategoryIconName | null };

/*
 * โครงตอนเน็ตช้า (พี่ต่อสั่ง 2026-12-08): หัวข้อแสดงตัวจริงได้เลย (รู้อยู่แล้ว) · การ์ด รูปโปรโมชันหน้าแรก แผงหมวดหมู่ (จอใหญ่) เป็นโครง · ช่องค้นหา/dropdown หมวด/เรียงลำดับ แสดงตัวจริง
 * คลาสระยะ/กริดลอกจากหน้าจริง: แก้หน้าไหนต้องแก้ที่นี่ตาม
 */

/** แถวเลื่อนตัวเดียวกับหน้าจริง จุดบอกหน้าและระยะใต้แถวจึงตรงกันเองทุกจอ */
function Rail({ label, gridClassName, cols, items }: { label: string; gridClassName: string; cols: typeof CAT_COLS; items: React.ReactNode[] }) {
  return (
    <HScroller ariaLabel={label} gridClassName={gridClassName} pages={pageCounts(items.length, cols)}>
      {items.map((item, i) => (
        <div key={i} className="hs-cell h-full" style={gridCell(i, cols)}>
          {item}
        </div>
      ))}
      {pageFillers(items.length, cols).map((f) => (
        <div key={`fill-${f.i}`} aria-hidden className={`hs-cell ${f.className}`} style={gridCell(f.i, cols)} />
      ))}
    </HScroller>
  );
}

function Home({ categories }: { categories: string[] }) {
  return (
    <div className="pb-8">
      {/* เส้นล่าง header ต้องโปร่งจนกว่าจะเลื่อน เหมือนหน้าจริง จึงใช้ตัวเดียวกัน */}
      <div className="border-b border-line bg-surface" data-hero-band>
        <HeroHeaderSync />
        <div className="mx-auto grid max-w-6xl gap-3 px-4 pb-6 md:grid-cols-[2fr_1fr]" data-hero-content>
          <Bone className="aspect-[16/9] md:aspect-auto md:h-full" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
            <Bone className="aspect-[2/1]" />
            <Bone className="aspect-[2/1]" />
          </div>
        </div>
      </div>
      <Section title="หมวดหมู่" href="/products">
        <Rail
          label="หมวดหมู่"
          cols={CAT_COLS}
          gridClassName="grid auto-cols-[calc((100%-24px)/3)] gap-3 sm:auto-cols-[calc((100%-36px)/4)] lg:auto-cols-[calc((100%-84px)/8)]"
          items={categories.map((name) => (
            <BoneCard key={name} className="flex h-full flex-col items-center gap-2 p-3 text-center">
              <Bone className="size-14 rounded-full" />
              {/* ใส่ชื่อจริงแบบมองไม่เห็น การ์ดจึงสูงเท่าจริงแม้ชื่อยาวจนขึ้นบรรทัดสอง */}
              <span className="bone line-clamp-2 rounded-card text-xs leading-5 font-medium text-transparent sm:text-sm">{name}</span>
            </BoneCard>
          ))}
        />
      </Section>
      {/* Flash Sale — โครงเดียวกับ FlashSale (หัวการ์ดชมพูอ่อน + แถวเดียว 3/4/6 ช่อง) */}
      <section className="mx-auto mt-10 max-w-6xl px-4">
        <div className="rounded-card border border-line bg-surface">
          <div className="flex items-start justify-between gap-3 rounded-t-card bg-linear-to-r from-accent-soft via-accent-soft/60 to-surface px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-4 sm:items-start sm:gap-2">
              <Bone className="size-12 shrink-0 rounded-full sm:size-8" />
              {/* มือถือสองบรรทัด สายฟ้า 48 กึ่งกลางสองบรรทัดเหมือนของจริง (flash-sale.tsx) */}
              <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
                <span className="text-xl leading-8 font-bold sm:text-2xl">Flash Sale</span>
                <Bone className="h-7 w-40" />
              </div>
            </div>
            <span className="text-sm leading-8 font-semibold text-aqua-deep">ดูทั้งหมด</span>
          </div>
          <div className="grid grid-cols-3 gap-3 px-4 pt-3 pb-4 sm:grid-cols-4 sm:px-5 lg:grid-cols-6">
            {times(6, (i) => (
              <div key={i} className={i >= 4 ? 'hidden lg:block' : i >= 3 ? 'hidden sm:block' : undefined}>
                <Bone className="aspect-square rounded-md" />
                <Bone className="mt-1.5 h-4 w-4/5" />
                <Bone className="mt-2 h-5 w-3/5" />
                <Bone className="mt-2 h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <Section title="โปรโมชันตอนนี้" description="ราคาโปรมีผลอัตโนมัติ ไม่ต้องทำอะไรเพิ่ม" href="/promotions">
        <Rail label="โปรโมชันตอนนี้" cols={PROMO_COLS} gridClassName="grid auto-cols-[100%] gap-3 sm:auto-cols-[calc((100%-12px)/2)]" items={promoCards(4, 'h-full')} />
      </Section>
      <Section title="สินค้าแนะนำ" href="/products">
        <FilledGrid rows={2} items={productCards(8)} />
      </Section>
    </div>
  );
}

export function promoCards(n: number, className = '') {
  return times(n, (i) => (
    <BoneCard key={i} className={`flex flex-col gap-3 p-5 ${className}`}>
      <div className="flex items-center gap-3">
        <Bone className="size-13" />
        <div className="flex-1">
          <Bone className="h-5 w-4/5" />
          <Bone className="mt-2 h-4 w-20" />
        </div>
      </div>
      <div className="flex h-6 items-center">
        <Bone className="h-3.5 w-full" />
      </div>
      <Bone className="h-4 w-1/2" />
    </BoneCard>
  ));
}

function BoneRow() {
  return (
    <div className="flex h-10 shrink-0 items-center gap-3 px-2">
      <Bone className="size-[30px] shrink-0 rounded-full" />
      <Bone className="h-3.5 flex-1" />
    </div>
  );
}

/** สินค้าทั้งหมด/โปรโมชัน — โครงเดียวกับ ListingLayout */
/** การ์ดโครงตามชนิดหน้ารายการ — ListingBody ใช้ตัวเดียวกันตอนสลับหมวด */
export function listingBones(kind: ListingKind, n: number) {
  if (kind === 'promo') return <div className="grid gap-3 md:grid-cols-2">{promoCards(n)}</div>;
  if (kind === 'article') return <ArticleGrid aside>{articleCards(n)}</ArticleGrid>;
  return <ProductGrid aside>{productCards(n)}</ProductGrid>;
}
export type ListingKind = 'product' | 'promo' | 'article';
// บทความไม่มีเรียงลำดับ — ช่องค้นหาเต็มแถว (พี่ต่อ 2026-12-14)
const LISTING_SORTS = { product: SORT_OPTIONS, promo: PROMO_SORT_OPTIONS, article: null };
const LISTING_SEARCH = { product: 'ค้นหาสินค้า', promo: 'ค้นหาโปรโมชัน', article: 'ค้นหาบทความ' };
export const LISTING_BONES = { product: 8, promo: 4, article: 6 };

/** โครงเดียวกับ CategoryAside: แถว "ทั้งหมด" แล้วรายการที่เลื่อน (กลุ่มพิเศษ + หมวด) ถูกตัดที่ความสูงจอ */
function AsideBones({ groups, rows }: { groups: number; rows: number }) {
  return (
    <BoneCard className="mt-4 hidden max-h-[calc(100dvh-97px-var(--bar-h))] flex-col lg:flex">
      <div className="shrink-0 p-2">
        <BoneRow />
      </div>
      <div aria-hidden className="mx-2 shrink-0 border-b border-line/70" />
      <div className="min-h-0 overflow-hidden p-2">
        <div className="mb-2 border-b border-line/70 pb-2">
          {times(groups, (i) => (
            <BoneRow key={i} />
          ))}
        </div>
        {times(rows, (i) => (
          <BoneRow key={i} />
        ))}
      </div>
    </BoneCard>
  );
}

function Listing({
  title,
  category = 'ทั้งหมด',
  icon = categoryOptionIcon(),
  kind,
  rows,
}: {
  title: string;
  category?: string;
  /** ไอคอนหมวดใน dropdown — ต้องขึ้นพร้อมชื่อตั้งแต่ตอนกด ไม่ใช่ตอนหน้าโหลดเสร็จ (พี่ต่อ 2026-12-13) */
  icon?: React.ReactNode;
  kind: ListingKind;
  rows: number;
}) {
  const sortList = LISTING_SORTS[kind];
  const sorts = sortList ? [...sortList] : null;
  const groups = kind === 'article' ? ARTICLE_COLLECTIONS.length : COLLECTIONS.length;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 lg:grid lg:grid-cols-[var(--aside-w)_minmax(0,1fr)] lg:items-start lg:gap-x-4">
      <AsideBones groups={groups} rows={rows} />
      <div className="min-w-0">
        <div className="flex flex-col gap-2 pt-4 pb-3">
          {/* ชื่อหน้าแสดงเฉพาะต่ำกว่า lg (มือถือ/iPad แนวตั้ง) เหมือนหน้าจริง */}
          <p className="truncate text-2xl leading-10 font-bold lg:hidden">{title}</p>
          <div className="flex flex-col gap-2 lg:grid lg:grid-cols-3 lg:gap-3 xl:grid-cols-4">
            {/* ช่องค้นหารู้หน้าตาอยู่แล้ว แสดงตัวจริงได้เลย (อ่านอย่างเดียว พิมพ์ตอนนี้ค่าจะหาย) */}
            <div className={sorts ? 'relative lg:col-span-2 xl:col-span-3' : 'relative lg:col-span-3 xl:col-span-4'}>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input readOnly tabIndex={-1} placeholder={LISTING_SEARCH[kind]} aria-label="ช่องค้นหา" className="h-10 pl-9! text-sm font-medium" />
            </div>
            {/* หมวดหมู่กับเรียงลำดับแสดงตัวจริงเลย (กดยังไม่ได้ รอหน้ามาก่อน) */}
            <div inert className={sorts ? 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:contents' : 'grid grid-cols-1 gap-3 lg:contents'}>
              <div className={sorts ? 'min-w-0 md:col-span-2 lg:hidden' : 'min-w-0 lg:hidden'}>
                <Select size="bar" aria-label="หมวดหมู่" options={[{ value: category, label: category, icon }]} value={category} />
              </div>
              {sorts && <Select size="bar" align="end" aria-label="เรียงลำดับ" options={sorts} value={sorts[0].value} className="w-full min-w-0" />}
            </div>
          </div>
        </div>
        {listingBones(kind, LISTING_BONES[kind])}
      </div>
    </div>
  );
}

/** การ์ดบทความ (ปก 16:9 · วันที่ · หัวข้อ · สรุป) — ความสูงเท่าการ์ดจริง */
export function articleCards(n: number) {
  return times(n, (i) => (
    <BoneCard key={i}>
      <Bone className="aspect-[16/9] rounded-none" />
      {/* สูง 104 เท่าการ์ดจริง (หัวข้อบรรทัดเดียว): หัวข้อ · สรุป 2 บรรทัด */}
      <div className="h-[104px] p-3">
        <Bone className="mt-1 h-5 w-4/5" />
        <Bone className="mt-4 h-3" />
        <Bone className="mt-3 h-3 w-2/3" />
      </div>
    </BoneCard>
  ));
}

/** หน้าอ่านบทความ: แผงหมวดซ้ายเหมือนหน้ารายการ (lg+) + ปก 16:9 · หัวข้อ · ย่อหน้า (วันที่อยู่ท้ายบทความ) */
function ArticleDetail({ rows }: { rows: number }) {
  return (
    <div className="mx-auto max-w-6xl pb-8 lg:grid lg:grid-cols-[var(--aside-w)_minmax(0,1fr)] lg:items-start lg:gap-x-4 lg:px-4">
      <AsideBones groups={ARTICLE_COLLECTIONS.length} rows={rows} />
      {/* มือถือ/แท็บเล็ตเต็มจอ ปกชิด header เหมือนหน้าจริง (data-flush-top="lg") · lg การ์ดขาว */}
      <div data-flush-top="lg" className="min-w-0 lg:pt-4">
        <div className="overflow-hidden border-line bg-surface max-lg:border-b lg:rounded-card lg:border">
          <Bone className="aspect-[16/9] rounded-none" />
          <div className="px-4 py-5 sm:p-8">
            <Bone className="h-9 w-3/4" />
            <Bone className="mt-5 h-4" />
            <Bone className="mt-3 h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** หน้ารายละเอียดสินค้า: รูปเต็มจอบนมือถือ สองคอลัมน์บนจอใหญ่ · data-flush-top = รูปชิด header เหมือนหน้าจริง (ไม่มีช่องว่าง 16 ใต้ header — ไม่งั้นรูปกระโดดขึ้นตอนหน้าจริงมา) */
function ProductDetail() {
  return (
    <div data-flush-top className="mx-auto max-w-6xl pb-8 md:px-4 md:pt-4">
      <div className="grid gap-4 md:grid-cols-2 md:gap-10">
        <Bone className="aspect-square rounded-none md:rounded-card" />
        <div className="px-4 md:px-0">
          <Bone className="h-4 w-24" />
          <Bone className="mt-3 h-7 w-4/5" />
          <Bone className="mt-3 h-3 w-28" />
          <Bone className="mt-5 h-9 w-32" />
          <Bone className="mt-4 h-6 w-56" />
          <Bone className="mt-8 h-4" />
          <Bone className="mt-2 h-4 w-3/4" />
        </div>
      </div>
    </div>
  );
}

/** หน้าอื่น (ตะกร้า โปรไฟล์ ค้นหา ฯลฯ): หัวข้อกับกล่องเนื้อหา พอให้รู้ว่ากดติดแล้ว */
function Plain() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-8">
      <Bone className="h-10 w-48" />
      <div className="mt-4 flex flex-col gap-3">
        {times(3, (i) => (
          <BoneCard key={i} className="p-4">
            <Bone className="h-4 w-1/2" />
            <Bone className="mt-3 h-4" />
          </BoneCard>
        ))}
      </div>
    </div>
  );
}

/** โครงของปลายทาง — null = ไม่มีโครงให้ (หลังบ้าน) ปล่อยหน้าเดิมค้างไว้จนมา */
export function skeletonFor(path: string, list: SkeletonCategory[] = []) {
  const categories = list.map((c) => c.name);
  // แผงข้าง: แถวหมวดในส่วนที่เลื่อน (ทั้งหมด/กลุ่มพิเศษวาดแยก)
  const rows = categories.length;
  // ช่องค้นหาตัวแทนวางลอยอยู่แล้ว (search-keyboard) เหลือแค่พื้นว่างที่ซ่อน footer เหมือนหน้าจริง
  if (path === '/search') return <div data-search-page />;
  if (path === '/') return <Home categories={categories} />;
  if (path === '/products') return <Listing title="สินค้าทั้งหมด" kind="product" rows={rows} />;
  // slug หมวดสร้างจากชื่อ (เว้นวรรค → ขีด) จึงถอดกลับเป็นหัวข้อได้เลย
  if (path.startsWith('/products/category/')) {
    const slug = path.slice('/products/category/'.length);
    const found = list.find((c) => slugify(c.name) === slug);
    const name = found?.name ?? slug.replace(/-/g, ' ');
    return <Listing title={name} category={name} icon={categoryOptionIcon(found ? found.icon : null)} kind="product" rows={rows} />;
  }
  const group = COLLECTIONS.find((c) => path === `/products/${c.key}`);
  if (group) return <Listing title={group.title} category={group.label} icon={categoryOptionIcon(group.icon)} kind="product" rows={rows} />;
  if (path === '/promotions') return <Listing title="โปรโมชันทั้งหมด" kind="promo" rows={rows} />;
  if (path === '/articles') return <Listing title="บทความทั้งหมด" kind="article" rows={rows} />;
  if (path.startsWith('/articles/')) return <ArticleDetail rows={rows} />;
  if (path.startsWith('/product/')) return <ProductDetail />;
  if (path.startsWith('/admin') || path.startsWith('/pay/')) return null;
  return <Plain />;
}
