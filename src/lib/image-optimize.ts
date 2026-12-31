import sharp from 'sharp';

/**
 * ย่อ/บีบรูปก่อนเก็บ (พี่ต่อ 2026-12-13) — เดิมเก็บไฟล์ตามที่อัปมา รูปมือถือ 3–5 MB ทำให้หน้าสินค้า/แบนเนอร์/บทความโหลดทั้งไฟล์
 * · photo = ด้านยาวไม่เกิน 1600 (แบนเนอร์ 1600×800 พอดี · หน้าสินค้าจอ retina ยังคม) · stamp = 1200 (แบบแถบกว้างเต็มแกลเลอรีหน้าสินค้า ~540px บนจอ 2x — แนะนำ 1200×176 · สติกเกอร์มุมแนะนำ 400 ไม่โดนย่อ)
 * · logo = โลโก้ร้าน คงพื้นโปร่งแบบ stamp · icon = ไอคอนแอป PNG จัตุรัส 512 พื้นขาว (iPhone ทำพื้นโปร่งเป็นสีดำ) · favicon = PNG จัตุรัส 64 คงพื้นโปร่ง
 *   (ไอคอนเป็น PNG เพราะ apple-touch-icon/manifest บางเครื่องไม่รับ webp — พี่ต่อ 2026-12-31)
 * · ใช้ร่วมกันทั้ง server action (ไม่มี 'server-only' เพราะสคริปต์นำเข้า Giffarine ใช้ด้วย)
 */
export type ImageKind = 'photo' | 'stamp' | 'logo' | 'icon' | 'favicon';
export const MAX_SIDE: Record<ImageKind, number> = { photo: 1600, stamp: 1200, logo: 1200, icon: 512, favicon: 64 };
export const IMAGE_KINDS = Object.keys(MAX_SIDE) as ImageKind[];

export type Optimized = { bytes: Uint8Array; contentType: string };

export async function optimizeImage(bytes: Uint8Array, contentType: string, kind: ImageKind = 'photo'): Promise<Optimized> {
  // GIF อาจเป็นภาพเคลื่อนไหว — แปลงแล้วเหลือเฟรมเดียว จึงเก็บตามเดิม
  if (contentType === 'image/gif') return { bytes, contentType };
  const max = MAX_SIDE[kind];
  // อ่านไม่ได้ = throw (ชนิดไฟล์จากเบราว์เซอร์เชื่อไม่ได้ — ตรงนี้คือด่านตรวจว่าเป็นรูปจริง)
  const meta = await sharp(bytes, { failOn: 'error' }).metadata();
  if (kind === 'icon' || kind === 'favicon') {
    // ไอคอนต้องจัตุรัสพอดี — รูปไม่จัตุรัสวางกลางไม่ครอป (ขยายรูปเล็กด้วย ไอคอนต้องได้ขนาดตามที่ประกาศ)
    const clear = { r: 255, g: 255, b: 255, alpha: kind === 'icon' ? 1 : 0 };
    let img = sharp(bytes, { failOn: 'error' }).rotate().resize({ width: max, height: max, fit: 'contain', background: clear });
    if (kind === 'icon') img = img.flatten({ background: '#ffffff' });
    return { bytes: new Uint8Array(await img.png({ compressionLevel: 9 }).toBuffer()), contentType: 'image/png' };
  }
  const side = Math.max(meta.width ?? 0, meta.height ?? 0);
  const out = await sharp(bytes, { failOn: 'error' })
    .rotate() // หมุนตาม EXIF ของกล้องมือถือ แล้วทิ้ง EXIF (รวมพิกัด GPS) ไปพร้อมกัน
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: kind === 'photo' ? 80 : 90, alphaQuality: 100, effort: 4 })
    .toBuffer();
  // ไฟล์เล็กอยู่แล้ว (ขนาดไม่เกินและไม่ต้องหมุน) แปลงแล้วใหญ่กว่า = เก็บของเดิม
  const untouched = side <= max && (meta.orientation ?? 1) === 1 && meta.exif == null;
  if (untouched && out.byteLength >= bytes.byteLength) return { bytes, contentType };
  return { bytes: new Uint8Array(out), contentType: 'image/webp' };
}
