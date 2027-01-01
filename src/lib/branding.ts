/**
 * โลโก้ + ไอคอนของร้าน อัปโหลดได้จากตั้งค่าร้าน (พี่ต่อ 2026-12-31 — เดิมโลโก้วาดด้วยโค้ดจากชื่อร้าน เปลี่ยนต้องแก้โค้ด)
 * pure — ใช้ทั้งฟอร์มหลังบ้าน (client) และ server · ค่าเริ่มต้น = ไฟล์โลโก้ thekritcare ใน public/seed (DB ที่ยังไม่เคยตั้งได้รูปนี้)
 * เปลี่ยนรูปเริ่มต้นต้องเปลี่ยนชื่อไฟล์ (/seed แคชในเบราว์เซอร์ 1 วัน)
 */
import type { BrandingSettings } from '@/lib/types';

export const DEFAULT_BRANDING: BrandingSettings = {
  logo: '/seed/brand-logo-2.png',
  icon: '/seed/brand-icon-2.png',
  favicon: '/seed/brand-favicon.png',
};

export type BrandKey = keyof BrandingSettings;

/** ป้าย + ขนาดแนะนำที่โชว์ใต้ช่องอัปโหลด — ต้องตรงกับที่ image-optimize ย่อ/ตัด (icon 512 จัตุรัส · favicon 64 จัตุรัส · โลโก้ด้านยาว ≤ 1200) */
export const BRAND_SPECS: Record<BrandKey, { label: string; hint: string }> = {
  logo: {
    label: 'โลโก้เต็ม',
    hint: 'PNG พื้นโปร่ง แนวนอน · แนะนำ 860 × 240 px (สูงอย่างน้อย 160) ตัดขอบว่างออก · แสดงบนหัวเว็บสูง 32 px',
  },
  icon: {
    label: 'ไอคอนแอป',
    hint: 'PNG จัตุรัส 512 × 512 px พื้นทึบ · วางโลโก้ไว้กลางภาพราว 75% มือถือจะตัดมุมโค้ง/วงกลม · ใช้ตอนเพิ่มไปหน้าจอมือถือ',
  },
  favicon: {
    label: 'ไอคอนแท็บเบราว์เซอร์',
    hint: 'PNG จัตุรัส อย่างน้อย 64 × 64 px พื้นโปร่ง · รูปทรงเรียบ ๆ ที่ยังดูออกตอนเล็ก 16 px',
  },
};

/** ช่องว่าง (ลบรูปแล้วบันทึก) = กลับเป็นรูปเริ่มต้น */
export function brandImage(branding: Partial<BrandingSettings> | undefined, key: BrandKey): string {
  return branding?.[key] || DEFAULT_BRANDING[key];
}
