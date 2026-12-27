import { adTone, MEDIA_COLOR_TOKENS, resolveTheme, type MediaKey, type ThemeColors } from './theme';

/**
 * ออกแบบโฆษณาหน้าแรก (พี่ต่อ 2026-12-14) — หน้าออกแบบวาดภาพเองแบบภาพชุดปัจจุบัน (scripts/make-banners.mjs):
 * พื้นพาสเทลไล่จากเกือบขาว · วง/คลื่น/ฟอง · แท่นขาว · รูปสินค้าจริงตัดพื้นขาว · หัวเรื่อง 2 สีเน้นคำสำคัญ
 * แต่ละชนิดออกแบบตามที่ถูกครอปบนหน้าแรก (สัดส่วนตรงกับ FocusPicker / hero-slider)
 */
export type AdKind = 'default' | 'slide' | 'side' | 'popup';
/** จุดเด่น: left = ข้อความซ้าย สินค้าขวา · right = สินค้าซ้าย ข้อความขวา · center = ข้อความกลาง สินค้าสองข้าง (เฉพาะภาพยาว) */
export type AdLayout = 'left' | 'right' | 'center';
/** ป๊อปอัป: rect = กรอบสี่เหลี่ยมปกติ · free = PNG พื้นโปร่ง สินค้า/ป้ายล้นกรอบได้ */
export type PopupShape = 'rect' | 'free';
/** ภาพเล็กด้านขวาแสดงภาพเดียว (≈1:1) เห็นครึ่งไหน */
export type SideHalf = 'text' | 'products';

export interface AdFrame {
  label: string;
  /** กว้าง/สูง ของช่องที่แสดง */
  ratio: number;
  ratioText: string;
}

export interface AdKindSpec {
  label: string;
  width: number;
  height: number;
  /** จำนวนสินค้าที่วางในภาพ (ตัวที่เลือกไว้ลำดับแรก ๆ) */
  products: number;
  layouts: AdLayout[];
  /** ช่องที่ภาพนี้ไปแสดง — ป๊อปอัปแสดงเต็มภาพ ไม่มีกรอบ */
  frames: AdFrame[];
  /** กรอบที่เห็นทุกจอ (px ในภาพ) — ของสำคัญต้องอยู่ข้างใน */
  safe: { x0: number; y0: number; x1: number; y1: number };
  text: AdText;
  /** สินค้าตัวอย่างตามข้อความตัวอย่าง (พี่ต่อ 2026-12-14 ให้รูปเข้ากับเนื้อหา) — ทีละช่องตามลำดับในภาพ หาจากร้านจริงตอนเปิดหน้า */
  samples: AdSample[];
}

/** หาสินค้าตัวอย่าง 1 ชิ้น: หมวดตามชื่อ และ/หรือ คำในชื่อ · แนะนำมาก่อน · ไม่ซ้ำกับช่องก่อนหน้า */
export interface AdSample {
  category?: string;
  q?: string;
}

export interface AdText {
  /** หัวเรื่อง: คั่นบรรทัดด้วย / (ไม่เกิน 2) · *คำ* = เน้นสี · ไม่ใส่ * = บรรทัดที่ 2 เน้นทั้งบรรทัด */
  headline: string;
  sub: string;
  chip: string;
  /** ป้ายวงกลม "บน / ใหญ่" เช่น "ลดทันที / 20%" · ว่าง = ไม่มีป้าย */
  badge: string;
}

const LONG_FRAMES = {
  withSide: { label: 'คอม · มีภาพขวา', ratio: 1.94, ratioText: '≈1.9:1' },
  full: { label: 'คอม · เต็มแถว', ratio: 8 / 3, ratioText: '8:3' },
  mobile: { label: 'มือถือ', ratio: 16 / 9, ratioText: '16:9' },
};

/** สินค้าในภาพสูงสุด = เลือกได้สูงสุด (พี่ต่อ 2026-12-14) — ทุกชนิดใช้ทุกชิ้นที่เลือก เรียงซ้าย→ขวาตามลำดับ */
export const AD_MAX_PRODUCTS = 5;

