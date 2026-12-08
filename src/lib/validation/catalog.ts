import { z } from 'zod';
import { isCategoryIcon } from '@/lib/catalog/category-icons';
import { UPLOADED_IMAGE, bahtInput, checkbox, intInput, slugify } from './common';

export const categorySchema = z.object({
  // ไม่มีช่อง slug — action สร้างจากชื่อ (พี่ต่อสั่ง 2026-12-08) ชื่อจึงต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว
  name: z.string().trim().min(1, 'กรุณากรอกชื่อหมวดหมู่').max(60, 'ชื่อยาวเกิน 60 ตัวอักษร').refine((v) => slugify(v) !== '', 'ชื่อต้องมีตัวอักษรหรือตัวเลข'),
  sortOrder: intInput({ min: 0, max: 9999, label: 'ลำดับ' }),
  active: checkbox,
  // รูป = path จาก uploadImage (เว้นว่าง = ไม่มี) · icon = ชื่อจากรายการ (เว้นว่าง = ไม่มี)
  image: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : null), z.string().regex(UPLOADED_IMAGE, 'รูปไม่ถูกต้อง').max(300).nullable()),
  icon: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : null), z.string().refine((v) => isCategoryIcon(v), 'ไอคอนไม่ถูกต้อง').nullable()),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อสินค้า').max(120, 'ชื่อยาวเกิน 120 ตัวอักษร'),
  // URL หน้าสินค้าสร้างจาก SKU จึงต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว
  sku: z.string().trim().min(1, 'กรุณากรอก SKU').max(40).refine((v) => slugify(v) !== '', 'SKU ต้องมีตัวอักษรหรือตัวเลข'),
  description: z.string().trim().max(2000, 'คำอธิบายยาวเกิน 2000 ตัวอักษร'),
  categoryId: z.string().min(1, 'กรุณาเลือกหมวดหมู่'),
  price: bahtInput,
  stock: intInput({ min: 0, max: 1_000_000, label: 'จำนวนคงเหลือ' }),
  images: z.array(z.string().regex(UPLOADED_IMAGE, 'รูปไม่ถูกต้อง')).max(6, 'ใส่รูปได้ไม่เกิน 6 รูป'),
  active: checkbox,
  featured: checkbox,
});
