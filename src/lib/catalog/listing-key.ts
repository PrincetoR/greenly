/**
 * ตัวระบุ "รายการที่กำลังดู" ของหน้ารายการ (สินค้า/โปรโมชัน) — ไม่นับคำค้นและการเรียง
 * ใช้ตัดสินว่าการกดลิงก์เป็นการสลับหมวดในหน้ารายการเดิม (ช่องค้นหา/แผงหมวดอยู่กับที่ เปลี่ยนแค่การ์ด — พี่ต่อ 2026-12-13)
 * pure: ใช้ได้ทั้ง server (หน้าบอกว่าตัวเองคืออะไร) และ client (ปลายทางที่เพิ่งกด)
 */
const PRODUCT_LISTING = /^\/products(\/(featured|bestsellers|new)|\/category\/[^/]+)?$/;

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** null = ไม่ใช่หน้ารายการ */
export function listingFamily(pathname: string): 'products' | 'promotions' | null {
  const path = decode(pathname);
  if (PRODUCT_LISTING.test(path)) return 'products';
  if (path === '/promotions') return 'promotions';
  return null;
}

/** href เต็มหรือ path+query → key เช่น `/products/category/กาแฟ` · `/promotions?category=กาแฟ` */
export function listingKey(href: string): string | null {
  const url = new URL(href, 'http://x');
  const path = decode(url.pathname);
  const family = listingFamily(path);
  if (!family) return null;
  // หมวด/กลุ่มของโปรโมชันอยู่ใน query · หน้าสินค้า ?promo= ก็เป็นรายการคนละชุด
  const keep = family === 'promotions' ? ['category', 'collection'] : ['promo'];
  const p = new URLSearchParams();
  for (const k of keep) {
    const v = url.searchParams.get(k);
    if (v) p.set(k, decode(v));
  }
  const s = p.toString();
  return s ? `${path}?${decodeURIComponent(s)}` : path;
}
