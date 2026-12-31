'use server';

import { requirePermission } from '@/lib/auth/session';
import { factsHowToUse, factsToDescription, GIFFARINE_ORIGIN, normalizeGiffarineCode, parseGiffarineProduct } from '@/lib/giffarine/parse';
import { IMAGE_EXT, MAX_IMAGE_BYTES, storeImage } from '@/lib/image-store';
import { trimFrame } from '@/lib/giffarine/trim-frame';
import { textToRichText } from '@/lib/rich-text';

export type GiffarineSync =
  | {
      ok: true;
      name: string;
      /** บาท เป็นข้อความแบบช่องราคา ("195.00") · ว่าง = หาราคาไม่เจอ */
      price: string;
      description: string;
      /** ข้อความใต้หัวข้อ "วิธีใช้" */
      howToUse: string;
      /** HTML ที่ผ่านการ escape แล้ว (ย่อหน้าใต้หัวข้อ "รายละเอียด") */
      details: string;
      /** รูปที่คัดลอกมาเก็บในระบบเราแล้ว (/uploads หรือ Blob) */
      images: string[];
      /** ดึงได้แต่ไม่ครบ เช่น รูปบางรูปเก็บไม่สำเร็จ */
      warning?: string;
    }
  | { ok: false; error: string };

const TIMEOUT_MS = 10_000;
/** ไม่ใส่ข้อมูลผู้ใช้/ร้านใน header — บอกแค่ว่าเป็นตัวดึงข้อมูลสินค้า */
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; product-sync)', Accept: 'text/html' };

/**
 * ปุ่ม "ซิงก์" ในฟอร์มสินค้า: รหัส Giffarine → ชื่อ ราคา รูป คำอธิบาย (หัวข้อตัวหนา) วิธีใช้ รายละเอียด
 * รูปถูกคัดลอกมาเก็บเอง (ไม่ hotlink) เพราะ validator รูปสินค้ารับเฉพาะที่เก็บในระบบ และเว็บต้นทางเปลี่ยน/ลบรูปได้ทุกเมื่อ
 * ไม่บันทึกอะไรลงฐานข้อมูล — แค่คืนค่าให้ฟอร์มเติม ผู้ใช้ตรวจแล้วกดบันทึกเอง
 */
export async function syncGiffarine(input: string): Promise<GiffarineSync> {
  await requirePermission('catalog.manage');
  const code = normalizeGiffarineCode(input);
  if (!code) return { ok: false, error: 'รหัสต้องเป็นตัวเลขแบบ Giffarine เช่น 41218' };

  let html: string;
  try {
    const res = await fetch(`${GIFFARINE_ORIGIN}/product/${code}`, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
    if (res.status === 404) return { ok: false, error: `ไม่พบสินค้ารหัส ${code.split('_')[0]} ใน Giffarine` };
    if (!res.ok) return { ok: false, error: `เว็บ Giffarine ตอบกลับผิดปกติ (${res.status}) ลองใหม่อีกครั้ง` };
    html = await res.text();
  } catch {
    return { ok: false, error: 'เชื่อมต่อเว็บ Giffarine ไม่ได้ ลองใหม่อีกครั้ง' };
  }

  const p = parseGiffarineProduct(html, code);
  if (!p.name) return { ok: false, error: 'อ่านข้อมูลจากหน้าสินค้า Giffarine ไม่ได้ (หน้าเว็บอาจเปลี่ยนรูปแบบ)' };

  // ระบบรับรูปสินค้าได้ 6 รูป · คัดลอกพร้อมกันแต่เรียงตามแกลเลอรีเดิม
  const copied = await Promise.all(p.images.slice(0, 6).map(copyImage));
  const images = copied.filter((x): x is string => typeof x === 'string');
  const errors = copied.filter((x): x is { error: string } => typeof x === 'object');
  const warnings: string[] = [];
  if (errors.length) warnings.push(`คัดลอกรูปไม่สำเร็จ ${errors.length} รูป (${errors[0].error})`);
  if (p.price === null) warnings.push('ไม่พบราคา');

  return {
    ok: true,
    name: p.name.slice(0, 120),
    price: p.price === null ? '' : p.price.toFixed(2),
    description: factsToDescription(p.facts).slice(0, 2000),
    howToUse: factsHowToUse(p.facts).slice(0, 5000),
    details: textToRichText(p.details),
    images,
    warning: warnings.length ? warnings.join(' · ') : undefined,
  };
}

/** คัดลอกรูปจาก giffarine.com เท่านั้น (URL มาจาก parser ที่จำกัด path ไว้แล้ว — เช็กซ้ำกันพลาด) */
async function copyImage(url: string): Promise<string | { error: string }> {
  if (!url.startsWith(`${GIFFARINE_ORIGIN}/image/goods/`)) return { error: 'ที่อยู่รูปไม่ถูกต้อง' };
  try {
    const res = await fetch(url, { headers: { 'User-Agent': HEADERS['User-Agent'] }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
    if (!res.ok) return { error: `โหลดรูปไม่ได้ (${res.status})` };
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!IMAGE_EXT[type]) return { error: 'ไฟล์ไม่ใช่รูป' };
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES) return { error: 'รูปใหญ่เกิน 10 MB' };
    // ลบเส้นกรอบบาง ๆ ที่ขอบรูปบางตัวก่อนเก็บ (ไม่มีกรอบ = ไฟล์เดิม)
    const clean = await trimFrame(bytes, type);
    const stored = await storeImage(clean.bytes, clean.contentType);
    return stored.ok ? stored.path : { error: stored.error };
  } catch {
    return { error: 'โหลดรูปไม่ได้' };
  }
}