export const AD_KINDS: Record<AdKind, AdKindSpec> = {
  default: {
    label: 'ค่าเริ่มต้น',
    width: 1600,
    height: 800,
    products: AD_MAX_PRODUCTS,
    layouts: ['left', 'right', 'center'],
    frames: [LONG_FRAMES.full, LONG_FRAMES.mobile],
    safe: { x0: 89, y0: 100, x1: 1511, y1: 700 },
    text: { headline: 'สุขภาพดี / *เริ่มได้ทุกวัน*', sub: 'อาหารเสริม เครื่องดื่ม ผิวพรรณ', chip: 'ส่งตรงถึงหน้าบ้านคุณ', badge: '' },
    // เครื่องดื่มระบุชื่อ — ค้นกว้างแล้วได้ "ฟิตต์ มีล" ที่รูปมีพรีเซนเตอร์ (ภาพโฆษณาไม่ใช้รูปคน)
    samples: [{ category: 'อาหารเสริม' }, { category: 'เครื่องดื่ม', q: 'มอลต์' }, { category: 'ดูแลผิวหน้า' }, { category: 'อาหารเสริม' }, { category: 'เครื่องดื่ม', q: 'มัทฉะ ลาเต้' }],
  },
  slide: {
    label: 'สไลด์ใหญ่ด้านซ้าย',
    width: 1600,
    height: 800,
    products: AD_MAX_PRODUCTS,
    layouts: ['left', 'right', 'center'],
    frames: [LONG_FRAMES.withSide, { ...LONG_FRAMES.full, label: 'คอม · ไม่มีภาพขวา' }, LONG_FRAMES.mobile],
    safe: { x0: 89, y0: 100, x1: 1511, y1: 700 },
    text: { headline: 'เครื่องดื่ม / *สุขภาพ*', sub: 'มัทฉะ โกโก้ มอลต์ ชงง่ายทุกเช้า', chip: 'ลดทันทีทุกรายการ', badge: 'ลดทันที / 20%' },
    samples: [
      { category: 'เครื่องดื่ม', q: 'มัทฉะ ลาเต้' },
      { category: 'เครื่องดื่ม', q: 'โกโก้' },
      { category: 'เครื่องดื่ม', q: 'มอลต์' },
      { category: 'เครื่องดื่ม', q: 'มัทฉะ พรีเมียม' },
      { category: 'เครื่องดื่ม', q: 'โกโก้' },
    ],
  },
  side: {
    label: 'ภาพเล็กด้านขวา',
    width: 800,
    height: 400,
    products: AD_MAX_PRODUCTS,
    layouts: ['left', 'right'],
    frames: [
      { label: 'คอม · 2 ภาพขึ้นไป', ratio: 2, ratioText: '2:1' },
      { label: 'คอม · ภาพเดียว', ratio: 0.97, ratioText: '≈1:1' },
      { label: 'มือถือ', ratio: 2, ratioText: '2:1' },
    ],
    safe: { x0: 0, y0: 0, x1: 800, y1: 400 },
    text: { headline: '*ส่งฟรี* / ครบ ฿1,000', sub: 'ทุกออเดอร์ทั่วไทย', chip: '', badge: '' },
    // ส่งฟรีทั้งร้าน — สินค้าหลายหมวดให้เห็นว่าใช้ได้ทุกอย่าง
    samples: [{ category: 'อาหารเสริม' }, { category: 'ดูแลผิวหน้า' }, { category: 'เครื่องดื่ม' }, { category: 'ดูแลเส้นผม' }, { category: 'ดูแลช่องปาก' }],
  },
  popup: {
    label: 'ป๊อปอัป',
    width: 1600,
    height: 600,
    products: AD_MAX_PRODUCTS,
    layouts: ['left', 'right'],
    frames: [],
    safe: { x0: 0, y0: 0, x1: 1600, y1: 600 },
    text: { headline: 'ยินดีต้อนรับ / ลด *฿100* ทันที', sub: 'ใช้โค้ดตอนชำระเงินครั้งแรก', chip: 'โค้ด SAVE100', badge: '' },
    // ต้อนรับลูกค้าใหม่ — สินค้าแนะนำของร้านคนละหมวด
    samples: [{ category: 'อาหารเสริม' }, { category: 'ดูแลผิวหน้า' }, { category: 'กาแฟ' }, { category: 'อาหารเสริม' }, { category: 'อาหารและขนม' }],
  },
};

