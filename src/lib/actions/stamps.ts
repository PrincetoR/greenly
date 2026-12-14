'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { createStamp, deleteStamp as dbDeleteStamp, findStamp, reorderStamps as dbReorderStamps, updateStamp } from '@/lib/db/stamps';
import { attachStamp, detachStamp, listProductsWithoutStamp, searchProductsWithoutStamp, type StampProductFilter } from '@/lib/db/products';
import { collectionProducts } from '@/lib/catalog/collection-products';
import { EMPTY_GROUPS, parseGroupKey, withGroup } from '@/lib/stamps';
import { STICKER_STYLES } from '@/lib/sticker-styles';
import { stampSchema, stickerDesignSchema } from '@/lib/validation/catalog';
import { fieldErrors, formValues, type FormState } from '@/lib/validation/common';
import type { StampCorner, StampGroups, StickerStyle } from '@/lib/types';
import { storeImage } from '@/lib/image-store';

/** ภาพร่างจากหน้าออกแบบ (canvas) ส่งมาเป็น data URL — เก็บไฟล์ตอนกดเพิ่มเท่านั้น ยกเลิก = ไม่มีไฟล์ค้าง */
const DRAFT_IMAGE = /^data:image\/png;base64,([A-Za-z0-9+/]+=*)$/;

/** สติกเกอร์มีผลกับหน้าร้านทั้งหมด (การ์ด + แกลเลอรี) */
const revalidateAll = () => revalidatePath('/', 'layout');

export async function saveStamp(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const designed = formData.get('kind') === 'design';
  const rawImage = String(formData.get('image') ?? '');
  // ร่างจากหน้าออกแบบ: ตรวจช่องอื่นด้วยที่อยู่สมมติก่อน ผ่านแล้วค่อยเก็บรูปจริง (ช่องอื่นผิด = ไม่อัปโหลด)
  const draft = !designed && rawImage.length <= 2_000_000 ? DRAFT_IMAGE.exec(rawImage) : null;
  const parsed = stampSchema.safeParse({
    name: formData.get('name'),
    image: draft || designed ? '/uploads/draft.png' : rawImage,
    corner: formData.get('corner'),
    size: formData.get('size'),
    applyAll: formData.get('applyAll'),
    active: formData.get('active'),
  });
  const design = designed ? stickerDesignSchema.safeParse({ style: formData.get('designStyle'), text: formData.get('designText'), tone: formData.get('designTone') }) : null;
  const errors = { ...(parsed.success ? {} : fieldErrors(parsed.error)), ...(design && !design.success ? prefixed(fieldErrors(design.error)) : {}) };
  // รูปทรงบางแบบชนขอบได้แค่บางมุม (ริบบิ้นเฉียงไม่มีมุมกลาง · แถบมีแค่บน/ล่าง)
  if (parsed.success && design?.success && !STICKER_STYLES[design.data.style as StickerStyle].corners.includes(parsed.data.corner as StampCorner)) errors.corner = 'รูปแบบนี้ใช้ตำแหน่งนี้ไม่ได้';
  if (!parsed.success || (design && !design.success) || Object.keys(errors).length) return { errors, values: formValues(formData) };
  const data = { ...parsed.data, corner: parsed.data.corner as StampCorner, design: design?.success ? { ...design.data, style: design.data.style as StickerStyle } : null };
  if (designed) data.image = '';
  if (draft) {
    const stored = await storeImage(new Uint8Array(Buffer.from(draft[1], 'base64')), 'image/png', 'stamp');
    if (!stored.ok) return { errors: { image: stored.error }, values: formValues(formData) };
    data.image = stored.path;
  }
  if (id) await updateStamp(id, data);
  else {
    // หมวด/กลุ่มที่เลือก "เพิ่มทั้งหมด" ไว้ในหน้าเพิ่ม (ผูกทั้งกลุ่ม) · ใช้กับทุกสินค้า = ไม่ต้องผูก
    const groups = data.applyAll ? EMPTY_GROUPS : formData.getAll('groups').reduce<StampGroups>((g, v) => {
      const ref = parseGroupKey(v);
      return ref ? withGroup(g, ref, true) : g;
    }, EMPTY_GROUPS);
    const stamp = await createStamp({ ...data, groups });
    // สินค้าที่เลือกไว้ในการ์ด "สินค้าที่ใช้" ของหน้าเพิ่มสติกเกอร์ (input อยู่นอก <form> ผูกด้วย form="stamp-form") · ใช้กับทุกสินค้า = ไม่เก็บในสินค้า
    const productIds = formData.getAll('productIds').filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, 2000);
    if (!data.applyAll && productIds.length) await attachStamp(stamp.id, productIds);
  }
  revalidateAll();
  redirect('/admin/stamps?saved=1');
}

/** ช่องของแบบออกแบบในระบบชื่อ designStyle/designText/designTone ในฟอร์ม */
const prefixed = (e: Record<string, string>) => Object.fromEntries(Object.entries(e).map(([k, v]) => [`design${k[0].toUpperCase()}${k.slice(1)}`, v]));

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

