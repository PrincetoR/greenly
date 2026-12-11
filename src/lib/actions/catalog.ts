'use server';

import { richTextIsEmpty, sanitizeRichText } from '@/lib/rich-text';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import type { Category } from '@/lib/types';
import { listStamps } from '@/lib/db/stamps';
import * as categories from '@/lib/db/categories';
import * as products from '@/lib/db/products';
import { categorySchema, productSchema } from '@/lib/validation/catalog';
import { fieldErrors, formValues, slugify, type FormState } from '@/lib/validation/common';

function revalidateCatalog() {
  // ทั้งหน้าร้านและหลังบ้านอ่านชุดข้อมูลเดียวกัน
  revalidatePath('/', 'layout');
}

/* ---------------- categories ---------------- */

/** id จาก client: เอาเฉพาะ string สั้น ๆ ไม่เกิน 500 ตัว */
const cleanIds = (ids: unknown): string[] => (Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 500) : []);

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const parsed = categorySchema.safeParse({
    name: formData.get('name'),
    active: formData.get('active'),
    image: formData.get('image') ?? '',
    icon: formData.get('icon') ?? '',
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const slug = slugify(parsed.data.name);
  const dup = await categories.findCategoryBySlug(slug);
  if (dup && dup.id !== id) return { errors: { name: 'มีหมวดหมู่ชื่อนี้แล้ว' }, values: formValues(formData) };

  const data = { ...parsed.data, slug, icon: parsed.data.icon as Category['icon'] };
  if (id) await categories.updateCategory(id, data);
  else await categories.createCategory(data);
  revalidateCatalog();
  redirect('/admin/categories?saved=1');
}

/** ลากจัดลำดับในหน้ารายการ — ไม่ redirect (หน้าเดิมเรียงใหม่อยู่แล้ว) */
export async function reorderCategories(ids: string[]): Promise<void> {
  await requirePermission('catalog.manage');
  await categories.reorderCategories(cleanIds(ids));
  revalidateCatalog();
}

export async function deleteCategory(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const inUse = await products.listProducts({ categoryId: id });
  // มีสินค้าอยู่ในหมวด → ไม่ให้ลบ เพราะสินค้าจะกลายเป็นไม่มีหมวด
  if (inUse.length > 0) redirect(`/admin/categories?error=inuse&count=${inUse.length}`);
  await categories.deleteCategory(id);
  revalidateCatalog();
  redirect('/admin/categories');
}

/* ---------------- products ---------------- */

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const parsed = productSchema.safeParse({
    name: formData.get('name'),
    sku: formData.get('sku'),
    description: formData.get('description') ?? '',
    details: formData.get('details') ?? '',
    howToUse: formData.get('howToUse') ?? '',
    categoryId: formData.get('categoryId'),
    price: formData.get('price'),
    stock: formData.get('stock'),
    images: formData.getAll('images').map(String).filter(Boolean),
    stampIds: formData.getAll('stampIds').map(String).filter(Boolean),
    active: formData.get('active'),
    featured: formData.get('featured'),
  });
  const values = formValues(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  // คอลัมน์ slug คือส่วนท้ายของ URL — มาจาก SKU (ตัวเล็ก) ดังนั้น SKU ที่ต่างกันแค่ตัวพิมพ์/เครื่องหมายก็ถือว่าซ้ำ
  const slug = slugify(parsed.data.sku);
  const dup = await products.findProductBySlug(slug);
  if (dup && dup.id !== id) return { errors: { sku: 'รหัสสินค้านี้ถูกใช้แล้ว' }, values };
  if (!(await categories.findCategory(parsed.data.categoryId))) return { errors: { categoryId: 'ไม่พบหมวดหมู่นี้' }, values };

  // เก็บเฉพาะตราที่ยังมีอยู่และไม่ได้ตั้ง "ใช้กับทุกสินค้า" (ตรานั้นขึ้นเองอยู่แล้ว ไม่ต้องผูกรายสินค้า)
  // ตราที่ปิดใช้งานไม่โผล่ในฟอร์ม เลยไม่ถูกส่งมา — คงของเดิมที่สินค้าผูกไว้ ไม่งั้นเปิดตรากลับมาแล้วหายจากสินค้าที่เคยเลือก
  const known = new Map((await listStamps()).map((x) => [x.id, x]));
  const usable = (sid: string) => known.has(sid) && !known.get(sid)!.applyAll;
  const kept = id ? ((await products.findProduct(id))?.stampIds ?? []).filter((sid) => usable(sid) && !known.get(sid)!.active) : [];
  const stampIds = [...new Set([...parsed.data.stampIds.filter((sid) => usable(sid) && known.get(sid)!.active), ...kept])];
  // รายละเอียดเป็น HTML จากเบราว์เซอร์ — กรองฝั่ง server เสมอ (ห้ามเชื่อตัวแก้ไข) · ว่างจริงเก็บเป็นสตริงว่าง หน้าร้านจะได้ไม่โชว์หัวข้อเปล่า
  const cleaned = sanitizeRichText(parsed.data.details);
  const details = richTextIsEmpty(cleaned) ? '' : cleaned;
  if (id) await products.updateProduct(id, { ...parsed.data, details, stampIds, slug });
  else await products.createProduct({ ...parsed.data, details, stampIds, slug });
  revalidateCatalog();
  redirect('/admin/products?saved=1');
}

export async function toggleProductActive(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const product = await products.findProduct(id);
  if (product) await products.updateProduct(id, { active: !product.active });
  revalidateCatalog();
}

export async function deleteProduct(formData: FormData): Promise<void> {
  await requirePermission('catalog.manage');
  await products.deleteProduct(String(formData.get('id') ?? ''));
  revalidateCatalog();
  redirect('/admin/products');
}