/** ป๊อปอัปอิสระ: ภาพสูงกว่า มีพื้นที่โปร่งเหนือการ์ดให้สินค้า/ป้ายล้นออกมา */
export const FREE_POPUP = { width: 1200, height: 900, card: { x: 40, y: 230, w: 1120, h: 630, r: 56 } } as const;

export const AD_KIND_OPTIONS = (['default', 'slide', 'side', 'popup'] as const).map((value) => ({ value, label: AD_KINDS[value].label }));
export const isAdKind = (v: string): v is AdKind => v in AD_KINDS;

/** พื้นหลัง (พี่ต่อ 2026-12-14 อยากได้หลายแบบ) — ทุกแบบใช้สีชุดเดียวกันของโทนที่เลือก · sea = แบบภาพชุดเดิมของร้าน */
import type { AdBackground } from './types';
export type { AdBackground };

export const AD_BACKGROUNDS: { value: AdBackground; label: string }[] = [
  { value: 'sea', label: 'น้ำทะเล' },
  { value: 'plain', label: 'เรียบ' },
  { value: 'arch', label: 'ซุ้มโค้ง' },
  { value: 'split', label: 'แบ่งเฉียง' },
  { value: 'dots', label: 'ลายจุด' },
  // ลายเพิ่ม (พี่ต่อ 2026-12-27) — ทุกลายจางออกจากจุดสินค้า ฝั่งข้อความสะอาดเหมือนเดิม
  { value: 'stripes', label: 'ลายทางเฉียง' },
  { value: 'grid', label: 'ลายตาราง' },
  { value: 'checker', label: 'ตารางหมากรุก' },
  { value: 'waves', label: 'ลายคลื่น' },
  { value: 'sunburst', label: 'แสงแผ่' },
  { value: 'blob', label: 'ก้อนโค้ง' },
  { value: 'leaves', label: 'ใบไม้' },
  { value: 'confetti', label: 'กระดาษสี' },
  { value: 'sparkle', label: 'ประกายดาว' },
];
export const isAdBackground = (v: string): v is AdBackground => AD_BACKGROUNDS.some((b) => b.value === v);

