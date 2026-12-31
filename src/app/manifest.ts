import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/db/settings';

/* ชื่อร้าน + ไอคอนแก้ได้จากหลังบ้าน — ถ้าปล่อยให้สร้างตอน build ชื่อแอป/ไอคอนจะค้างเป็นของเก่าจนกว่าจะ deploy ใหม่ */
export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { storeName, tagline, branding } = await getSettings();
  return {
    id: '/',
    name: storeName,
    short_name: storeName,
    description: tagline,
    lang: 'th',
    start_url: '/',
    display: 'standalone',
    // ขาวเท่า header มือถือ แถบสถานะของเครื่องจะต่อเป็นแผ่นเดียวกับเว็บ
    background_color: '#ffffff',
    theme_color: '#ffffff',
    // ไอคอนแอปจากตั้งค่าร้าน (PNG จัตุรัส 512 พื้นทึบ — image-optimize ตัด/ขยายให้) · รูปเดียวทั้งแบบปกติและ maskable จึงแนะนำให้วางโลโก้กลางภาพ ~75%
    // อัปรูปใหม่ = URL ใหม่ (ชื่อไฟล์สุ่ม) ไม่ต้องเลื่อน VERSION ใน sw.js
    icons: [
      { src: branding.icon, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: branding.icon, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
