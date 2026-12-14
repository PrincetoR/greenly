/**
 * ธีมสีทั้งร้าน — รายการสีที่ปรับได้จากหลังบ้าน (/admin/theme)
 * ค่าเริ่มต้นต้องตรงกับ :root ใน globals.css เสมอ (แก้ที่หนึ่งต้องแก้อีกที่) — ร้านที่ยังไม่ตั้งธีมจะเห็นสีจาก CSS ตรง ๆ
 * pure: ไม่ import อะไร ใช้ได้ทั้ง server/client/test
 */

/**
 * สีสื่อโฆษณา = สีพื้นทึบโทนพาสเทล สว่างเท่าสีหลักฟ้า/ชมพูของเว็บ (OKLCH L ~0.78 · ตัวอักษรขาวบนพื้นได้แบบสติกเกอร์ 12.12)
 * พื้นอ่อนและตัวอักษรเข้มของแต่ละสีคิดจากสีนี้ด้วย `mediaTone()` — แก้สีเดียวแล้วชุดตามกันเอง
 * `use` = หมวดสินค้า Giffarine ที่ควรใช้สีนี้ (หลังบ้าน "ออกแบบ" หยิบสีตามหมวด)
 * (พี่ต่อ 2026-12-14: ชุดเดิมเข้มกว่าโทนเว็บ — เปลี่ยนเป็นชุดนี้)
 * ชมพูซากุระ/ฟ้าอควา ตั้งต้นเท่าชมพู/ฟ้าของเว็บ แต่เป็นสีของตัวเอง แก้แยกจากสีเว็บได้ (พี่ต่อ 2026-12-14)
 */
export const MEDIA_COLOR_TOKENS = [
  { key: 'media-aqua', group: 'media', label: 'ฟ้าอควา', use: 'เครื่องดื่ม · ส่งฟรี · ภาพรวมร้าน', value: '#85cfd1' },
  { key: 'media-sakura', group: 'media', label: 'ชมพูซากุระ', use: 'ลิปและริมฝีปาก · ดูแลผิวหน้า · ส่วนลดและโปรโมชัน', value: '#ff8399' },
  { key: 'media-lavender', group: 'media', label: 'ม่วงลาเวนเดอร์', use: 'แต่งหน้า · น้ำหอม · ของใหม่', value: '#c1a9ee' },
  { key: 'media-blue', group: 'media', label: 'ฟ้าบลูเบลล์', use: 'ระงับกลิ่นกาย · ดูแลเส้นผม · ของใช้ในบ้าน', value: '#93baed' },
  { key: 'media-mint', group: 'media', label: 'เขียวมิ้นต์', use: 'ดูแลช่องปาก · อาบน้ำและดูแลผิวกาย', value: '#7ad6b7' },
  { key: 'media-matcha', group: 'media', label: 'เขียวใบชา', use: 'สมุนไพร · เกษตร · มัทฉะ', value: '#a6cc80' },
  { key: 'media-butter', group: 'media', label: 'เหลืองนวล', use: 'อาหารเสริม · แม่และเด็ก', value: '#eccf75' },
  { key: 'media-peach', group: 'media', label: 'ส้มพีช', use: 'อาหารและขนม', value: '#f0ad7f' },
  { key: 'media-latte', group: 'media', label: 'น้ำตาลลาเต้', use: 'กาแฟ', value: '#cbaa8e' },
] as const satisfies readonly ThemeTokenDef[];

export type MediaKey = (typeof MEDIA_COLOR_TOKENS)[number]['key'];

