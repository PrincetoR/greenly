import type { ImageKind } from '@/lib/image-optimize';

/**
 * ย่อรูปในเบราว์เซอร์ก่อนส่ง — server action รับได้ 4 MB (Vercel ตัดที่ 4.5 MB) แต่รูปมือถือมัก 3–12 MB
 * · ย่อแค่ให้เล็กพอส่ง (รูปถ่ายเผื่อ 1.5× ของขนาดสุดท้าย ไม่เสียความคม) ฝั่ง server ย่อ/บีบจริงอีกรอบด้วย sharp
 * · ย่อไม่ได้ (เบราว์เซอร์เก่า/ไฟล์แปลก) = ส่งไฟล์เดิม ให้ server ตอบว่าใหญ่เกินเอง
 */
const SEND_SIDE: Record<ImageKind, number> = { photo: 2400, stamp: 1200, logo: 1200, icon: 1024, favicon: 512 };
const SMALL_ENOUGH = 1.5 * 1024 * 1024;

export async function shrinkForUpload(file: File, kind: ImageKind): Promise<File> {
  if (file.type === 'image/gif' || !file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, SEND_SIDE[kind] / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size <= SMALL_ENOUGH) {
      bmp.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.9));
    // Safari บางรุ่นเข้ารหัส webp ไม่ได้ (ได้ png กลับมา) — รูปถ่ายใช้ jpeg แทน สติกเกอร์ต้องคงพื้นโปร่งจึงยอม png
    let blob = await encode('image/webp');
    if (blob?.type !== 'image/webp') blob = await encode(kind === 'photo' ? 'image/jpeg' : 'image/png');
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type.split('/')[1];
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}
