import { stickerBlocks, stickerPalette, stickerSegments, type StickerBlock } from './assistant';
import { isStickerStyle } from './sticker-styles';
import { MEDIA_COLOR_TOKENS, type MediaKey, type MediaTone, type ThemeColors } from './theme';
import { stampsForProduct, withoutOverlaps, type StampGroupMembers } from './stamps';
import type { Stamp, StickerDesign, StickerStyle } from './types';

/**
 * สติกเกอร์ "ออกแบบในระบบ" (พี่ต่อ 2026-12-14) — เก็บแค่ รูปทรง + ข้อความ + โทนสี แล้ววาดสดเป็น SVG ทุกที่ (การ์ด แกลเลอรี หลังบ้าน)
 * เปลี่ยนสีเว็บแล้วสติกเกอร์ตาม · ข้อความเปลี่ยนต่อสินค้าได้ (`{อันดับ}`) — ไม่ต้องอัปโหลดรูปทีละแบบ
 * pure: ใช้ได้ทั้ง server และ client
 */
export const RANK_TOKEN = '{อันดับ}';

export interface StickerArt {
  style: StickerStyle;
  /** แถบ = สีรายช่อง · แบบอื่นใช้แค่ข้อความของแต่ละบรรทัด */
  blocks: StickerBlock[];
  main: MediaTone;
  /** ข้อความบนสติกเกอร์สำหรับเครื่องอ่านหน้าจอ (อันดับ = "อันดับ 3") */
  text: string;
}

export const isMediaKey = (v: string): v is MediaKey => MEDIA_COLOR_TOKENS.some((t) => t.key === v);

/** ข้อความมี `{อันดับ}` = ใช้ได้เฉพาะสินค้าที่ติดอันดับขายดี */
export const needsRank = (d: StickerDesign | null | undefined) => Boolean(d?.text.includes(RANK_TOKEN));

/** แปลงแบบที่เก็บไว้เป็นของที่วาดได้ · ต้องใช้อันดับแต่สินค้าไม่ติดอันดับ = null (ไม่แสดง) */
export function stickerArt(design: StickerDesign, theme: ThemeColors, rank?: number): StickerArt | null {
  if (!isStickerStyle(design.style)) return null;
  if (needsRank(design) && !rank) return null;
  const text = design.text.split(RANK_TOKEN).join(String(rank ?? ''));
  const tone = isMediaKey(design.tone) ? design.tone : 'media-sakura';
  const segments = stickerSegments(text, design.style);
  return { style: design.style, blocks: stickerBlocks(theme, tone, segments), main: stickerPalette(theme, tone).main, text: needsRank(design) ? `อันดับ ${rank}` : segments.join(' ') };
}

/**
 * มือยกนิ้วโป้งของแบบ `thumb` (รูปจาก lucide thumbs-up แต่ระบายทึบ) — กรอบ 24 × 24 ตัวมืออยู่ราว x 2–22 · y 2–22
 * ไม่มีวงกลมรอง (พี่ต่อ 2026-12-14) จึงแยกมือกับข้อมือเป็น 2 ชิ้น เว้นช่องโปร่งใสระหว่างกัน (แทนเส้นสีพื้น)
 * ใช้ทั้ง canvas และ SVG ให้หน้าตาเดียวกัน
 */
export const THUMB_GLYPH = {
  hand: 'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H7.75V9.7L8.55 8.89L12 2a3.13 3.13 0 0 1 3 3.88Z',
  cuff: 'M6.25 10H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2.25Z',
  cx: 11.9,
  cy: 12,
  size: 20,
};

/** ตำแหน่งในกรอบกลาง W × H ของแบบ `thumb` — มือเต็มด้านบน ข้อความใต้มือ */
export function thumbLayout(W: number, H: number) {
  const scale = (W * 0.62) / THUMB_GLYPH.size;
  return { scale, gx: W / 2 - THUMB_GLYPH.cx * scale, gy: H * 0.36 - THUMB_GLYPH.cy * scale, textY: H * 0.83, textW: W * 0.86, textH: H * 0.24 };
}

/** สี #rrggbb ผสมขาว `t` (0–1) — กลีบจีบสีอ่อนของเหรียญรางวัล · รูปแบบอื่นคืน null */
export function mixWhite(hex: string, t: number): string | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * (1 - t) + 255 * t).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/** สติกเกอร์ที่พร้อมวาด — แบบออกแบบในระบบมี `art` (ข้อความ/สีคิดแล้วต่อสินค้า) · แบบรูปใช้ `image` */
export type ShownStamp = Stamp & { art?: StickerArt };

/**
 * สติกเกอร์ของสินค้าหนึ่งตัวพร้อมวาด — แบบที่ต้องใช้อันดับแต่สินค้าไม่ติดอันดับถูกตัดออก
 * ตัวที่ทับกันเหลือตัวลำดับบนสุด (คัดหลังตัดตัวที่วาดไม่ได้ — ตัวที่ไม่ขึ้นไม่ไปบังตัวลำดับถัดไป)
 */
export function resolveStamps(product: Parameters<typeof stampsForProduct>[0], all: Stamp[], theme: ThemeColors, members: StampGroupMembers): ShownStamp[] {
  const drawable = stampsForProduct(product, all, members).flatMap((s): ShownStamp[] => {
    if (!s.design) return s.image ? [s] : [];
    const art = stickerArt(s.design, theme, members.bestsellerRank.get(product.id));
    return art ? [{ ...s, art }] : [];
  });
  return withoutOverlaps(drawable);
}

/** สติกเกอร์อยู่มุมขวาบน/แถบบน = ทับตำแหน่ง chip โปรบนการ์ด → การ์ดนั้นไม่แสดง chip (ราคาโปรยังขึ้นที่แถวราคา — พี่ต่อ 2026-12-14) */
export const coversPromoChip = (stamps: Pick<Stamp, 'corner'>[]) => stamps.some((s) => s.corner === 'top-right' || s.corner === 'top-full');
