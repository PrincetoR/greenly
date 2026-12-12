import sharp from 'sharp';

/**
 * ย่อ/บีบรูปก่อนเก็บ (พี่ต่อ 2026-12-13) — เดิมเก็บไฟล์ตามที่อัปมา รูปมือถือ 3–5 MB ทำให้หน้าสินค้า/แบนเนอร์/บทความโหลดทั้งไฟล์
 * · photo = ด้านยาวไม่เกิน 1600 (แบนเนอร์ 1600×800 พอดี · หน้าสินค้าจอ retina ยังคม) · stamp = 1200 (แบบแถบกว้างเต็มแกลเลอรีหน้าสินค้า ~540px บนจอ 2x — แนะนำ 1200×176 · สติกเกอร์มุมแนะนำ 400 ไม่โดนย่อ)
 * · ใช้ร่วมกันทั้ง server action (ไม่มี 'server-only' เพราะสคริปต์นำเข้า Giffarine ใช้ด้วย)
 */
export type ImageKind = 'photo' | 'stamp';
export const MAX_SIDE: Record<ImageKind, number> = { photo: 1600, stamp: 1200 };

export type Optimized = { bytes: Uint8Array; contentType: string };

export async function optimizeImage(bytes: Uint8Array, contentType: string, kind: ImageKind = 'photo'): Promise<Optimized> {
  // GIF อาจเป็นภาพเคลื่อนไหว — แปลงแล้วเหลือเฟรมเดียว จึงเก็บตามเดิม
  if (contentType === 'image/gif') return { bytes, contentType };
  const max = MAX_SIDE[kind];
  // อ่านไม่ได้ = throw (ชนิดไฟล์จากเบราว์เซอร์เชื่อไม่ได้ — ตรงนี้คือด่านตรวจว่าเป็นรูปจริง)
  const meta = await sharp(bytes, { failOn: 'error' }).metadata();
  const side = Math.max(meta.width ?? 0, meta.height ?? 0);
  const out = await sharp(bytes, { failOn: 'error' })
    .rotate() // หมุนตาม EXIF ของกล้องมือถือ แล้วทิ้ง EXIF (รวมพิกัด GPS) ไปพร้อมกัน
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: kind === 'stamp' ? 90 : 80, alphaQuality: 100, effort: 4 })
    .toBuffer();
  // ไฟล์เล็กอยู่แล้ว (ขนาดไม่เกินและไม่ต้องหมุน) แปลงแล้วใหญ่กว่า = เก็บของเดิม
  const untouched = side <= max && (meta.orientation ?? 1) === 1 && meta.exif == null;
  if (untouched && out.byteLength >= bytes.byteLength) return { bytes, contentType };
  return { bytes: new Uint8Array(out), contentType: 'image/webp' };
}
