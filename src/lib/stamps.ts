import type { Product, Stamp, StampCorner } from '@/lib/types';

/**
 * สติกเกอร์ — pure (ใช้ได้ทั้ง server และ client)
 * สินค้าได้ตราจาก 2 ทาง: ตราที่ตั้ง "ใช้กับทุกสินค้า" และตราที่ติ๊กเลือกในหน้าสินค้า (product.stampIds)
 */
export const STAMP_CORNERS: { value: StampCorner; label: string }[] = [
  // ฟอร์มวางเป็นกริด 4 คอลัมน์ตามลำดับนี้ — แถบขึ้นก่อนซ้าย (พี่ต่อ 2026-12-12)
  { value: 'top-full', label: 'แถบบน' },
  { value: 'top-left', label: 'ซ้ายบน' },
  { value: 'top-center', label: 'กลางบน' },
  { value: 'top-right', label: 'ขวาบน' },
  { value: 'bottom-full', label: 'แถบล่าง' },
  { value: 'bottom-left', label: 'ซ้ายล่าง' },
  { value: 'bottom-center', label: 'กลางล่าง' },
  { value: 'bottom-right', label: 'ขวาล่าง' },
];

/** แถบบน/ล่าง = แถบยาวชิดขอบรูปทั้งแถว (แถบโปรแบบ 12.12 ส่งฟรี ส่วนลด) — ไม่ใช้ขนาด ไม่เว้นขอบ */
export const isFullStamp = (corner: StampCorner) => corner.endsWith('-full');

export const STAMP_IMAGE_SIZES = {
  strip: { width: 1200, height: 176 },
  badge: { width: 400, height: 400 },
} as const;

export const STAMP_SIZES: { value: number; label: string }[] = [
  { value: 10, label: 'เล็กมาก' },
  { value: 14, label: 'เล็ก' },
  { value: 18, label: 'กลาง' },
  { value: 24, label: 'ใหญ่' },
  { value: 30, label: 'ใหญ่มาก' },
  // ริบบิ้นเฉียงมุมกินแค่สามเหลี่ยมมุมภาพ ต้องใหญ่กว่าป้ายอื่นถึงอ่านออก (พี่ต่อ 2026-12-14)
  { value: 40, label: 'ใหญ่พิเศษ' },
];

export const isStampCorner = (v: string): v is StampCorner => STAMP_CORNERS.some((c) => c.value === v);

/**
 * ตำแหน่ง/ขนาดของตราในกรอบรูป — วางชิดขอบรูปเสมอ ระยะห่างขอบมาจากขอบโปร่งใสในภาพ PNG เอง (พี่ต่อ 2026-12-14 เลิกตัวเลือก "ชิดขอบรูป")
 * ป้ายที่ควรลอยห่างขอบ ภาพต้องเว้นขอบมาในตัว (หน้าออกแบบวาด/สั่ง AI ให้แล้ว · โลโก้ Giffarine `-2.png`) · ริบบิ้น/ป้ายราคา/คูปอง/แถบ ชนขอบพอดี
 * เต็มแถว = กว้างเต็ม · กลาง = กึ่งกลางแนวนอน
 */
export function stampStyle(s: Pick<Stamp, 'corner' | 'size'>): React.CSSProperties {
  const [v, h] = s.corner.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right' | 'full'];
  if (h === 'full') return { width: '100%', [v]: 0, left: 0 };
  return h === 'center' ? { width: `${s.size}%`, [v]: 0, left: '50%', transform: 'translateX(-50%)' } : { width: `${s.size}%`, [v]: 0, [h]: 0 };
}

/** ตราที่ต้องขึ้นบนสินค้านี้ (เฉพาะตราที่เปิดใช้) */
export function stampsForProduct(product: Pick<Product, 'stampIds'>, all: Stamp[]): Stamp[] {
  return all.filter((s) => s.active && (s.applyAll || product.stampIds.includes(s.id)));
}