/** คำบรรยายพื้นหลังในคำสั่ง AI — ต้องตรงกับที่ ad-canvas วาด */
function backgroundLines(bg: AdBackground, pal: { mid: string; bg: string; ring: string; accent: string }, toneLabel: string): string[] {
  const flat = `- ภาพแบน สะอาด สว่าง โทน${toneLabel}โทนเดียวทั้งภาพ`;
  const fade = `${flat}: พื้นไล่จากเกือบขาว (ฝั่งข้อความ) ไป ${pal.mid} และ ${pal.bg} (ฝั่งสินค้า)`;
  switch (bg) {
    case 'plain':
      return [fade, `- พื้นเรียบ มีแค่วงกลมพาสเทลใหญ่จาง ๆ สี ${pal.ring} หลังสินค้าวงเดียว ไม่มีลวดลายอื่น`];
    case 'arch':
      return [`${flat}: พื้นเกือบขาวไล่ไป ${pal.mid}`, `- ซุ้มโค้ง (สี่เหลี่ยมหัวโค้งครึ่งวงกลม) สีทึบ ${pal.bg} ด้านหลังสินค้า สูงจรดขอบล่าง มีเส้นบางสี ${pal.ring} ล้อขอบซุ้มห่างออกมาเล็กน้อย และจุดกลมเล็ก ๆ 2–3 จุดข้างซุ้ม`];
    case 'split':
      return [`${flat}: ภาพแบ่งสองส่วนด้วยเส้นเฉียง ฝั่งข้อความขาวนวล ฝั่งสินค้าสีทึบ ${pal.bg}`, `- แถบเฉียงบางสี ${pal.ring} ขนานกับรอยแบ่ง`];
    case 'dots':
      return [fade, `- ลายจุดกลมเล็กเรียงเป็นตาราง สี ${pal.ring} ชัดใกล้สินค้าแล้วจางหายออกไป และวงกลมพาสเทลจาง ๆ หลังสินค้า`];
    case 'stripes':
      return [fade, `- ลายทางเฉียง 45 องศา เส้นหนาสี ${pal.ring} ชัดรอบสินค้าแล้วจางหายก่อนถึงฝั่งข้อความ และวงกลมพาสเทลจาง ๆ หลังสินค้า`];
    case 'grid':
      return [fade, `- เส้นตารางบาง ๆ สี ${pal.ring} เหมือนกระดาษกราฟ ชัดรอบสินค้าแล้วจางหายออกไป และวงกลมพาสเทลจาง ๆ หลังสินค้า`];
    case 'checker':
      return [fade, `- ตารางหมากรุกช่องสี่เหลี่ยมสลับสี ${pal.ring} โปร่งแสง ชัดรอบสินค้าแล้วจางหายออกไป`];
    case 'waves':
      return [fade, `- เส้นคลื่นแนวนอนหลายเส้นเรียงขนานกัน สี ${pal.ring} ชัดรอบสินค้าแล้วจางหายออกไป`];
    case 'sunburst':
      return [fade, `- แสงแผ่เป็นแฉกรัศมีจากหลังสินค้า สลับแฉกสี ${pal.ring} โปร่งแสงกับพื้น จางลงเมื่อห่างสินค้า และวงกลมนุ่มสี ${pal.bg} หลังสินค้า`];
    case 'blob':
      return [fade, `- ก้อนรูปทรงอิสระขอบโค้งมนสีทึบ ${pal.bg} หลังสินค้า มีเส้นขอบบางสี ${pal.ring} รูปทรงเดียวกันเหลื่อมออกมา และจุดกลมเล็ก 2–3 จุด`];
    case 'leaves':
      return [fade, `- ใบไม้แบนเล็ก ๆ หลายใบสี ${pal.ring} มีเส้นกลางใบสีขาว กระจายรอบสินค้าหลายทิศ ไม่ทับสินค้าและไม่เข้าฝั่งข้อความ`];
    case 'confetti':
      return [fade, `- กระดาษสีชิ้นเล็กกระจาย (วงกลม แถบสั้น สามเหลี่ยม) สี ${pal.ring} และ ${pal.accent} รอบสินค้า ไม่ทับสินค้าและไม่เข้าฝั่งข้อความ`];
    case 'sparkle':
      return [fade, `- ประกายดาวสี่แฉกหลายขนาดสี ${pal.ring} และ ${pal.accent} กับจุดเล็ก ๆ รอบสินค้า ไม่ทับสินค้าและไม่เข้าฝั่งข้อความ`];
    default:
      return [fade, `- วงกลมซ้อนจาง ๆ หลังสินค้า ฟองอากาศเส้นบาง และคลื่นโค้งสองชั้นที่ขอบล่าง สี ${pal.ring} โปร่งแสง`];
  }
}

export const AD_LAYOUT_LABEL: Record<AdLayout, string> = { left: 'ข้อความซ้าย', center: 'ข้อความกลาง', right: 'ข้อความขวา' };

/** ขนาดภาพจริงของงานนี้ (ป๊อปอัปอิสระคนละขนาด) */
export function adSize(kind: AdKind, shape: PopupShape = 'rect'): { width: number; height: number } {
  return kind === 'popup' && shape === 'free' ? { width: FREE_POPUP.width, height: FREE_POPUP.height } : { width: AD_KINDS[kind].width, height: AD_KINDS[kind].height };
}

export interface HeadlinePart {
  text: string;
  hi: boolean;
}

/** หัวเรื่อง → บรรทัด (≤2) ของชิ้นข้อความ เน้น/ไม่เน้น · ไม่มี * เลย = บรรทัดที่ 2 เน้นทั้งบรรทัด (แบบภาพชุดปัจจุบัน) */
export function parseHeadline(text: string): HeadlinePart[][] {
  const lines = text
    .split('/')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 2);
  const marked = lines.some((l) => /\*[^*]+\*/.test(l));
  return lines.map((line, i) => {
    if (!marked) return [{ text: line, hi: i === 1 }];
    return line
      .split(/(\*[^*]+\*)/)
      .filter((p) => p.replace(/\*/g, '') !== '')
      .map((p) => (p.startsWith('*') && p.endsWith('*') && p.length > 2 ? { text: p.slice(1, -1), hi: true } : { text: p.replace(/\*/g, ''), hi: false }));
  });
}

/** ป้ายวงกลม "บน / ใหญ่" — ส่วนเดียว = ตัวใหญ่อย่างเดียว */
export function badgeParts(text: string): { top: string; big: string } | null {
  const parts = text
    .split('/')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!parts.length) return null;
  return parts.length === 1 ? { top: '', big: parts[0] } : { top: parts[0], big: parts.slice(1).join(' ') };
}

