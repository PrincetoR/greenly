import { createElement, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { articleBodyHtml } from '@/lib/article-body';
import { articleProductIds, splitArticleBlocks, type ArticleBlock } from '@/lib/article-blocks';
import { sanitizeRichText } from '@/lib/rich-text';
import { listProductCards } from '@/lib/db/products';
import type { PromotionContext } from '@/lib/promotions/service';
import { PromoProductCard } from './promo-product-card';
import { HScroller } from './h-scroller';
import { pageCounts } from '@/lib/grid-cell';

type Card = Awaited<ReturnType<typeof listProductCards>>[number];

/**
 * เนื้อหาบทความ (HTML จากตัวแก้ไข หรือข้อความล้วนแบบเดิมที่แปลงให้) — กรองด้วย sanitizeRichText ทุกครั้งก่อนแสดง
 * ตัว 16 บรรทัด 28 (เดิม 15/32 บรรทัดห่างจนย่อหน้าดูหลวม — พี่ต่อ 2026-12-14) · ระยะหัวข้อ/ย่อหน้าอยู่ใน globals.css (.article-text)
 * .selectable = คลุมดำคัดลอกได้ (ทั้งเว็บปิดไว้ — พี่ต่อสั่ง) เพราะบทความคือเนื้อหาที่คนอยากคัดไปอ้างอิง
 *
 * สินค้าที่อ้างอิงในบทความ (พี่ต่อ 2026-12-14): ตัวอ้างอิงในเนื้อหา → การ์ดสินค้าชิดขวา ข้อความไหลอ้อม (float · จอ sm+)
 * วางใต้หัวข้อย่อย = การ์ดเริ่มระดับเดียวกับย่อหน้าแรกของหัวข้อ · ทุกบล็อกเป็นลูกตรงของ .article-text (กติการะยะเดิมใช้ได้)
 * สินค้าที่ปิดขาย/ถูกลบ = ไม่แสดงอะไร
 *
 * หัวข้อบทความ (h1) อยู่ในกล่องเดียวกับเนื้อหา: สินค้าที่วางเป็นบรรทัดแรกของเนื้อหาขึ้นไปลอยขวาระดับหัวข้อ
 * ขอบบนการ์ดห่างขอบการ์ดขาวเท่าขอบขวา (พี่ต่อ 2026-12-14) — มือถือการ์ดไม่ลอย จึงยังอยู่ใต้หัวข้อตามเดิม
 * (วาดสองที่ ซ่อนตามจอ — การ์ดลอยต้องมาก่อนหัวข้อใน DOM แต่มือถืออ่านหัวข้อก่อน)
 */
export async function ArticleBody({ body, ctx, heading, refId }: { body: string; ctx: PromotionContext; heading: ReactNode; /** บทความลูกค้า: การ์ดสินค้าพา id บทความไปด้วย (เครดิตผู้เขียน) */ refId?: string }) {
  const html = sanitizeRichText(articleBodyHtml(body));
  const ids = articleProductIds(html);
  const products = new Map((ids.length ? await listProductCards({ ids }) : []).map((p) => [p.id, p]));
  // สินค้าที่อ้างอิงติดกันหลายตัว = กลุ่มเดียว แสดงแถวเดียวกัน (พี่ต่อ 2026-12-30) · ตัวที่ปิดขาย/ถูกลบไม่นับ ไม่ทำให้กลุ่มขาด
  const items: ({ kind: 'products'; list: Card[] } | { kind: 'block'; block: ArticleBlock })[] = [];
  for (const b of splitArticleBlocks(html)) {
    if (b.kind !== 'product') {
      items.push({ kind: 'block', block: b });
      continue;
    }
    const p = products.get(b.id);
    if (!p) continue;
    const last = items.at(-1);
    if (last?.kind === 'products') last.list.push(p);
    else items.push({ kind: 'products', list: [p] });
  }
  const card = (p: Card, key: string | number, className = '') => (
    <aside key={key} aria-label={`สินค้าที่อ้างอิง: ${p.name}`} className={`article-product ${className}`.trim()}>
      <PromoProductCard product={p} ctx={ctx} refId={refId} />
    </aside>
  );
  // ตัวเดียว = การ์ดลอยขวาแบบเดิม · หลายตัว (พี่ต่อ 2026-12-30): มือถือเห็นทีละ 2 · แท็บเล็ตทีละ 3 · เกินนั้นปัดไปด้านข้าง (HScroller แบบสินค้าในหมวดเดียวกัน)
  // จอคอม (lg) แถวเดียวกันกลายเป็นคอลัมน์ลอยขวาเรียงลงเหมือนตัวเดี่ยว (globals .article-products) — element เดียวทุกจอ ไม่วาดซ้ำ ระยะบล็อกรอบ ๆ จึงไม่เพี้ยน
  const group = (list: Card[], key: string | number, className = '') =>
    list.length === 1 ? (
      card(list[0], key, className)
    ) : (
      <HScroller
        key={key}
        ariaLabel="สินค้าที่อ้างอิง"
        className={`article-products ${className}`.trim()}
        pages={pageCounts(list.length, { m: 2, s: 3, l: 1 }, 1)}
        // ขอบเลื่อนชิดขอบการ์ดขาว (padding เนื้อหา 16 มือถือ · 32 sm+) · lg ไม่เลื่อน เรียงลงเป็นคอลัมน์
        gridClassName="grid grid-flow-col auto-cols-[calc((100%-0.75rem)/2)] gap-3 py-1 md:auto-cols-[calc((100%-1.5rem)/3)] sm:-mx-8! sm:scroll-pl-8! sm:px-8! lg:mx-0! lg:flex lg:flex-col lg:gap-4 lg:overflow-visible lg:px-0!"
      >
        {list.map((p, i) => card(p, p.id, cn(i % 2 === 0 && 'max-md:snap-start', i % 3 === 0 && 'md:snap-start')))}
      </HScroller>
    );
  const lead = items[0]?.kind === 'products' ? items[0].list : null;
  // สินค้าบรรทัดแรกลอยระดับหัวข้อ — กลุ่มหลายตัวลอยเฉพาะจอคอม (lg) มือถือ/แท็บเล็ตเป็นแถวใต้หัวข้อ
  const [floatOnly, belowOnly] = lead && lead.length > 1 ? ['max-lg:hidden', 'lg:hidden'] : ['max-sm:hidden', 'sm:hidden'];
  return (
    <div className="rich-text article-text selectable text-base leading-7">
      {lead && group(lead, 'lead', `article-lead ${floatOnly}`)}
      {heading}
      {lead && group(lead, 'lead-m', belowOnly)}
      {(lead ? items.slice(1) : items).map((it, i) => {
        if (it.kind === 'products') return group(it.list, i);
        const b = it.block;
        if (b.kind === 'raw') return <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />;
        if (b.kind === 'product') return null;
        return createElement(b.tag, { key: i, dangerouslySetInnerHTML: { __html: b.inner } });
      })}
    </div>
  );
}
