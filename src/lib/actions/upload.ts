'use server';

import { requirePermission } from '@/lib/auth/session';
import { IMAGE_EXT, MAX_IMAGE_BYTES, storeImage, type StoreResult } from '@/lib/image-store';

export type UploadResult = StoreResult;

/** รับไฟล์รูปจาก ImageUploader / ตัวแก้ไขรายละเอียด — การเก็บจริงอยู่ที่ storeImage (ในเครื่อง public/uploads · Vercel = Blob) */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  await requirePermission('catalog.manage');
  const file = formData.get('file');
  if (!(file instanceof File)) return { ok: false, error: 'ไม่พบไฟล์' };
  if (!IMAGE_EXT[file.type]) return { ok: false, error: 'รองรับเฉพาะ JPG, PNG, WebP, GIF' };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: 'ไฟล์ใหญ่เกิน 5 MB' };
  return storeImage(new Uint8Array(await file.arrayBuffer()), file.type);
}
