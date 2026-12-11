/**
 * อ่านหน้าสินค้า giffarine.com (HTML ที่ server เรนเดอร์ ไม่มี API สาธารณะ) → ข้อมูลที่กรอกฟอร์มสินค้าได้ — pure ทดสอบได้
 * โครงหน้าตรวจเมื่อ 2026-12-10 (/product/41218_N1): h1[itemprop=name] · itemprop=price content="195.00"
 * · รูป /image/goods/<รหัส>-<ชนิด>_01.jpg … · ส่วน .product-detail = หัวข้อ h2.h6 ตามด้วย .text-secondary
 * ถ้าเว็บต้นทางเปลี่ยนโครง ฟังก์ชันนี้คืนช่องว่าง (ไม่ throw) แล้วฟอร์มแจ้งว่าดึงได้ไม่ครบ
 */
import { FDA_LABEL, formatFdaNumber, isFdaLabel } from './fda';

export const GIFFARINE_ORIGIN = 'https://www.giffarine.com';

export interface GiffarineProduct {
  /** รหัสเต็มแบบในเว็บต้นทาง เช่น 41218_N1 */
  code: string;
  name: string;
  /** บาท (ตัวเลขจากเว็บ) · null = หาไม่เจอ */
  price: number | null;
  /** URL เต็มของรูปบนเว็บต้นทาง เรียงตามแกลเลอรี */
  images: string[];
  /** หัวข้อตัวหนาที่ไม่ใช่ "รายละเอียด" เช่น เลขที่ อย. / ปริมาณบรรจุ / น้ำหนักรวม / จำนวน / วิธีใช้ */
  facts: { label: string; value: string }[];
  /** ย่อหน้าใต้หัวข้อ "รายละเอียด" (ข้อความล้วน มีขึ้นบรรทัดได้) */
  details: string[];
}

/** รับ 41218 / 41218_N1 / 41218-n1 → 41218_N1 (ชนิดเริ่มต้น N1 = สินค้าปกติในเว็บต้นทาง) · รูปแบบอื่นคืน null */
export function normalizeGiffarineCode(input: string): string | null {
  const m = /^\s*(\d{3,8})(?:[_-]([a-z0-9]{1,4}))?\s*$/i.exec(input);
  return m ? `${m[1]}_${(m[2] ?? 'N1').toUpperCase()}` : null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : all;
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

/** HTML ชิ้นเล็ก → ข้อความ: <br> = ขึ้นบรรทัด · ตัดแท็ก · ตัดช่องว่าง/แท็บหัวท้ายทุกบรรทัด · ทิ้งบรรทัดว่าง */
function toText(html: string): string {
  return decode(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ''))
    .split('\n')
    .map((l) => l.replace(/[\t ]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/** "30.00\n ซอง" → "30 ซอง" (ค่าที่อยู่บรรทัดเดียว ตัด .00 ของเลขจำนวนเต็ม) */
const oneLine = (s: string) => s.replace(/\s*\n\s*/g, ' ').replace(/\b(\d+)\.00\b/g, '$1');

const descriptions = (html: string) => [...html.matchAll(/<span class="description">([\s\S]*?)<\/span>/g)].map((m) => toText(m[1])).filter(Boolean);

export function parseGiffarineProduct(html: string, code: string): GiffarineProduct {
  const h1 = /<h1[^>]*itemprop="name"[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const name = h1 ? oneLine(toText(h1[1])) : '';
  // ราคาตัวแรกหลังชื่อสินค้า — ล่างหน้ามีการ์ดสินค้าแนะนำที่ใช้ itemprop=price เหมือนกัน
  // ราคาหลักพันมีจุลภาค ("6,550.00" — /product/52004_N1) ต้องตัดก่อนแปลงเป็นตัวเลข
  const priceMatch = /itemprop="price"\s+content="([\d,.]+)"/.exec(html.slice(h1?.index ?? 0));
  const priceNum = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : NaN;
  const price = Number.isFinite(priceNum) ? priceNum : null;

  const [id, type] = code.split('_');
  const imgRe = new RegExp(`/image/goods/${id}-${type}_\\d+\\.(?:jpe?g|png|webp)`, 'gi');
  const images = [...new Set(html.match(imgRe) ?? [])].map((p) => GIFFARINE_ORIGIN + p);

  const start = html.indexOf('product-detail');
  const endTags = html.indexOf('product-tags', start);
  const section = start === -1 ? '' : html.slice(start, endTags === -1 ? undefined : endTags);

  const facts: GiffarineProduct['facts'] = [];
  let details: string[] = [];
  // แต่ละหัวข้อ = <h2 …>ชื่อ</h2> ตามด้วยเนื้อหาจนถึงหัวข้อถัดไป
  const heads = [...section.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)];
  heads.forEach((h, i) => {
    const label = toText(h[1]).replace(/\s*:\s*$/, '');
    const body = section.slice(h.index! + h[0].length, heads[i + 1]?.index ?? section.length);
    if (label === 'รายละเอียด') {
      details = descriptions(body);
      return;
    }
    const spans = descriptions(body);
    // หัวข้อแบบ "ชื่อ: ค่า" อยู่ใน div.text-secondary บรรทัดเดียว · หัวข้อยาว (วิธีใช้) อยู่ใน span.description
    const value = spans.length ? spans.join('\n') : oneLine(toText(/<div class="text-secondary">([\s\S]*?)<\/div>/.exec(body)?.[1] ?? ''));
    // เลขที่ อย. / จดแจ้ง → ป้าย "เลขที่จดแจ้ง" + จัดรูปเลขตามแบบ อย. ตัดข้อความที่ไม่เกี่ยวข้อง (พี่ต่อ 2026-12-11) · ไม่เหลือเลขที่ใช้ได้ = ไม่ใส่หัวข้อนี้
    if (label && value && isFdaLabel(label)) {
      const fda = formatFdaNumber(value);
      if (fda) facts.push({ label: FDA_LABEL, value: fda });
      return;
    }
    if (label && value) facts.push({ label, value });
  });

  return { code, name, price, images, facts, details };
}

/** หัวข้อ "วิธีใช้" มีช่องของตัวเองในฟอร์มสินค้า (พี่ต่อ 2026-12-10) จึงไม่รวมในคำอธิบาย */
const HOW_TO_USE = 'วิธีใช้';

/** หัวข้อตัวหนา (ยกเว้นวิธีใช้) → ข้อความคำอธิบาย: ค่าบรรทัดเดียวเป็น "ชื่อ: ค่า" · ค่าหลายบรรทัดขึ้นหัวข้อแล้วเว้นบรรทัดก่อน */
export function factsToDescription(facts: GiffarineProduct['facts']): string {
  const out: string[] = [];
  for (const f of facts) {
    if (f.label === HOW_TO_USE) continue;
    if (f.value.includes('\n')) out.push(`${out.length ? '\n' : ''}${f.label}\n${f.value}`);
    else out.push(`${f.label}: ${f.value}`);
  }
  return out.join('\n');
}

/** ข้อความใต้หัวข้อ "วิธีใช้" · ไม่มี = ว่าง */
export function factsHowToUse(facts: GiffarineProduct['facts']): string {
  return facts.find((f) => f.label === HOW_TO_USE)?.value ?? '';
}
