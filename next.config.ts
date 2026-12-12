import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // รูปย่อของการ์ด/ตาราง (ProductImage size) — รูปที่อัปโหลดบนเว็บจริงอยู่ใน Vercel Blob · ไฟล์อัปโหลดชื่อสุ่มไม่ซ้ำ จำได้นาน
  // อัปรูปผ่าน server action — เบราว์เซอร์ย่อก่อนส่งแล้ว (lib/client-resize) เพดานนี้กันกรณีย่อไม่ได้ · Vercel รับ body ได้ 4.5 MB
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
    minimumCacheTTL: 2678400,
  },
  // ไฟล์ใน public ปกติต้องถามเซิร์ฟเวอร์ใหม่ทุกครั้ง — บนเน็ตช้ารูปที่เคยเห็นจึงช้าซ้ำ · ชื่อไฟล์อัปโหลดสุ่มใหม่เสมอ จำยาวได้
  headers: async () => [
    ...['/seed/:path*', '/uploads/:path*'].map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
    })),
    // service worker ห้ามถูกจำ ไม่งั้นแก้แล้วเครื่องลูกค้ายังใช้ตัวเก่า
    {
      source: '/sw.js',
      headers: [
        { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
      ],
    },
  ],
  // ลิงก์เก่า (บุ๊กมาร์ก/แบนเนอร์ที่บันทึกไว้ใน DB) — query ติดไปด้วยเอง · ชั่วคราว (307) กันเบราว์เซอร์จำถาวรช่วงที่ยังปรับโครง
  redirects: async () => [
    { source: '/category/:slug', destination: '/products/category/:slug', permanent: false },
  ],
};

export default nextConfig;