export const THEME_TOKENS = [
  { key: 'aqua-splash', group: 'brand', label: 'สีหลัก', use: 'แถบบนสุด ปุ่มหลัก ปุ่มใส่ตะกร้า วงกลมไอคอน เส้นใต้เมนู', value: '#85cfd1' },
  { key: 'aqua-deep', group: 'brand', label: 'สีหลักเข้ม', use: 'ลิงก์ "ดูทั้งหมด" และตัวอักษรตอนชี้', value: '#4aaeb3' },
  { key: 'brand', group: 'brand', label: 'สีหลักเข้มมาก', use: 'ตัวอักษรเน้น ลิงก์ โลโก้ส่วนหน้า', value: '#0d747c', pair: { on: 'surface', label: 'บนพื้นหลังหลัก' } },

  { key: 'surface', group: 'surface', label: 'พื้นหลังหลัก', use: 'การ์ด header ป๊อปอัป ช่องกรอก', value: '#ffffff' },
  { key: 'surface-alt', group: 'surface', label: 'พื้นหลังรอง', use: 'วงกลมไอคอนที่ไม่ได้เลือก แถวที่ชี้ในตาราง', value: '#f1fafa' },
  { key: 'bg', group: 'surface', label: 'พื้นหลังเว็บ', use: 'พื้นหลังทั้งหน้า', value: '#f8fdfd' },
  { key: 'line', group: 'surface', label: 'เส้นขอบ', use: 'ขอบการ์ด ช่องกรอก เส้นคั่น', value: '#e3f1f2' },

  { key: 'ink', group: 'text', label: 'ตัวอักษรหลัก', use: 'ข้อความทั่วไป หัวข้อ', value: '#1d3b41', pair: { on: 'bg', label: 'บนพื้นหลังเว็บ' } },
  { key: 'muted', group: 'text', label: 'ตัวอักษรรอง', use: 'คำอธิบาย placeholder ตัวเลขจำนวน', value: '#58757a', pair: { on: 'surface', label: 'บนพื้นหลังหลัก' } },

  { key: 'danger', group: 'danger', label: 'สีแดงหลัก', use: 'หัวใจที่กดแล้ว ตัวเลขส่วนลด ขอบปุ่มลบ', value: '#ff8399' },
  { key: 'danger-soft', group: 'danger', label: 'สีแดงพื้นหลัง', use: 'พื้นป้ายส่วนลด ปุ่มลบ กล่องแจ้งข้อผิดพลาด', value: '#fff4f4' },
  { key: 'danger-ink', group: 'danger', label: 'สีแดงตัวอักษร', use: 'ข้อความผิดพลาด ปุ่มลบ', value: '#c2304e', pair: { on: 'danger-soft', label: 'บนสีแดงพื้นหลัง' } },

  { key: 'ok', group: 'ok', label: 'สีเขียวหลัก', use: 'ขอบปุ่มใส่ตะกร้าสำเร็จ แถบส่งฟรี', value: '#39dca8' },
  { key: 'ok-soft', group: 'ok', label: 'สีเขียวพื้นหลัง', use: 'พื้นป้าย "แสดง/เปิดขาย" กล่องแจ้งสำเร็จ', value: '#f1fcf6' },
  { key: 'ok-ink', group: 'ok', label: 'สีเขียวตัวอักษร', use: 'ข้อความสำเร็จ ป้ายสถานะเขียว', value: '#0c7a58', pair: { on: 'ok-soft', label: 'บนสีเขียวพื้นหลัง' } },

  { key: 'warn-soft', group: 'other', label: 'สีเตือนพื้นหลัง', use: 'ป้ายรอดำเนินการ สต็อกใกล้หมด', value: '#fbf3e3' },
  { key: 'warn', group: 'other', label: 'สีเตือนตัวอักษร', use: 'ข้อความในป้ายเตือน', value: '#886522', pair: { on: 'warn-soft', label: 'บนสีเตือนพื้นหลัง' } },
  { key: 'info-soft', group: 'other', label: 'สีข้อมูลพื้นหลัง', use: 'ป้ายข้อมูล กล่องแจ้งทั่วไป', value: '#eaf3f9' },
  { key: 'info', group: 'other', label: 'สีข้อมูลตัวอักษร', use: 'ข้อความในป้ายข้อมูล', value: '#446986', pair: { on: 'info-soft', label: 'บนสีข้อมูลพื้นหลัง' } },
  { key: 'star', group: 'other', label: 'ดาวรีวิว', use: 'ดาวที่เติมแล้วในหน้าสินค้า', value: '#f5b400' },

  ...MEDIA_COLOR_TOKENS,
] as const satisfies readonly ThemeTokenDef[];

interface ThemeTokenDef {
  key: string;
  group: ThemeGroup;
  label: string;
  /** ใช้ที่ไหนบ้าง — ให้คนตั้งรู้ว่าเปลี่ยนแล้วกระทบอะไร */
  use: string;
  value: string;
  /** ตัวอักษรนี้อ่านบนพื้นไหน (ชื่อ token หรือ hex) — ใช้คำนวณความอ่านง่าย */
  pair?: { on: string; label: string };
}

