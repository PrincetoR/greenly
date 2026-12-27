import { MEDIA_COLOR_TOKENS, type MediaKey } from '@/lib/theme';

/**
 * เนื้อหาที่ลูกค้าเขียนเอง (รีวิว · บทความ — พี่ต่อ 2026-12-27) — pure ใช้ทั้ง action และหน้าร้าน
 */

export const MAX_REVIEW_IMAGES = 5;
export const MAX_REVIEW_TEXT = 1000;

const MARKER = /<div data-product="[\w-]{1,64}"[^>]*><\/div>/g;

function escapeAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * เนื้อหาบทความลูกค้า: ลูกค้าเพิ่ม/ลด/ย้ายสินค้าไม่ได้ — ทิ้งตัวอ้างอิงที่ส่งมาทั้งหมดแล้ววางสินค้าที่ซื้อเป็นบรรทัดแรก
 * (บรรทัดแรก = ลอยขวาระดับหัวข้อ แบบบทความมัทฉะ) · รับ HTML ที่ผ่าน sanitizeRichText แล้ว
 */
export function customerArticleBody(html: string, product: { id: string; name: string }): string {
  return `<div data-product="${product.id}" data-name="${escapeAttr(product.name)}"></div>${html.replace(MARKER, '')}`;
}

/** เนื้อหาที่ไม่มีตัวอ้างอิงสินค้า (เปิดแก้ในตัวแก้ไขของลูกค้า — สินค้าแสดงแยกเป็นการ์ดที่แก้ไม่ได้) */
export function withoutProductMarkers(html: string): string {
  return html.replace(MARKER, '');
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/** สรุปสั้นจากเนื้อหา (การ์ดบทความ/description) — ลูกค้าไม่ต้องกรอกช่องสรุปเอง */
export function excerptFrom(html: string, max = 140): string {
  const text = html
    .replace(/<\/(p|div|h2|li)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k: string) => ENTITIES[k])
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * ชื่อผู้รีวิว/ผู้เขียนที่แสดงหน้าร้าน: ชื่อจริง + อักษรตัวแรกของนามสกุล ("สมหญิง รักดี" → "สมหญิง ร.") ไม่โชว์นามสกุลเต็ม
 * อักษรตัวแรก = พยัญชนะ/ตัวอักษรตัวแรก (ข้ามสระหน้า เ แ โ ใ ไ — "เจริญ" → "จ.")
 */
export function displayName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ลูกค้า';
  const first = parts[0].slice(0, 30);
  const initial = parts[1]?.match(/[ก-ฮA-Za-z0-9]/)?.[0];
  return initial ? `${first} ${initial}.` : first;
}

/** โทนสีภาพปกเลือกให้เองตามหมวดสินค้า (สีสื่อโฆษณา `use` ระบุหมวด) — ไม่มีหมวดที่ตรง = ฟ้าอควา */
export function coverToneFor(categoryName: string | null | undefined): MediaKey {
  const name = categoryName?.trim();
  if (!name) return 'media-aqua';
  const hit = MEDIA_COLOR_TOKENS.find((t) => t.use.split(' · ').includes(name));
  return hit?.key ?? 'media-aqua';
}
