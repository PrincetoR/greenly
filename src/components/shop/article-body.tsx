import { createElement, type ReactNode } from 'react';
import { articleBodyHtml } from '@/lib/article-body';
import { articleProductIds, splitArticleBlocks } from '@/lib/article-blocks';
import { sanitizeRichText } from '@/lib/rich-text';
import { listProductCards } from '@/lib/db/products';
import type { PromotionContext } from '@/lib/promotions/service';
import { PromoProductCard } from './promo-product-card';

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
  const blocks = splitArticleBlocks(html);
  const first = blocks[0]?.kind === 'product' ? products.get(blocks[0].id) : undefined;
  const card = (p: NonNullable<typeof first>, key: string | number, className = '') => (
    <aside key={key} aria-label={`สินค้าที่อ้างอิง: ${p.name}`} className={`article-product ${className}`.trim()}>
      <PromoProductCard product={p} ctx={ctx} refId={refId} />
    </aside>
  );
  return (
    <div className="rich-text article-text selectable text-base leading-7">
      {first && card(first, 'lead', 'article-lead max-sm:hidden')}
      {heading}
      {first && card(first, 'lead-m', 'sm:hidden')}
      {(first ? blocks.slice(1) : blocks).map((b, i) => {
        if (b.kind === 'product') {
          const p = products.get(b.id);
          return p ? card(p, i) : null;
        }
        if (b.kind === 'raw') return <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />;
        return createElement(b.tag, { key: i, dangerouslySetInnerHTML: { __html: b.inner } });
      })}
    </div>
  );
}
