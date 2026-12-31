'use server';

import { requirePermission } from '@/lib/auth/session';
import { IMAGE_EXT, storeImage, type StoreResult } from '@/lib/image-store';
import { IMAGE_KINDS, type ImageKind } from '@/lib/image-optimize';

export type UploadResult = StoreResult;

/** รับไฟล์รูปจาก ImageUploader / ตัวแก้ไขรายละเอียด — การเก็บจริงอยู่ที่ storeImage (ในเครื่อง public/uploads · Vercel = Blob) */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  await requirePermission('catalog.manage');
  const file = formData.get('file');
  if (!(file instanceof File)) return { ok: false, error: 'ไม่พบไฟล์' };
  if (!IMAGE_EXT[file.type]) return { ok: false, error: 'รองรับเฉพาะ JPG, PNG, WebP, GIF' };
  // สติกเกอร์/โลโก้/ไอคอนย่อต่างจากรูปถ่าย (ดู image-optimize) · ค่าที่ไม่รู้จัก = รูปถ่าย
  const raw = String(formData.get('kind') ?? '');
  const kind: ImageKind = (IMAGE_KINDS as string[]).includes(raw) ? (raw as ImageKind) : 'photo';
  return storeImage(new Uint8Array(await file.arrayBuffer()), file.type, kind);
}