/** ถอดสติกเกอร์ออกจากสินค้าในหน้าแก้ไขสติกเกอร์ (พี่ต่อ 2026-12-11) — มี productId = ตัวเดียว · ไม่มี = ทั้งหมด (รวมกลุ่ม) · อยู่หน้าเดิม */
export async function detachStampFromProducts(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  const stampId = String(formData.get('stampId') ?? '');
  const productId = formData.get('productId');
  if (!stampId) return;
  const one = typeof productId === 'string' && productId;
  await detachStamp(stampId, one ? [productId] : undefined);
  // ถอดทั้งหมด = รวมหมวด/กลุ่มที่ผูกไว้ด้วย
  if (!one) await updateStamp(stampId, { groups: EMPTY_GROUPS });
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

/**
 * ตัวกรองของการ์ด "เพิ่มสินค้า" (ค่าจาก dropdown) → เงื่อนไขค้นสินค้า
 * `cat:<id>` หมวด · `col:featured` สินค้าแนะนำ · `col:bestsellers|new` ชุดเดียวกับหน้า /products/<กลุ่ม> (อันดับ/ใหม่สุด 24 ตัว)
 */
async function productFilter(key: unknown): Promise<StampProductFilter> {
  const ref = parseGroupKey(key);
  if (!ref) return {};
  if (ref.kind === 'cat') return { categoryId: ref.id };
  if (ref.key === 'featured') return { featured: true };
  return { ids: (await collectionProducts(ref.key)).map((p) => p.id) };
}

/** ค้นสินค้าที่ยังไม่มีสติกเกอร์นี้ ทีละ 20 ตัว (ใหม่สุดก่อน) · หน้าเพิ่มสติกเกอร์ stampId ว่าง + exclude = ตัวที่เลือกไว้แล้ว · group ว่าง = ทุกหมวด */
export async function searchStampCandidates(stampId: string, q: string, exclude: string[] = [], group = ''): Promise<{ items: StampCandidate[]; more: boolean; total: number }> {
  await requirePermission('catalog.manage');
  const { items, more, total } = await searchProductsWithoutStamp(String(stampId ?? ''), String(q ?? '').slice(0, 100), 20, cleanIds(exclude), await productFilter(group));
  return { items: items.map(toCandidate), more, total };
}

const cleanId = (v: unknown) => (typeof v === 'string' && v.length <= 80 ? v : '');
const cleanIds = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 5000) : []);
const toCandidate = (p: { id: string; name: string; sku: string; images: string[]; active: boolean }): StampCandidate => ({ id: p.id, name: p.name, sku: p.sku, image: p.images[0], active: p.active });

/**
 * ปุ่ม "เพิ่มทั้งหมด" ตอนมีคำค้น (พี่ต่อ 2026-12-11) — ผูกทีละสินค้าทั้งชุดที่กรอง ไม่ใช่แค่ 20 ตัวที่เห็น
 * ไม่มีคำค้นแต่เลือกหมวด/กลุ่ม = ผูกทั้งกลุ่ม (`attachStampGroup`) · ไม่กรองเลย = ฝั่งหน้าจอติ๊ก "ใช้กับทุกสินค้า" แทน
 */
export async function attachStampToMatching(stampId: string, q: string, group: string): Promise<number> {
  await requirePermission('catalog.manage');
  const text = String(q ?? '').slice(0, 100);
  if (!text.trim()) return 0;
  const stamp = await findStamp(String(stampId ?? ''));
  if (!stamp || stamp.applyAll) return 0;
  const rows = await listProductsWithoutStamp(stamp.id, text, [], await productFilter(cleanId(group)));
  const n = await attachStamp(stamp.id, rows.map((p) => p.id));
  revalidateAll();
  return n;
}

/** หน้าเพิ่มสติกเกอร์ (ยังไม่มี id) + มีคำค้น: ชุดที่กรองอยู่ทั้งชุด ไปต่อท้ายตัวที่เลือกไว้ในหน้า แล้วผูกตอนบันทึก */
export async function listStampCandidatesAll(q: string, group: string, exclude: string[] = []): Promise<StampCandidate[]> {
  await requirePermission('catalog.manage');
  const text = String(q ?? '').slice(0, 100);
  if (!text.trim()) return [];
  const rows = await listProductsWithoutStamp('', text, cleanIds(exclude), await productFilter(cleanId(group)));
  return rows.map(toCandidate);
}

/**
 * ผูก/ถอดทั้งกลุ่ม (พี่ต่อ 2026-12-14: "เพิ่มทั้งหมด" จากหมวด/สินค้าแนะนำ/ขายดี/ใหม่ ไม่ล็อกที่ตัวสินค้า แต่ล็อกที่กลุ่ม)
 * สินค้าที่เข้ากลุ่มทีหลังได้สติกเกอร์เอง ออกจากกลุ่มก็หลุดเอง · สติกเกอร์แบบใช้กับทุกสินค้าไม่ต้องผูก
 */
export async function setStampGroup(stampId: string, group: string, on: boolean): Promise<void> {
  await requirePermission('catalog.manage');
  const ref = parseGroupKey(group);
  const stamp = await findStamp(String(stampId ?? ''));
  if (!ref || !stamp || (on && stamp.applyAll)) return;
  await updateStamp(stamp.id, { groups: withGroup(stamp.groups, ref, Boolean(on)) });
  revalidateAll();
}

/** แปะสติกเกอร์ให้สินค้าจากหน้าแก้ไขสติกเกอร์ — สติกเกอร์แบบใช้กับทุกสินค้าไม่เก็บในสินค้า จึงไม่รับ */
export async function attachStampToProduct(stampId: string, productId: string): Promise<void> {
  await requirePermission('catalog.manage');
  const stamp = await findStamp(stampId);
  if (!stamp || stamp.applyAll) return;
  await attachStamp(stampId, [productId]);
  revalidateAll();
}
