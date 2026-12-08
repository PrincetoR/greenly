import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // ลิงก์เก่า (บุ๊กมาร์ก/แบนเนอร์ที่บันทึกไว้ใน DB) — query ติดไปด้วยเอง · ชั่วคราว (307) กันเบราว์เซอร์จำถาวรช่วงที่ยังปรับโครง
  redirects: async () => [
    { source: '/category/:slug', destination: '/products/category/:slug', permanent: false },
  ],
};

export default nextConfig;