/**
 * รูปทรงป้ายบนภาพโฆษณา (พี่ต่อ 2026-12-14: ไม่จำกัดแค่วงกลม อยากหลากหลายเหมือนสติ๊กเกอร์) — แบบอื่นวาดด้วยตัววาดสติกเกอร์ตัวเดียวกัน
 * ไม่มีแถบเต็มความกว้าง/ริบบิ้นเฉียงมุม/ข้อความล้วน เพราะต้องชนขอบภาพ ซึ่งโดนครอปต่างกันทุกจอ
 */
export type AdBadgeStyle = 'circle' | 'rosette' | 'seal' | 'hang-ribbon' | 'price-tag' | 'coupon';

/** `text` = ข้อความตัวอย่างที่ใส่ให้ตอนเลือกแบบนั้น (ตั๋วคูปองมีข้อความครบสองฝั่งทันที — พี่ต่อ 2026-12-14) */
export const AD_BADGE_STYLES: Record<AdBadgeStyle, { label: string; placeholder: string; text: string; prompt: string }> = {
  circle: { label: 'วงกลม', placeholder: 'เช่น ลดทันที / 20%', text: 'ลดทันที / 20%', prompt: 'ป้ายวงกลมพื้นทึบเอียงเล็กน้อย' },
  rosette: { label: 'เหรียญรางวัล', placeholder: 'เช่น ขายดี / อันดับ 1', text: 'ขายดี / อันดับ 1', prompt: 'เหรียญรางวัล: ขอบจีบผ้ารอบวงสลับสีหลักกับสีหลักอ่อน วงขาวกลางมีวงแหวนบาง ริบบิ้น 2 แฉกห้อยใต้วง ตัวอักษรสีเข้ม' },
  seal: { label: 'ตรารับรองวงกลม', placeholder: 'เช่น ของแท้ / 100%', text: 'ของแท้ / 100%', prompt: 'ตรารับรองวงกลม ขอบหยักเป็นคลื่นรอบวง มีวงแหวนเส้นบางด้านใน' },
  'hang-ribbon': { label: 'ริบบิ้นห้อย 3 ดาว', placeholder: 'เช่น ขายดี / No.1', text: 'ขายดี / No.1', prompt: 'ริบบิ้นห้อยลงจากขอบบนของภาพ ปลายล่างเป็นหาง V มีตะเข็บเส้นประและดาว 3 ดวงเหนือข้อความ' },
  'price-tag': { label: 'ป้ายราคา', placeholder: 'เช่น ลด 50%', text: 'ลด 50%', prompt: 'ป้ายราคา ปลายแหลมด้านหนึ่งมีรูร้อยเชือก ตะเข็บเส้นประรอบป้าย เอียงเล็กน้อย' },
  // ตั๋วสองสีแบบภาพเล็ก "ลูกค้าใหม่ ลด ฿100" ที่ใช้อยู่ (พี่ต่อ 2026-12-14) — ไม่ใช่คูปองของสติกเกอร์
  coupon: { label: 'คูปอง', placeholder: 'เช่น ลด / 50%', text: 'ลด / 50%', prompt: 'คูปองรูปตั๋วมุมมน 2 สี เอียงเล็กน้อย มีเงานุ่ม: ฝั่งซ้ายพื้นสีหลัก ฝั่งขวาพื้นขาว คั่นด้วยรอยปรุเส้นประ ปลายรอยปรุเว้าครึ่งวงกลมทั้งบนและล่าง' },
};

export const AD_BADGE_OPTIONS = (Object.keys(AD_BADGE_STYLES) as AdBadgeStyle[]).map((value) => ({ value, label: AD_BADGE_STYLES[value].label }));
export const isAdBadgeStyle = (v: string): v is AdBadgeStyle => v in AD_BADGE_STYLES;

/** คูปอง "ซ้าย / ขวา" — ก่อน / อยู่ฝั่งสี ตัวขาว · หลัง / อยู่ฝั่งขาว ตัวสีป้าย (พี่ต่อ 2026-12-14: แสดงทั้งสองฝั่ง ไม่เว้นขาวว่าง) · ไม่มี / = ฝั่งสีอย่างเดียว */
export function couponParts(text: string): { left: string; right: string } | null {
  const parts = text
    .split('/')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!parts.length) return null;
  return { left: parts[0], right: parts.slice(1).join(' ') };
}

