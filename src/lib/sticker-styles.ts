import type { StampCorner, StickerStyle } from './types';

export type { StickerStyle };

/**
 * แบบสติกเกอร์ในหน้าออกแบบ (พี่ต่อ 2026-12-14: ป้ายติดมุมอยากได้หลายแนว ไม่ใช่เว้นขอบเสมอ — ริบบิ้นติดขอบ ตรา แบรนด์)
 * อยู่ในช่อง "รูปแบบสติ๊กเกอร์" ช่องเดียว ฟอร์มจึงไม่ขยับเมื่อเปลี่ยนแบบ
 * ใช้ร่วมกัน: ตัวเลือก/ตำแหน่ง/ขนาดในหน้าออกแบบ · ภาพตัวอย่าง (canvas) · คำสั่ง AI · ค่าที่ส่งไปฟอร์มเพิ่มสติกเกอร์ — แก้ที่เดียว
 */

export interface StickerStyleSpec {
  label: string;
  /** ขนาดภาพที่ AI ต้องสร้าง/ที่ canvas วาด (px) รวมขอบโปร่งใส `pad` */
  width: number;
  height: number;
  /** จำนวนช่อง/บรรทัดที่คั่นด้วย / ได้ */
  lines: number;
  /** ข้อความตัวอย่างที่ใส่ไว้ให้ก่อน — เห็นว่าใช้จริงประมาณไหน · ลบแล้วเห็น placeholder (พี่ต่อ 2026-12-14) */
  text: string;
  /** ตำแหน่งที่ใช้ได้ — ปุ่มที่ไม่อยู่ในนี้ปิดไว้ (ไม่ซ่อน ให้ปุ่มอยู่ที่เดิมทุกแบบ) */
  corners: StampCorner[];
  corner: StampCorner;
  /**
   * ขอบโปร่งใสในภาพ (px) — ระยะห่างจากขอบรูปสินค้ามาจากภาพเอง ระบบวางสติกเกอร์ชิดขอบเสมอ (พี่ต่อ 2026-12-14)
   * ป้าย/ตรา/ข้อความ = 1/8 ของความกว้างภาพทุกด้าน (ขนาด 24% → ห่างขอบรูปสินค้า 3%) · ริบบิ้น/ป้ายราคา/คูปอง/แถบ = 0 ชนขอบ
   */
  pad: number;
  /** ขอบโปร่งใสซ้าย-ขวาเพิ่มจาก `pad` (px) — ริบบิ้นห้อยยังชนขอบบน/ล่าง แต่ไม่ชิดขอบข้าง (พี่ต่อ 2026-12-14) */
  side?: number;
  /** ขนาด 3 ระดับ (% ความกว้างรูป ต้องอยู่ใน STAMP_SIZES) · `size` = ค่าเริ่มต้น */
  sizes: [number, number, number];
  size: number;
}

const ALL: StampCorner[] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const CORNERS4: StampCorner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