export type ThemeGroup = 'brand' | 'media' | 'surface' | 'text' | 'danger' | 'ok' | 'other';
export type ThemeKey = (typeof THEME_TOKENS)[number]['key'];
/** ค่าที่ร้านตั้งไว้ — เก็บเฉพาะตัวที่ต่างจากค่าเริ่มต้น */
export type ThemeColors = Partial<Record<ThemeKey, string>>;

export const THEME_GROUPS: { id: ThemeGroup; title: string }[] = [
  { id: 'brand', title: 'สีหลัก' },
  { id: 'surface', title: 'พื้นหลังและเส้นขอบ' },
  { id: 'text', title: 'ตัวอักษร' },
  { id: 'danger', title: 'สีแดง' },
  { id: 'ok', title: 'สีเขียว' },
  { id: 'other', title: 'สีอื่น ๆ' },
  { id: 'media', title: 'สีสื่อโฆษณา' },
];

export const DEFAULT_THEME = Object.fromEntries(THEME_TOKENS.map((t) => [t.key, t.value])) as Record<ThemeKey, string>;

const HEX = /^#[0-9a-f]{6}$/;

/** รับเฉพาะ #rrggbb — ค่านี้ถูกเขียนลง <style> ตรง ๆ ห้ามปล่อยข้อความอื่นผ่าน */
export function normalizeHex(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let s = input.trim().toLowerCase();
  if (!s.startsWith('#')) s = `#${s}`;
  if (/^#[0-9a-f]{3}$/.test(s)) s = `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  return HEX.test(s) ? s : null;
}

/** ตัดค่าที่ผิดรูปแบบหรือเท่าค่าเริ่มต้นทิ้ง — DB เก็บแค่ส่วนที่ร้านเปลี่ยนจริง */
export function cleanTheme(input: Record<string, unknown>): ThemeColors {
  const out: ThemeColors = {};
  for (const t of THEME_TOKENS) {
    const hex = normalizeHex(input[t.key]);
    if (hex && hex !== t.value) out[t.key] = hex;
  }
  return out;
}

export function resolveTheme(theme: ThemeColors): Record<ThemeKey, string> {
  return { ...DEFAULT_THEME, ...cleanTheme(theme) };
}

/**
 * สีที่คิดต่อจากสีอื่น — ตัวแปรที่อ้างตัวแปรอื่นถูกคำนวณ ณ element ที่ประกาศ
 * ถ้าเปลี่ยนสีหลักใน scope ย่อย (พรีวิว) ต้องประกาศซ้ำที่นั่นด้วย ไม่งั้นยังเป็นค่าของ :root
 */
const DERIVED = '--brand-bar:var(--aqua-splash);--brand-soft:color-mix(in oklch,var(--aqua-splash) 24%,var(--surface));--accent:var(--danger);--accent-soft:var(--danger-soft);--logo-accent:var(--aqua-splash)';

/** ประกาศตัวแปร CSS ของธีม — `all` = ทุกตัว (พรีวิว) ไม่งั้นเฉพาะที่ต่างจากค่าเริ่มต้น */
export function themeDeclarations(theme: ThemeColors, all = false): string {
  const src = all ? resolveTheme(theme) : cleanTheme(theme);
  const vars = Object.entries(src).map(([k, v]) => `--${k}:${v}`);
  if (!vars.length) return '';
  return [...vars, DERIVED].join(';');
}

/**
 * <style> ที่ root layout — ร้านยังไม่ตั้งธีม = สตริงว่าง (ใช้ค่าใน globals.css)
 * ใช้ html:root ให้ชนะ :root ของ globals.css โดยไม่ขึ้นกับว่า Next วาง <link> CSS ก่อนหรือหลัง
 */
export function themeCss(theme: ThemeColors): string {
  const d = themeDeclarations(theme);
  return d ? `html:root{${d}}` : '';
}

/** อัตราส่วนความต่างของสี (WCAG) — ตัวอักษรทั่วไปควร ≥ 4.5 ตัวใหญ่/ไอคอน ≥ 3 */
export function contrast(a: string, b: string): number {
  const L = (hex: string) => {
    const c = [1, 3, 5].map((i) => {
      const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [L(a), L(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** สีพื้นของคู่ตัวอักษร — `on` เป็นชื่อ token หรือ hex */
export function pairBackground(on: string, colors: Record<ThemeKey, string>): string {
  return on.startsWith('#') ? on : (colors[on as ThemeKey] ?? '#ffffff');
}

/** ตัวแปรธีมแบบ style object — พรีวิวในหลังบ้านใช้ทับเฉพาะกล่องตัวอย่าง */
export function themeStyle(theme: ThemeColors): Record<string, string> {
  return Object.fromEntries(
    themeDeclarations(theme, true)
      .split(';')
      .map((d) => {
        const i = d.indexOf(':');
        return [d.slice(0, i), d.slice(i + 1)];
      }),
  );
}

/* ---------- ชุดสีของสีสื่อโฆษณา (OKLCH) ---------- */

type Oklch = [l: number, c: number, h: number];

function toOklch(hex: string): Oklch {
  const lin = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = lin;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function fromOklch([L, C, H]: Oklch): string {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${rgb
    .map((v) => {
      const c = Math.min(1, Math.max(0, v));
      const e = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
      return Math.round(e * 255).toString(16).padStart(2, '0');
    })
    .join('')}`;
}

export interface MediaTone {
  /** พื้นทึบ (ค่าที่ตั้งไว้) */
  solid: string;
  /** พื้นอ่อนเฉดเดียวกัน — แบบช่อง "ส่วนลด" ของสติกเกอร์ 12.12 */
  soft: string;
  /** ตัวอักษร/ไอคอนบนพื้นอ่อน */
  ink: string;
  /** ตัวอักษรบนพื้นทึบ — ขาวตามกฎเว็บ ยกเว้นพื้นสว่างจนขาวจม (เหลือง) ใช้ ink */
  onSolid: string;
}

/**
 * พื้นอ่อน/ตัวอักษรเข้มจากสีพื้นทึบ — เฉด (hue) เดียวกัน ปรับแค่ความสว่าง ให้ทั้งชุดดูเป็นสีเดียว
 * ตัวอักษรเข้มบนพื้นอ่อนต้องอ่านได้ ≥ 4.5:1 (มี test)
 */
export function mediaTone(hex: string): MediaTone {
  const solid = normalizeHex(hex) ?? '#85cfd1';
  const [, c, h] = toOklch(solid);
  const soft = fromOklch([0.955, Math.min(c, 0.028), h]);
  const ink = fromOklch([0.5, Math.min(c + 0.03, 0.13), h]);
  return { solid, soft, ink, onSolid: contrast('#ffffff', solid) >= 1.6 ? '#ffffff' : ink };
}

/** ชุดสีของภาพโฆษณา (แบบภาพชุดปัจจุบันใน scripts/make-banners.mjs) — คิดจากสีสื่อโฆษณาตัวเดียว เฉดเดียวกันทั้งภาพ */
export interface AdTone {
  /** ปลายไล่ฝั่งสินค้า (พาสเทลอ่อน) */
  bg: string;
  /** กลางทางไล่ (เกือบขาว) */
  mid: string;
  /** วง คลื่น ฟอง ขอบแท่น */
  ring: string;
  /** คำเน้นในหัวเรื่อง · พื้นป้าย (ตัวขาว) */
  accent: string;
}

/**
 * ค่าความสว่างเทียบจากภาพชุดที่พี่ต่อชอบ (aqua/ชมพู/ลาเวนเดอร์/พีช — วัด OKLCH แล้ว 2026-12-14):
 * bg L≈0.91 · mid L≈0.965 · ring = สีเดิม (สว่างอย่างน้อย 0.8) · accent L≈0.69 ฉ่ำขึ้น
 */
export function adTone(hex: string): AdTone {
  const solid = normalizeHex(hex) ?? '#85cfd1';
  const [l, c, h] = toOklch(solid);
  return {
    bg: fromOklch([0.915, Math.min(c * 0.5, 0.04), h]),
    mid: fromOklch([0.966, Math.min(c * 0.2, 0.017), h]),
    ring: fromOklch([Math.max(l, 0.8), Math.min(c, 0.12), h]),
    accent: fromOklch([0.69, Math.min(Math.max(c * 1.25, c + 0.02), 0.15), h]),
  };
}
