'use server';

import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { put } from '@vercel/blob';
import { requirePermission } from '@/lib/auth/session';
import { env } from '@/lib/env';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export type UploadResult = { ok: true; path: string } | { ok: false; error: string };

/**
 * รับไฟล์รูปจาก ImageUploader — ในเครื่องเขียนลง public/uploads/ · บน Vercel (มี BLOB_READ_WRITE_TOKEN) อัปขึ้น Vercel Blob แล้วคืน URL เต็ม
 * (filesystem ของ Vercel เขียนไม่ได้) · ชื่อไฟล์สุ่มใหม่เสมอ ไม่ใช้ชื่อเดิมจากเครื่องผู้ใช้ กัน path traversal และชื่อชนกัน
 */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  await requirePermission('catalog.manage');
  const file = formData.get('file');
  if (!(file instanceof File)) return { ok: false, error: 'ไม่พบไฟล์' };
  const ext = ALLOWED[file.type];
  if (!ext) return { ok: false, error: 'รองรับเฉพาะ JPG, PNG, WebP, GIF' };
  if (file.size > MAX_BYTES) return { ok: false, error: 'ไฟล์ใหญ่เกิน 5 MB' };

  const name = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}.${ext}`;
  const token = env().BLOB_READ_WRITE_TOKEN;
  if (token) {
    const blob = await put(`uploads/${name}`, file, { access: 'public', contentType: file.type, token });
    return { ok: true, path: blob.url };
  }
  // Vercel/production เขียนไฟล์ในโปรเจกต์ไม่ได้ (EROFS) — บอกให้ชัดแทน error ลึกลับ
  if (process.env.NODE_ENV === 'production') return { ok: false, error: 'ยังไม่ได้ตั้งค่าที่เก็บรูป (BLOB_READ_WRITE_TOKEN) — ติดต่อผู้ดูแลระบบ' };
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { ok: true, path: `/uploads/${name}` };
}
