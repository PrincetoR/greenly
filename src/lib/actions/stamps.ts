'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { createStamp, deleteStamp as dbDeleteStamp, findStamp, reorderStamps as dbReorderStamps, updateStamp } from '@/lib/db/stamps';
import { attachStamp, detachStamp, listProductsWithoutStamp, searchProductsWithoutStamp } from '@/lib/db/products';
import { stampSchema } from '@/lib/validation/catalog';
import { fieldErrors, formValues, type FormState } from '@/lib/validation/common';
import type { StampCorner } from '@/lib/types';
import { storeImage } from '@/lib/image-store';

/** ภาพร่างจากหน้าออกแบบ (canvas) ส่งมาเป็น data URL — เก็บไฟล์ตอนกดเพิ่มเท่านั้น ยกเลิก = ไม่มีไฟล์ค้าง */
const DRAFT_IMAGE = /^data:image\/png;base64,([A-Za-z0-9+/]+=*)$/;

/** สติกเกอร์มีผลกับหน้าร้านทั้งหมด (การ์ด + แกลเลอรี) */
const revalidateAll = () => revalidatePath('/', 'layout');

export async function saveStamp(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const rawImage = String(formData.get('image') ?? '');
  // ร่างจากหน้าออกแบบ: ตรวจช่องอื่นด้วยที่อยู่สมมติก่อน ผ่านแล้วค่อยเก็บรูปจริง (ช่องอื่นผิด = ไม่อัปโหลด)
  const draft = rawImage.length <= 2_000_000 ? DRAFT_IMAGE.exec(rawImage) : null;
  const parsed = stampSchema.safeParse({
    name: formData.get('name'),
    image: draft ? '/uploads/draft.png' : rawImage,
    corner: formData.get('corner'),
    size: formData.get('size'),
    applyAll: formData.get('applyAll'),
    active: formData.get('active'),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };
  const data = { ...parsed.data, corner: parsed.data.corner as StampCorner };
  if (draft) {
    const stored = await storeImage(new Uint8Array(Buffer.from(draft[1], 'base64')), 'image/png', 'stamp');
    if (!stored.ok) return { errors: { image: stored.error }, values: formValues(formData) };
    data.image = stored.path;
  }
  if (id) await updateStamp(id, data);
  else {
    const stamp = await createStamp(data);
    // สินค้าที่เลือกไว้ในการ์ด "สินค้าที่ใช้" ของหน้าเพิ่มสติกเกอร์ (input อยู่นอก <form> ผูกด้วย form="stamp-form") · ใช้กับทุกสินค้า = ไม่เก็บในสินค้า
    const productIds = formData.getAll('productIds').filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, 2000);
    if (!data.applyAll && productIds.length) await attachStamp(stamp.id, productIds);
  }
  revalidateAll();
  redirect('/admin/stamps?saved=1');
}

/** ลบตราแล้วสินค้าที่เคยเลือกไว้ไม่ต้องแก้ — ตราที่หายไปถูกมองข้ามตอนแสดงผล และถูกล้างออกเองเมื่อบันทึกสินค้านั้นครั้งถัดไป */
export async function deleteStamp(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  await dbDeleteStamp(String(formData.get('id') ?? ''));
  revalidateAll();
  redirect('/admin/stamps');
}

/** ลากจัดลำดับในหน้ารายการ — ไม่ redirect */
export async function reorderStamps(ids: string[]): Promise<void> {
  await requirePermission('catalog.manage');
  await dbReorderStamps(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 500) : []);
  revalidateAll();
}

/** ถอดสติกเกอร์ออกจากสินค้าในหน้าแก้ไขสติกเกอร์ (พี่ต่อ 2026-12-11) — มี productId = ตัวเดียว · ไม่มี = ทั้งหมด · อยู่หน้าเดิม */
export async function detachStampFromProducts(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  const stampId = String(formData.get('stampId') ?? '');
  const productId = formData.get('productId');
  if (!stampId) return;
  await detachStamp(stampId, typeof productId === 'string' && productId ? [productId] : undefined);
  revalidateAll();
}

