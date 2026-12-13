import { isFullStamp, STAMP_SIZES } from './stamps';
import type { Stamp } from './types';

/**
 * เลิกเว้นขอบ 3% ตอนวางสติกเกอร์ (พี่ต่อ 2026-12-14) — ระยะห่างขอบรูปต้องมาจากขอบโปร่งใสในภาพเอง
 * โลโก้ Giffarine ชุดเดิมไม่มีขอบในภาพ จึงเปลี่ยนเป็นไฟล์ `-2.png` ที่เว้นขอบ 1/8 ของภาพทุกด้าน (ตัวโลโก้ = 3/4 ของภาพ)
 * แล้วขยายขนาดให้ตัวโลโก้ใหญ่เท่าเดิม (× 4/3 ปัดเข้าขนาดในฟอร์ม) — ขนาดเดิม 24 → 30: ห่างขอบ 3.75% โลโก้ 22.5%
 * ไฟล์ใหม่ใช้ชื่อใหม่เพราะ /seed ถูกแคช 1 วัน · DB ไหนยังชี้ไฟล์เดิมถูกแก้ตอน deploy (`npm run stamps:margin`)
 */
export const PADDED_SEED_STAMPS: Record<string, string> = {
  '/seed/stamp-giffarine-blue.png': '/seed/stamp-giffarine-blue-2.png',
  '/seed/stamp-giffarine-white.png': '/seed/stamp-giffarine-white-2.png',
  '/seed/stamp-giffarine-on-blue.png': '/seed/stamp-giffarine-on-blue-2.png',
  '/seed/stamp-giffarine-on-white.png': '/seed/stamp-giffarine-on-white-2.png',
};

/** ขนาดใหม่ให้ตัวโลโก้เท่าเดิมหลังเพิ่มขอบ — ปัดเข้าขนาดที่เลือกได้ในฟอร์ม (เท่ากันเลือกตัวใหญ่) */
export function paddedSize(size: number): number {
  const want = (size * 4) / 3;
  return STAMP_SIZES.reduce((best, s) => (Math.abs(s.value - want) <= Math.abs(best - want) ? s.value : best), STAMP_SIZES[0].value);
}

/** สติกเกอร์ที่ต้องเปลี่ยน → ค่าใหม่ · ไม่ต้องเปลี่ยน (ไฟล์ใหม่แล้ว/ไม่ใช่ของ seed/แถบเต็ม) = null — รันซ้ำได้ */
export function planStampMargin(s: Pick<Stamp, 'image' | 'corner' | 'size'>): { image: string; size: number } | null {
  const image = PADDED_SEED_STAMPS[s.image];
  if (!image || isFullStamp(s.corner)) return null;
  return { image, size: paddedSize(s.size) };
}
