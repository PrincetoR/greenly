import { createElement } from 'react';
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
 */
export async function ArticleBody({ body, ctx }: { body: string; ctx: PromotionContext }) {
  const html = sanitizeRichText(articleBodyHtml(body));
  const ids = articleProductIds(html);
  const products = new Map((ids.length ? await listProductCards({ ids }) : []).map((p) => [p.id, p]));
  return (
    <div className="rich-text article-text selectable text-base leading-7">
      {splitArticleBlocks(html).map((b, i) => {
        if (b.kind === 'product') {
          const p = products.get(b.id);
          return p ? (
            <aside key={i} aria-label={`สินค้าที่อ้างอิง: ${p.name}`} className="article-product">
              <PromoProductCard product={p} ctx={ctx} />
            </aside>
          ) : null;
        }
        if (b.kind === 'raw') return <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />;
        return createElement(b.tag, { key: i, dangerouslySetInnerHTML: { __html: b.inner } });
      })}
    </div>
  );
}
