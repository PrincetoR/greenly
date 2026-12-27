import type { Product, Stamp, StampCollection, StampCorner, StampGroups } from '@/lib/types';

/**
 * สติกเกอร์ — pure (ใช้ได้ทั้ง server และ client)
 * สินค้าได้ตราจาก 2 ทาง: ตราที่ตั้ง "ใช้กับทุกสินค้า" และตราที่ติ๊กเลือกในหน้าสินค้า (product.stampIds)
 */
export const STAMP_CORNERS: { value: StampCorner; label: string }[] = [
  // ฟอร์มวางเป็นกริด 4 คอลัมน์ตามลำดับนี้ — แถบขึ้นก่อนซ้าย (พี่ต่อ 2026-12-12)
  { value: 'top-full', label: 'แถบบน' },
  { value: 'top-left', label: 'ซ้ายบน' },
  { value: 'top-center', label: 'กลางบน' },
  { value: 'top-right', label: 'ขวาบน' },
  { value: 'bottom-full', label: 'แถบล่าง' },
  { value: 'bottom-left', label: 'ซ้ายล่าง' },
  { value: 'bottom-center', label: 'กลางล่าง' },
  { value: 'bottom-right', label: 'ขวาล่าง' },
];

/** แถบบน/ล่าง = แถบยาวชิดขอบรูปทั้งแถว (แถบโปรแบบ 12.12 ส่งฟรี ส่วนลด) — ไม่ใช้ขนาด ไม่เว้นขอบ */
export const isFullStamp = (corner: StampCorner) => corner.endsWith('-full');

export const STAMP_IMAGE_SIZES = {
  strip: { width: 1200, height: 176 },
  badge: { width: 400, height: 400 },
} as const;

export const STAMP_SIZES: { value: number; label: string }[] = [
  { value: 10, label: 'จิ๋ว' },
  { value: 12, label: 'เล็กมาก' },
  { value: 14, label: 'เล็ก' },
  { value: 18, label: 'กลาง' },
  { value: 24, label: 'ใหญ่' },
  { value: 30, label: 'ใหญ่มาก' },
  // ริบบิ้นเฉียงมุมกินแค่สามเหลี่ยมมุมภาพ ต้องใหญ่กว่าป้ายอื่นถึงอ่านออก (พี่ต่อ 2026-12-14)
  { value: 40, label: 'ใหญ่พิเศษ' },
];

export const isStampCorner = (v: string): v is StampCorner => STAMP_CORNERS.some((c) => c.value === v);

/**
 * ตำแหน่ง/ขนาดของตราในกรอบรูป — วางชิดขอบรูปเสมอ ระยะห่างขอบมาจากขอบโปร่งใสในภาพ PNG เอง (พี่ต่อ 2026-12-14 เลิกตัวเลือก "ชิดขอบรูป")
 * ป้ายที่ควรลอยห่างขอบ ภาพต้องเว้นขอบมาในตัว (หน้าออกแบบวาด/สั่ง AI ให้แล้ว · โลโก้ Giffarine `-2.png`) · ริบบิ้น/ป้ายราคา/คูปอง/แถบ ชนขอบพอดี
 * เต็มแถว = กว้างเต็ม · กลาง = กึ่งกลางแนวนอน
 */
export function stampStyle(s: Pick<Stamp, 'corner' | 'size'>): React.CSSProperties {
  const [v, h] = s.corner.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right' | 'full'];
  if (h === 'full') return { width: '100%', [v]: 0, left: 0 };
  return h === 'center' ? { width: `${s.size}%`, [v]: 0, left: '50%', transform: 'translateX(-50%)' } : { width: `${s.size}%`, [v]: 0, [h]: 0 };
}

/** ช่วงแนวนอน (% ของความกว้างรูป) ที่สติกเกอร์กิน — ใช้ตัดสินว่าสองตัวบนขอบเดียวกันทับกันไหม */
function stampSpan(s: Pick<Stamp, 'corner' | 'size'>): [number, number] {
  const h = s.corner.split('-')[1];
  if (h === 'full') return [0, 100];
  if (h === 'left') return [0, s.size];
  if (h === 'right') return [100 - s.size, 100];
  return [50 - s.size / 2, 50 + s.size / 2];
}

/**
 * สติกเกอร์ที่ทับกันให้เหลือตัวลำดับบนสุดตัวเดียว (พี่ต่อ 2026-12-27 — เดิมขึ้นทุกตัวซ้อนกัน)
 * รับรายการที่เรียงตามลำดับแล้ว (เลขน้อย = สำคัญกว่า) · ทับ = อยู่ขอบเดียวกัน (บน/ล่าง) และช่วงแนวนอนเหลื่อมกัน
 * เช่น มุมเดียวกัน · แถบบนกับมุมบนทุกมุม · มุมซ้ายใหญ่ล้ำเข้ากลาง — ขอบบนกับขอบล่างไม่นับว่าทับ
 */
