/**
 * รูปย่อผ่าน image optimizer ของ Next (`/_next/image`) — รูปสินค้าจริงเป็น 2000×2000 (Giffarine)
 * แต่การ์ดกว้าง ~250px: เบราว์เซอร์ต้องถอดรหัสรูปใหญ่ทุกใบ ล้น memory cache แล้วสลับหมวดทีไรการ์ดว่างแวบ (พี่ต่อ 2026-12-13 "กะพริบ")
 * · ขนาดมีแค่ 2 ชุด เพื่อให้จำนวนรูปที่ optimizer ต้องแปลงน้อย (Vercel นับโควตาต่อรูปต่อความกว้าง)
 */
export type ImageSize = 'thumb' | 'card';

// ต้องอยู่ใน images.imageSizes/deviceSizes ค่าเริ่มต้นของ Next (256 · 640) ไม่งั้น optimizer ตอบ 400
const WIDTH: Record<ImageSize, number> = { thumb: 256, card: 640 };

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

export function sizedImageUrl(src: string, size: ImageSize | undefined): string {
  if (!size) return src;
  // SVG (รูป seed) optimizer ไม่รับ · blob:/data: = ตัวอย่างก่อนอัปโหลดในหลังบ้าน
  if (/\.svg($|\?)/i.test(src)) return src;
  const local = src.startsWith('/') && !src.startsWith('//');
  if (!local && !BLOB_HOST.test(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${WIDTH[size]}&q=75`;
}
