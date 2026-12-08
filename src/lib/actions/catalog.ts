'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import type { Category } from '@/lib/types';
import * as categories from '@/lib/db/categories';
import * as products from '@/lib/db/products';
import { categorySchema, productSchema } from '@/lib/validation/catalog';
import { fieldErrors, formValues, slugify, type FormState } from '@/lib/validation/common';

function revalidateCatalog() {
  // ทั้งหน้าร้านและหลังบ้านอ่านชุดข้อมูลเดียวกัน
  revalidatePath('/', 'layout');
}

/* ---------------- categories ---------------- */

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('catalog.manage');
  const id = String(formData.get('id') ?? '');
  const parsed = categorySchema.safeParse({
    name: formData.get('name'),
    sortOrder: formData.get('sortOrder') ?? '0',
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
    categoryId: formData.get('categoryId'),
    price: formData.get('price'),
    stock: formData.get('stock'),
    images: formData.getAll('images').map(String).filter(Boolean),
    active: formData.get('active'),
    featured: formData.get('featured'),
  });
  const values = formValues(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  // คอลัมน์ slug คือส่วนท้ายของ URL — มาจาก SKU (ตัวเล็ก) ดังนั้น SKU ที่ต่างกันแค่ตัวพิมพ์/เครื่องหมายก็ถือว่าซ้ำ
  const slug = slugify(parsed.data.sku);
  const dup = await products.findProductBySlug(slug);
  if (dup && dup.id !== id) return { errors: { sku: 'SKU นี้ถูกใช้แล้ว' }, values };
  if (!(await categories.findCategory(parsed.data.categoryId))) return { errors: { categoryId: 'ไม่พบหมวดหมู่นี้' }, values };

  if (id) await products.updateProduct(id, { ...parsed.data, slug });
  else await products.createProduct({ ...parsed.data, slug });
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