export function withoutOverlaps<T extends Pick<Stamp, 'corner' | 'size'>>(stamps: T[]): T[] {
  const kept: T[] = [];
  for (const s of stamps) {
    const edge = s.corner.split('-')[0];
    const [a, b] = stampSpan(s);
    const clash = kept.some((k) => {
      if (k.corner.split('-')[0] !== edge) return false;
      const [c, d] = stampSpan(k);
      return a < d && c < b;
    });
    if (!clash) kept.push(s);
  }
  return kept;
}

/** สมาชิกของกลุ่มสินค้าที่เปลี่ยนตามยอดขาย/เวลา — ฝั่ง server คิดครั้งเดียวต่อคำขอ (ดู `lib/stamp-context.ts`) */
export interface StampGroupMembers {
  /** id สินค้า → อันดับขายดี (เริ่ม 1) */
  bestsellerRank: Map<string, number>;
  newIds: Set<string>;
}

export const NO_GROUP_MEMBERS: StampGroupMembers = { bestsellerRank: new Map(), newIds: new Set() };

type StampProduct = Pick<Product, 'id' | 'stampIds' | 'categoryId' | 'featured'>;

/** สินค้าอยู่ในหมวด/กลุ่มที่สติกเกอร์ผูกไว้ไหม (ผูกทั้งกลุ่ม — สินค้าที่เข้า/ออกกลุ่มทีหลังตามเอง) */
export function inStampGroups(product: StampProduct, s: Pick<Stamp, 'groups'>, members: StampGroupMembers): boolean {
  const g = s.groups;
  if (g.categoryIds.includes(product.categoryId)) return true;
  return g.collections.some((c) => (c === 'featured' ? product.featured : c === 'bestsellers' ? members.bestsellerRank.has(product.id) : members.newIds.has(product.id)));
}

/** ตราที่ต้องขึ้นบนสินค้านี้ (เฉพาะตราที่เปิดใช้): ใช้กับทุกสินค้า · ติ๊กรายสินค้า · อยู่ในหมวด/กลุ่มที่ผูกไว้ */
export function stampsForProduct(product: StampProduct, all: Stamp[], members: StampGroupMembers = NO_GROUP_MEMBERS): Stamp[] {
  return all.filter((s) => s.active && (s.applyAll || product.stampIds.includes(s.id) || inStampGroups(product, s, members)));
}

/** สติกเกอร์บางตัวผูกกลุ่มขายดี/ใหม่ หรือใช้ `{อันดับ}` — ต้องรู้สมาชิกกลุ่มก่อน (ไม่มีก็ไม่ต้องคิด) */
export function needsGroupMembers(all: Stamp[]): { bestsellers: boolean; fresh: boolean } {
  const live = all.filter((s) => s.active);
  return {
    bestsellers: live.some((s) => s.groups.collections.includes('bestsellers') || Boolean(s.design?.text.includes('{อันดับ}'))),
    fresh: live.some((s) => s.groups.collections.includes('new')),
  };
}

/**
 * กลุ่มที่ผูกได้ เขียนเป็นคีย์ข้อความเดียว (ค่าใน dropdown/ฟอร์ม/action): `cat:<id หมวด>` · `col:featured|bestsellers|new`
 * ไม่มีคำนำหน้า = id หมวด (ค่าเดิมของ dropdown หมวด)
 */
export type StampGroupRef = { kind: 'cat'; id: string } | { kind: 'col'; key: StampCollection };
export const STAMP_COLLECTIONS: StampCollection[] = ['featured', 'bestsellers', 'new'];

export function parseGroupKey(v: unknown): StampGroupRef | null {
  if (typeof v !== 'string' || !v || v.length > 80) return null;
  if (v.startsWith('col:')) {
    const key = v.slice(4) as StampCollection;
    return STAMP_COLLECTIONS.includes(key) ? { kind: 'col', key } : null;
  }
  const id = v.startsWith('cat:') ? v.slice(4) : v;
  return id ? { kind: 'cat', id } : null;
}

export const groupKey = (r: StampGroupRef) => (r.kind === 'cat' ? `cat:${r.id}` : `col:${r.key}`);

export const groupKeys = (g: StampGroups): string[] => [...g.collections.map((key) => groupKey({ kind: 'col', key })), ...g.categoryIds.map((id) => groupKey({ kind: 'cat', id }))];

export function withGroup(g: StampGroups, r: StampGroupRef, on: boolean): StampGroups {
  if (r.kind === 'cat') return { ...g, categoryIds: on ? [...new Set([...g.categoryIds, r.id])] : g.categoryIds.filter((x) => x !== r.id) };
  return { ...g, collections: on ? STAMP_COLLECTIONS.filter((c) => c === r.key || g.collections.includes(c)) : g.collections.filter((x) => x !== r.key) };
}

export const EMPTY_GROUPS: StampGroups = { categoryIds: [], collections: [] };
export const hasGroups = (g: StampGroups) => g.categoryIds.length + g.collections.length > 0;