/** ชุดสีของภาพ: โทนหลักจากสีสื่อโฆษณา · ป้ายวงกลมใช้สีเน้นของโทน ยกเว้นฟ้าอควาใช้ชมพูซากุระ (แบบภาพชุดปัจจุบัน — ป้ายชมพูบนภาพฟ้า) */
export function adPalette(theme: ThemeColors, tone: MediaKey) {
  const colors = resolveTheme(theme);
  const main = adTone(colors[tone]);
  const badge = tone === 'media-aqua' ? adTone(colors['media-sakura']).accent : main.accent;
  return { ...main, badge, ink: colors.ink };
}

export interface AdProductRef {
  name: string;
  /** URL เต็มของรูปสินค้า */
  url: string;
}

export interface AdPromptInput {
  kind: AdKind;
  shape: PopupShape;
  layout: AdLayout;
  half: SideHalf;
  background?: AdBackground;
  badgeStyle?: AdBadgeStyle;
  text: AdText;
  tone: MediaKey;
  theme?: ThemeColors;
  products: AdProductRef[];
}

const plain = (parts: HeadlinePart[][]) => parts.map((line) => line.map((p) => p.text).join('')).join(' / ');
const highlights = (parts: HeadlinePart[][]) => parts.flat().filter((p) => p.hi).map((p) => `"${p.text.trim()}"`);

