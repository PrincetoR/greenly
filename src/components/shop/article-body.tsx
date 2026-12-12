import { articleBodyHtml } from '@/lib/article-body';
import { sanitizeRichText } from '@/lib/rich-text';

/**
 * เนื้อหาบทความ (HTML จากตัวแก้ไข หรือข้อความล้วนแบบเดิมที่แปลงให้) — กรองด้วย sanitizeRichText ทุกครั้งก่อนแสดง
 * .selectable = คลุมดำคัดลอกได้ (ทั้งเว็บปิดไว้ — พี่ต่อสั่ง) เพราะบทความคือเนื้อหาที่คนอยากคัดไปอ้างอิง
 */
export function ArticleBody({ body }: { body: string }) {
  return <div className="rich-text article-text selectable text-[15px] leading-8" dangerouslySetInnerHTML={{ __html: sanitizeRichText(articleBodyHtml(body)) }} />;
}