export const STICKER_STYLES: Record<StickerStyle, StickerStyleSpec> = {
  strip: { label: 'แถบเต็มความกว้าง', width: 1200, height: 176, pad: 0, text: '12.12 / ส่งฟรี / ส่วนลด', lines: 3, corners: ['top-full', 'bottom-full'], corner: 'bottom-full', sizes: [24, 24, 24], size: 24 },
  // ป้ายเห็นจริง 3/4 ของความกว้างภาพ (ขอบโปร่งใสข้างละ 1/8) — 24% = ตัวป้าย 18% ของรูป ห่างขอบ 3% (พี่ต่อ 2026-12-14 ป้าย 24% เดิมใหญ่ไป ให้เริ่มที่ป้าย 18)
  // เหรียญรางวัล = วงกลม + ริบบิ้น 2 แฉกห้อยใต้วง (พี่ต่อ 2026-12-14 แทนป้ายมุมมน) — ภาพสูงกว่ากว้างเพราะมีหางริบบิ้น
  rosette: { label: 'เหรียญรางวัล', width: 480, height: 570, pad: 60, text: 'ขายดี / อันดับ 1', lines: 2, corners: ALL, corner: 'top-right', sizes: [18, 24, 30], size: 24 },
  seal: { label: 'ตรารับรองวงกลม', width: 480, height: 480, pad: 60, text: 'ของแท้ / 100%', lines: 2, corners: ALL, corner: 'top-right', sizes: [18, 24, 30], size: 24 },
  // แถบเฉียงต้องชนสองขอบของมุม — มุมกลางไม่มี · ตัวหนังสือบนแถบเล็ก จึงเริ่มที่ใหญ่
  'corner-ribbon': { label: 'ริบบิ้นเฉียงมุม', width: 400, height: 400, pad: 0, text: 'ใหม่', lines: 1, corners: CORNERS4, corner: 'top-left', sizes: [24, 30, 40], size: 30 },
  // ห้อยจากขอบบน (หรือตั้งจากขอบล่าง) แบบริบบิ้นรางวัล/ที่คั่นหนังสือ · ตัวริบบิ้นกว้าง 240 เว้นขอบโปร่งใสข้างละ 50 ไม่ชิดขอบข้างของรูป
  // (พี่ต่อ 2026-12-14) ขนาดรวมขอบแล้ว — 18% = ตัวริบบิ้น ~12.7% ห่างขอบข้าง ~2.6%
  'hang-ribbon': { label: 'ริบบิ้นห้อย 3 ดาว', width: 340, height: 400, pad: 0, side: 50, text: 'ขายดี / No.1', lines: 2, corners: ALL, corner: 'top-right', sizes: [18, 24, 30], size: 24 },
  // ติดขอบซ้ายหรือขวา (พี่ต่อ 2026-12-14 ป้ายติดขอบแบบลูกศรเปล่าธรรมดาไป → แยกเป็น 2 แบบ) — มุมกลางไม่มี
  'price-tag': { label: 'ป้ายราคา', width: 480, height: 160, pad: 0, text: 'ลด 50%', lines: 1, corners: CORNERS4, corner: 'top-left', sizes: [18, 24, 30], size: 24 },
  coupon: { label: 'คูปอง', width: 480, height: 160, pad: 0, text: 'ลด / 50%', lines: 2, corners: CORNERS4, corner: 'top-left', sizes: [18, 24, 30], size: 24 },
  // มือยกนิ้วโป้ง + ข้อความใต้มือ ไม่มีวงกลม (พี่ต่อ 2026-12-14 ป้ายสินค้าแนะนำ) — มือสื่อความหมายเองแม้ตัวหนังสือเล็กบนมือถือ
  thumb: { label: 'ยกนิ้วโป้ง', width: 480, height: 480, pad: 60, text: 'แนะนำ', lines: 1, corners: ALL, corner: 'bottom-left', sizes: [18, 24, 30], size: 24 },
  // ตัวหนังสือล้วนไม่มีพื้น (พี่ต่อ 2026-12-14 เปลี่ยนจากตราแบรนด์)
  plain: { label: 'ข้อความ', width: 640, height: 460, pad: 80, text: 'ส่งฟรี / ทั่วประเทศ', lines: 2, corners: ALL, corner: 'bottom-right', sizes: [24, 30, 40], size: 30 },
};

export const STICKER_STYLE_OPTIONS = (Object.keys(STICKER_STYLES) as StickerStyle[]).map((value) => ({ value, label: STICKER_STYLES[value].label }));

export const isStickerStyle = (v: string): v is StickerStyle => v in STICKER_STYLES;

/** ตำแหน่งเป็นคำไทยสำหรับคำสั่ง AI — ด้านแนวตั้ง/แนวนอนแยกกัน (ริบบิ้นต้องรู้ว่าชนขอบไหน) */
export function cornerSides(corner: StampCorner): { v: 'บน' | 'ล่าง'; h: 'ซ้าย' | 'กลาง' | 'ขวา' | 'เต็ม' } {
  const [v, h] = corner.split('-');
  return { v: v === 'top' ? 'บน' : 'ล่าง', h: h === 'left' ? 'ซ้าย' : h === 'right' ? 'ขวา' : h === 'center' ? 'กลาง' : 'เต็ม' };
}
