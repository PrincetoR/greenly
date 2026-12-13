import type { StampCorner } from './types';

/**
 * แบบสติกเกอร์ในหน้าออกแบบ (พี่ต่อ 2026-12-14: ป้ายติดมุมอยากได้หลายแนว ไม่ใช่เว้นขอบเสมอ — ริบบิ้นติดขอบ ตรา แบรนด์)
 * อยู่ในช่อง "รูปแบบสติ๊กเกอร์" ช่องเดียว ฟอร์มจึงไม่ขยับเมื่อเปลี่ยนแบบ
 * ใช้ร่วมกัน: ตัวเลือก/ตำแหน่ง/ขนาดในหน้าออกแบบ · ภาพตัวอย่าง (canvas) · คำสั่ง AI · ค่าที่ส่งไปฟอร์มเพิ่มสติกเกอร์ — แก้ที่เดียว
 */
export type StickerStyle = 'strip' | 'round' | 'seal' | 'corner-ribbon' | 'hang-ribbon' | 'edge-tag' | 'brand';

export interface StickerStyleSpec {
  label: string;
  /** ขนาดภาพที่ AI ต้องสร้าง/ที่ canvas วาด (px) รวมขอบโปร่งใส `pad` */
  width: number;
  height: number;
  /** จำนวนช่อง/บรรทัดที่คั่นด้วย / ได้ */
  lines: number;
  /** ตำแหน่งที่ใช้ได้ — ปุ่มที่ไม่อยู่ในนี้ปิดไว้ (ไม่ซ่อน ให้ปุ่มอยู่ที่เดิมทุกแบบ) */
  corners: StampCorner[];
  corner: StampCorner;
  /**
   * ขอบโปร่งใสในภาพ (px) — ระยะห่างจากขอบรูปสินค้ามาจากภาพเอง ระบบวางสติกเกอร์ชิดขอบเสมอ (พี่ต่อ 2026-12-14)
   * ป้าย/ตรา/แบรนด์ = 1/8 ของความกว้างภาพทุกด้าน (ขนาด 24% → ห่างขอบรูปสินค้า 3%) · ริบบิ้น/ป้ายติดขอบ/แถบ = 0 ชนขอบ
   */
  pad: number;
  /** ขนาด 3 ระดับ (% ความกว้างรูป ต้องอยู่ใน STAMP_SIZES) · `size` = ค่าเริ่มต้น */
  sizes: [number, number, number];
  size: number;
}

const ALL: StampCorner[] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const CORNERS4: StampCorner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

export const STICKER_STYLES: Record<StickerStyle, StickerStyleSpec> = {
  strip: { label: 'แถบเต็มความกว้าง', width: 1200, height: 176, pad: 0, lines: 3, corners: ['top-full', 'bottom-full'], corner: 'bottom-full', sizes: [24, 24, 24], size: 24 },
  // ป้ายเห็นจริง 3/4 ของภาพ (ขอบโปร่งใสข้างละ 1/8) — 24% = ตัวป้าย 18% ของรูป ห่างขอบ 3% (พี่ต่อ 2026-12-14 ป้าย 24% เดิมใหญ่ไป ให้เริ่มที่ป้าย 18)
  round: { label: 'ป้ายมุมมน', width: 480, height: 480, pad: 60, lines: 2, corners: ALL, corner: 'bottom-right', sizes: [18, 24, 30], size: 24 },
  seal: { label: 'ตรารับรองวงกลม', width: 480, height: 480, pad: 60, lines: 2, corners: ALL, corner: 'top-right', sizes: [18, 24, 30], size: 24 },
  // แถบเฉียงต้องชนสองขอบของมุม — มุมกลางไม่มี · ตัวหนังสือบนแถบเล็ก จึงเริ่มที่ใหญ่
  'corner-ribbon': { label: 'ริบบิ้นเฉียงมุม', width: 400, height: 400, pad: 0, lines: 1, corners: CORNERS4, corner: 'top-left', sizes: [24, 30, 40], size: 30 },
  // ห้อยจากขอบบน (หรือตั้งจากขอบล่าง) แบบริบบิ้นรางวัล/ที่คั่นหนังสือ
  'hang-ribbon': { label: 'ริบบิ้นห้อย (แบบรางวัล)', width: 240, height: 400, pad: 0, lines: 2, corners: ALL, corner: 'top-right', sizes: [14, 18, 24], size: 18 },
  // ติดขอบซ้ายหรือขวา ปลายแหลมชี้เข้ากลางรูป — มุมกลางไม่มี
  'edge-tag': { label: 'ป้ายติดขอบ', width: 480, height: 160, pad: 0, lines: 1, corners: CORNERS4, corner: 'top-left', sizes: [18, 24, 30], size: 24 },
  brand: { label: 'ตราแบรนด์ (ตัวอักษรล้วน)', width: 640, height: 360, pad: 80, lines: 2, corners: ALL, corner: 'bottom-right', sizes: [24, 30, 40], size: 30 },
};

export const STICKER_STYLE_OPTIONS = (Object.keys(STICKER_STYLES) as StickerStyle[]).map((value) => ({ value, label: STICKER_STYLES[value].label }));

export const isStickerStyle = (v: string): v is StickerStyle => v in STICKER_STYLES;

/** ตำแหน่งเป็นคำไทยสำหรับคำสั่ง AI — ด้านแนวตั้ง/แนวนอนแยกกัน (ริบบิ้นต้องรู้ว่าชนขอบไหน) */
export function cornerSides(corner: StampCorner): { v: 'บน' | 'ล่าง'; h: 'ซ้าย' | 'กลาง' | 'ขวา' | 'เต็ม' } {
  const [v, h] = corner.split('-');
  return { v: v === 'top' ? 'บน' : 'ล่าง', h: h === 'left' ? 'ซ้าย' : h === 'right' ? 'ขวา' : h === 'center' ? 'กลาง' : 'เต็ม' };
}
