import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/db/settings';

/* ชื่อร้านแก้ได้จากหลังบ้าน — ถ้าปล่อยให้สร้างตอน build ชื่อแอปจะค้างเป็นของเก่าจนกว่าจะ deploy ใหม่ */
export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { storeName, tagline } = await getSettings();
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
    // โลโก้ thekritcare (2026-12-31) — เปลี่ยนรูปให้เลื่อน VERSION ใน public/sw.js ด้วย ไม่งั้นเครื่องที่เคยเปิดยังเห็นรูปเก่า
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
