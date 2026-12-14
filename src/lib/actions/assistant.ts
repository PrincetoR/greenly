'use server';

import { requireSession } from '@/lib/auth/session';
import { countProductCards, listProductCards } from '@/lib/db/products';
import { isUploadedImage } from '@/lib/validation/common';

/** สินค้าที่เลือกใส่ภาพโฆษณา — ใช้แค่รูปแรกที่อัปโหลดไว้ (ไม่มีรูป = ไม่แสดงในผลค้น) */
export interface AdCandidate {
  id: string;
  name: string;
  sku: string;
  image: string;
}

const PAGE = 20;

const cleanId = (v: unknown) => (typeof v === 'string' && v.length <= 64 ? v : '');
const cleanText = (v: unknown) => String(v ?? '').slice(0, 100);
const toCandidate = (p: { id: string; name: string; sku: string; images: string[] }): AdCandidate | null => {
  const image = p.images.find(isUploadedImage);
  return image ? { id: p.id, name: p.name, sku: p.sku, image } : null;
};
const pick = (rows: Parameters<typeof toCandidate>[0][]) => rows.map(toCandidate).filter((c): c is AdCandidate => c !== null);

/** ค้นสินค้าที่เปิดขาย ทีละ 20 ตัว (ใหม่สุดก่อน) · categoryId ว่าง = ทุกหมวด — แบบการ์ดเพิ่มสินค้าของสติกเกอร์ */
export async function searchAdProducts(q: string, categoryId = '', offset = 0): Promise<{ items: AdCandidate[]; total: number; more: boolean; next: number }> {
  await requireSession();
  const query = { q: cleanText(q), categoryId: cleanId(categoryId) || undefined };
  const start = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  const [rows, total] = await Promise.all([listProductCards({ ...query, limit: PAGE, offset: start }), countProductCards(query)]);
  // next = ตำแหน่งถัดไปใน DB (สินค้าไม่มีรูปถูกข้ามในผล จึงนับจากแถวจริง)
  return { items: pick(rows), total, more: start + rows.length < total, next: start + rows.length };
}