/** คำสั่ง AI ของโฆษณา — บอกขนาด จุดที่จะโดนครอป สี ข้อความ และรูปสินค้า (แนบเป็นภาพรวม + ลิงก์สำรอง) */
export function buildAdPrompt(input: AdPromptInput): string {
  const { kind, shape, layout, half, text, tone, products } = input;
  const spec = AD_KINDS[kind];
  const { width, height } = adSize(kind, shape);
  const pal = adPalette(input.theme ?? {}, tone);
  const toneLabel = MEDIA_COLOR_TOKENS.find((t) => t.key === tone)?.label ?? tone;
  const head = parseHeadline(text.headline);
  const hi = highlights(head);
  const badge = badgeParts(text.badge);
  const free = kind === 'popup' && shape === 'free';

  const where: string[] = [];
  if (kind === 'side') {
    where.push(`แบ่งภาพครึ่ง 50:50 — ${layout === 'right' ? 'ครึ่งซ้ายสินค้า ครึ่งขวาข้อความ' : 'ครึ่งซ้ายข้อความ ครึ่งขวาสินค้า'} แต่ละครึ่งต้องดูจบในตัว`);
    where.push(`หน้าเว็บที่มีภาพเล็กภาพเดียวจะครอปเหลือ ≈1:1 (กว้าง ≈388 px) แสดงเฉพาะครึ่ง${half === 'products' ? 'สินค้า' : 'ข้อความ'} — ห้ามวางของคร่อมเส้นกึ่งกลาง`);
  } else if (kind === 'popup') {
    where.push(free
      ? `PNG พื้นหลังโปร่งใส ไม่ใช่กรอบสี่เหลี่ยม: การ์ดมุมมนพื้นพาสเทล (x ${FREE_POPUP.card.x}–${FREE_POPUP.card.x + FREE_POPUP.card.w} · y ${FREE_POPUP.card.y}–${FREE_POPUP.card.y + FREE_POPUP.card.h}) สินค้ายืนบนแท่นแล้วสูงล้นขอบบนของการ์ด ป้ายทับขอบการ์ดได้ นอกการ์ดโปร่งใสทั้งหมด`
      : 'แสดงเต็มภาพไม่ครอป');
    where.push(layout === 'right' ? 'สินค้าฝั่งซ้าย ข้อความฝั่งขวา' : 'ข้อความฝั่งซ้าย สินค้าฝั่งขวา');
  } else {
    where.push(`จะถูกครอปตามจอ: ${spec.frames.map((f) => `${f.label} ${f.ratioText}`).join(' · ')} — ข้อความ สินค้า และป้ายทั้งหมดต้องอยู่ในกรอบกลาง x ${spec.safe.x0}–${spec.safe.x1} · y ${spec.safe.y0}–${spec.safe.y1}`);
    where.push(layout === 'center' ? 'ข้อความอยู่กลางภาพ สินค้าแบ่งวางบนแท่นสองข้างซ้ายขวา' : layout === 'right' ? 'สินค้าฝั่งซ้ายบนแท่น ข้อความชิดซ้ายในครึ่งขวา' : 'ข้อความชิดซ้าย สินค้าบนแท่นฝั่งขวา');
  }

  return [
    `สร้างภาพโฆษณา "${kind === 'popup' ? (free ? 'ป๊อปอัปรูปทรงอิสระ' : 'ป๊อปอัป') : spec.label}" สำหรับหน้าแรกของร้านค้าออนไลน์`,
    `ขนาด ${width} × ${height} px${free ? ' · PNG พื้นหลังโปร่งใส' : ''}`,
    ...where.map((w) => `- ${w}`),
    '',
    'สไตล์ (ให้เหมือนภาพโฆษณาชุดเดิมของร้าน):',
    ...backgroundLines(input.background ?? 'sea', pal, toneLabel),
    ...(products.length
      ? [`- สินค้ายืนบนแท่นทรงกระบอกสีขาว ขอบบนสี ${pal.ring} มีเงานุ่มใต้สินค้า`, '- ใช้รูปสินค้าจริงที่แนบมาเท่านั้น ตัดพื้นขาวออก ห้ามวาดใหม่ ห้ามเปลี่ยนฉลาก สี หรือรูปทรงบรรจุภัณฑ์']
      : []),
    `- ตัวอักษรไทยฟอนต์ IBM Plex Sans Thai ตัวหนา สี ${pal.ink} · คำเน้นสี ${pal.accent}${badge ? ` · ป้ายสีหลัก ${pal.badge} ตัวอักษรขาว` : ''}`,
    '- ไม่มีไล่เฉดบนตัวอักษร/ป้าย ไม่มีขอบเรืองแสง ไม่อ้างรางวัลที่ไม่ได้ระบุในข้อความ ไม่ชวนไปซื้อช่องทางอื่น ไม่มีโลโก้แบรนด์อื่น',
    '',
    'ข้อความในภาพ (สะกดตามนี้ทุกตัวอักษร):',
    `- หัวเรื่อง 2 บรรทัด: "${plain(head)}"${hi.length ? ` — เน้นสีคำ ${hi.join(' ')}` : ''}`,
    ...(text.sub.trim() ? [`- บรรทัดรอง (ตัวเล็กกว่า): "${text.sub.trim()}"`] : []),
    ...(text.chip.trim() ? [`- ชิปพื้นขาวขอบ ${pal.ring} มุมมนเต็ม: "${text.chip.trim()}"`] : []),
    ...(badge ? [badgeLine(input.badgeStyle ?? 'circle', text.badge, pal)] : []),
    '',
    products.length
      ? `รูปสินค้า ${products.length} ชิ้น (แนบเป็นภาพรวมภาพเดียวแล้ว เรียงตามหมายเลข · ลิงก์สำรองด้านล่าง):`
      : badge
        ? 'ไม่มีรูปสินค้า — ขยายป้ายให้ใหญ่วางแทนตำแหน่งสินค้า ห้ามวาดสินค้าขึ้นเอง'
        : 'ยังไม่ได้เลือกสินค้า — เว้นพื้นที่สินค้าไว้',
    ...products.map((p, i) => `${i + 1}. ${p.name} — ${p.url}`),
  ].join('\n');
}

/** บรรทัดป้ายในคำสั่ง AI — คูปองบอกสองฝั่งแยกกัน */
function badgeLine(style: AdBadgeStyle, raw: string, pal: { badge: string; ring: string; ink: string }): string {
  const spec = AD_BADGE_STYLES[style];
  if (style === 'coupon') {
    const c = couponParts(raw);
    if (!c) return '';
    const right = c.right ? `"${c.right}" ตัวใหญ่ หนา สี ${pal.badge}` : 'เว้นว่างเป็นต้นตั๋ว';
    return `- ${spec.prompt} (ซ้ายสี ${pal.badge}): ฝั่งซ้าย "${c.left}" ตัวหนาสีขาว · ฝั่งขวา ${right}`;
  }
  const b = badgeParts(raw);
  return b ? `- ${spec.prompt} แบนสีเรียบ: ${b.top ? `"${b.top}" ตัวเล็ก ` : ''}"${b.big}" ตัวใหญ่` : '';
}
