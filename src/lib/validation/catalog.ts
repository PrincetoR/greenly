import { z } from 'zod';
import { isCategoryIcon } from '@/lib/catalog/category-icons';
import { isStampCorner } from '@/lib/stamps';
import { isStickerStyle } from '@/lib/sticker-styles';
import { isMediaKey } from '@/lib/sticker-art';
import { UPLOADED_IMAGE, bahtInput, checkbox, intInput, slugify } from './common';

export const categorySchema = z.object({
  // ไม่มีช่อง slug — action สร้างจากชื่อ (พี่ต่อสั่ง 2026-12-08) ชื่อจึงต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว
  name: z.string().trim().min(1, 'กรุณากรอกชื่อหมวดหมู่').max(60, 'ชื่อยาวเกิน 60 ตัวอักษร').refine((v) => slugify(v) !== '', 'ชื่อต้องมีตัวอักษรหรือตัวเลข'),
  active: checkbox,
  // รูป = path จาก uploadImage (เว้นว่าง = ไม่มี) · icon = ชื่อจากรายการ (เว้นว่าง = ไม่มี)
  image: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : null), z.string().regex(UPLOADED_IMAGE, 'รูปไม่ถูกต้อง').max(300).nullable()),
  icon: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : null), z.string().refine((v) => isCategoryIcon(v), 'ไอคอนไม่ถูกต้อง').nullable()),
});

export const stampSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อ').max(60, 'ชื่อยาวเกิน 60 ตัวอักษร'),
  // แบบออกแบบในระบบไม่มีรูป — action ส่งที่อยู่สมมติมาให้ผ่านแล้วเก็บ ''
  image: z.string().trim().regex(UPLOADED_IMAGE, 'กรุณาอัปโหลดรูป').max(300),
  corner: z.string().refine(isStampCorner, 'เลือกมุมที่แสดง'),
  size: intInput({ min: 5, max: 50, label: 'ขนาด' }),
  applyAll: checkbox,
  active: checkbox,
});

/** สติกเกอร์ออกแบบในระบบ — รูปทรง + ข้อความ (คั่นด้วย /) + โทนสี */
export const stickerDesignSchema = z.object({
  style: z.string().refine(isStickerStyle, 'เลือกรูปแบบ'),
  text: z.string().trim().min(1, 'กรุณากรอกข้อความ').max(40, 'ข้อความยาวเกิน 40 ตัวอักษร'),
  tone: z.string().refine(isMediaKey, 'เลือกโทนสี'),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อสินค้า').max(120, 'ชื่อยาวเกิน 120 ตัวอักษร'),
  // URL หน้าสินค้าสร้างจาก SKU จึงต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว
  sku: z.string().trim().min(1, 'กรุณากรอกรหัสสินค้า').max(40).refine((v) => slugify(v) !== '', 'รหัสสินค้าต้องมีตัวอักษรหรือตัวเลข'),
  description: z.string().trim().max(2000, 'คำอธิบายยาวเกิน 2000 ตัวอักษร'),
  // HTML จากตัวแก้ไข — กรองด้วย sanitizeRichText ก่อนเก็บ (saveProduct) · 50k ตัวอักษรพอสำหรับข้อความยาว + รูปหลายรูป
  details: z.string().max(50_000, 'รายละเอียดยาวเกินไป'),
  howToUse: z.string().trim().max(5_000, 'วิธีใช้ยาวเกินไป'),
  categoryId: z.string().min(1, 'กรุณาเลือกหมวดหมู่'),
  price: bahtInput,
  stock: intInput({ min: 0, max: 1_000_000, label: 'จำนวนคงเหลือ' }),
  images: z.array(z.string().regex(UPLOADED_IMAGE, 'รูปไม่ถูกต้อง')).max(6, 'ใส่รูปได้ไม่เกิน 6 รูป'),
  stampIds: z.array(z.string()).max(50),
  active: checkbox,
  featured: checkbox,
});
