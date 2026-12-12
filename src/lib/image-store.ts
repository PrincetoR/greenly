import 'server-only';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { put } from '@vercel/blob';
import { env } from '@/lib/env';
import { optimizeImage, type ImageKind } from '@/lib/image-optimize';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
// ขนาดไฟล์ก่อนย่อ — ที่อัปจากหลังบ้านโดนเพดาน server action 4 MB ก่อนอยู่แล้ว (เบราว์เซอร์ย่อให้ก่อนส่ง) · ตัวนี้กันรูปจาก Giffarine/สคริปต์
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export type StoreResult = { ok: true; path: string } | { ok: false; error: string };

/**
 * เก็บรูปที่เดียวทั้งระบบ (อัปโหลดจากเครื่อง + ดึงจาก Giffarine) — ในเครื่องเขียนลง public/uploads/ · บน Vercel (มี BLOB_READ_WRITE_TOKEN)
 * อัปขึ้น Vercel Blob แล้วคืน URL เต็ม (filesystem ของ Vercel เขียนไม่ได้) · ชื่อไฟล์สุ่มใหม่เสมอ กัน path traversal และชื่อชนกัน
 * ผู้เรียกต้องตรวจสิทธิ์และชนิด/ขนาดไฟล์มาก่อน · ทุกรูปผ่าน optimizeImage (ย่อ + webp) ก่อนเก็บ
 */
export async function storeImage(input: Uint8Array, inputType: string, kind: ImageKind = 'photo'): Promise<StoreResult> {
  if (!IMAGE_EXT[inputType]) return { ok: false, error: 'รองรับเฉพาะ JPG, PNG, WebP, GIF' };
  if (input.byteLength > MAX_IMAGE_BYTES) return { ok: false, error: 'ไฟล์ใหญ่เกิน 10 MB' };
  let bytes: Uint8Array;
  let contentType: string;
  try {
    ({ bytes, contentType } = await optimizeImage(input, inputType, kind));
  } catch {
    return { ok: false, error: 'อ่านไฟล์รูปไม่ได้ — ไฟล์อาจเสีย ลองบันทึกเป็น JPG/PNG ใหม่' };
  }
  const ext = IMAGE_EXT[contentType];
  const name = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}.${ext}`;
  const token = env().BLOB_READ_WRITE_TOKEN;
  if (token) {
    const blob = await put(`uploads/${name}`, Buffer.from(bytes), { access: 'public', contentType, token });
    return { ok: true, path: blob.url };
  }
  // Vercel/production เขียนไฟล์ในโปรเจกต์ไม่ได้ (EROFS) — บอกให้ชัดแทน error ลึกลับ
  if (process.env.NODE_ENV === 'production') return { ok: false, error: 'ยังไม่ได้ตั้งค่าที่เก็บรูป (BLOB_READ_WRITE_TOKEN) — ติดต่อผู้ดูแลระบบ' };
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return { ok: true, path: `/uploads/${name}` };
}
