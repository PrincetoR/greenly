/**
 * รูปย่อผ่าน image optimizer ของ Next (`/_next/image`) — รูปสินค้าจริงเป็น 2000×2000 (Giffarine)
 * แต่การ์ดกว้าง ~250px: เบราว์เซอร์ต้องถอดรหัสรูปใหญ่ทุกใบ ล้น memory cache แล้วสลับหมวดทีไรการ์ดว่างแวบ (พี่ต่อ 2026-12-13 "กะพริบ")
 * · ขนาดมีแค่ 2 ชุด เพื่อให้จำนวนรูปที่ optimizer ต้องแปลงน้อย (Vercel นับโควตาต่อรูปต่อความกว้าง)
 */
export type ImageSize = 'thumb' | 'card';

// ต้องอยู่ใน images.imageSizes/deviceSizes ค่าเริ่มต้นของ Next (256 · 640) ไม่งั้น optimizer ตอบ 400
const WIDTH: Record<ImageSize, number> = { thumb: 256, card: 640 };

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

/** SVG (รูป seed) optimizer ไม่รับ · blob:/data: = ตัวอย่างก่อนอัปโหลดในหลังบ้าน · โดเมนอื่นไม่อยู่ใน remotePatterns */
function optimizable(src: string): boolean {
  if (/\.svg($|\?)/i.test(src)) return false;
  const local = src.startsWith('/') && !src.startsWith('//');
  return local || BLOB_HOST.test(src);
}

const optimized = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

export function sizedImageUrl(src: string, size: ImageSize | undefined): string {
  if (!size || !optimizable(src)) return src;
  return optimized(src, WIDTH[size]);
}

/**
 * ภาพโฆษณาหน้าแรก (พี่ต่อ 2026-12-13 ไล่ performance): เดิมส่ง JPG ต้นฉบับ 1600px ~120KB ทุกจอ
 * → webp 2 ขนาดให้เบราว์เซอร์เลือกตามจอ · สไลด์ 1200 (มือถือ 3x) / 1920 (คอม 2x — ต้นฉบับ 1600 optimizer ไม่ขยายให้)
 * · ภาพขวา 640 / 828 (ต้นฉบับ 800) · ภาพโฆษณามีไม่กี่ใบ โควตาแปลงรูปของ Vercel เพิ่มแค่ ~20 รายการ
 * ความกว้างต้องอยู่ใน deviceSizes ค่าเริ่มต้นของ Next ไม่งั้น optimizer ตอบ 400 · sizes อิงความกว้างแถบแบนเนอร์จริง (max-w-6xl · 2fr_1fr)
 */
const BANNER = {
  slide: { widths: [1200, 1920], sizes: '(min-width: 72rem) 768px, (min-width: 42rem) 66vw, 100vw' },
  side: { widths: [640, 828], sizes: '(min-width: 72rem) 384px, (min-width: 42rem) 33vw, 100vw' },
} as const;

export function bannerImage(src: string, kind: keyof typeof BANNER): { src: string; srcSet?: string; sizes?: string } {
  if (!optimizable(src)) return { src };
  const { widths, sizes } = BANNER[kind];
  return { src: optimized(src, widths[widths.length - 1]), srcSet: widths.map((w) => `${optimized(src, w)} ${w}w`).join(', '), sizes };
}