/** แถวในการ์ด "เพิ่มสินค้า" — ส่งแค่ที่ต้องแสดง ไม่ส่งรายละเอียดสินค้าทั้งก้อนไป client */
export interface StampCandidate {
  id: string;
  name: string;
  sku: string;
  image?: string;
  active: boolean;
}

/** ค้นสินค้าที่ยังไม่มีสติกเกอร์นี้ ทีละ 20 ตัว (ใหม่สุดก่อน) · หน้าเพิ่มสติกเกอร์ stampId ว่าง + exclude = ตัวที่เลือกไว้แล้ว · categoryId ว่าง = ทุกหมวด */
export async function searchStampCandidates(stampId: string, q: string, exclude: string[] = [], categoryId = ''): Promise<{ items: StampCandidate[]; more: boolean; total: number }> {
  await requirePermission('catalog.manage');
  const { items, more, total } = await searchProductsWithoutStamp(String(stampId ?? ''), String(q ?? '').slice(0, 100), 20, cleanIds(exclude), cleanId(categoryId));
  return { items: items.map(toCandidate), more, total };
}

const cleanId = (v: unknown) => (typeof v === 'string' && v.length <= 64 ? v : '');
const cleanIds = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 5000) : []);
const toCandidate = (p: { id: string; name: string; sku: string; images: string[]; active: boolean }): StampCandidate => ({ id: p.id, name: p.name, sku: p.sku, image: p.images[0], active: p.active });

/**
 * ปุ่ม "เพิ่มทั้งหมด" (พี่ต่อ 2026-12-11) — ใช้กับชุดที่กรองอยู่ทั้งชุด ไม่ใช่แค่ 20 ตัวที่เห็น
 * ต้องมีคำค้นหรือหมวดเสมอ: ไม่กรองเลย = ทุกสินค้า → ฝั่งหน้าจอติ๊ก "ใช้กับทุกสินค้า" แทน (ไม่ผูกทีละตัวเป็นพันแถว)
 */
export async function attachStampToMatching(stampId: string, q: string, categoryId: string): Promise<number> {
  await requirePermission('catalog.manage');
  const text = String(q ?? '').slice(0, 100);
  const cat = cleanId(categoryId);
  if (!text.trim() && !cat) return 0;
  const stamp = await findStamp(String(stampId ?? ''));
  if (!stamp || stamp.applyAll) return 0;
  const rows = await listProductsWithoutStamp(stamp.id, text, [], cat);
  const n = await attachStamp(stamp.id, rows.map((p) => p.id));
  revalidateAll();
  return n;
}

/** หน้าเพิ่มสติกเกอร์ (ยังไม่มี id): ชุดที่กรองอยู่ทั้งชุด ไปต่อท้ายตัวที่เลือกไว้ในหน้า แล้วผูกตอนบันทึก */
export async function listStampCandidatesAll(q: string, categoryId: string, exclude: string[] = []): Promise<StampCandidate[]> {
  await requirePermission('catalog.manage');
  const text = String(q ?? '').slice(0, 100);
  const cat = cleanId(categoryId);
  if (!text.trim() && !cat) return [];
  const rows = await listProductsWithoutStamp('', text, cleanIds(exclude), cat);
  return rows.map(toCandidate);
}

/** แปะสติกเกอร์ให้สินค้าจากหน้าแก้ไขสติกเกอร์ — สติกเกอร์แบบใช้กับทุกสินค้าไม่เก็บในสินค้า จึงไม่รับ */
export async function attachStampToProduct(stampId: string, productId: string): Promise<void> {
  await requirePermission('catalog.manage');
  const stamp = await findStamp(stampId);
  if (!stamp || stamp.applyAll) return;
  await attachStamp(stampId, [productId]);
  revalidateAll();
}
