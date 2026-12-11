import { giffarineCategory, type GiffarineCategoryKey } from './categories';

/**
 * ผูกรายการในออเดอร์ที่ชี้สินค้าซึ่งไม่มีแล้ว (ออเดอร์สาธิตสมัย mockup) เข้ากับสินค้า Giffarine จริง — pure
 * พี่ต่อ 2026-12-10: "สินค้าขายดีปรับข้อมูลให้เชื่อมโยงด้วย" — ไม่งั้นยอดขาย/ขายแล้ว/สินค้าขายดีเป็นศูนย์ทั้งร้าน
 *
 * ตัวเดิมหนึ่งตัว → สินค้าจริงหนึ่งตัว (ไม่ซ้ำกัน) เลือกจากหมวดที่ชื่อเดิมบอก แล้วราคาใกล้ราคาในออเดอร์ที่สุด
 * ราคาในออเดอร์ไม่แก้ (ยอดรวมของออเดอร์ต้องตรงเหมือนเดิม) จึงเลือกตัวที่ราคาใกล้ ให้ประวัติดูสมจริง
 */
export interface OrphanProduct {
  productId: string;
  name: string;
  /** ราคาต่อชิ้นในออเดอร์ (สตางค์) */
  unitPrice: number;
}
export interface RelinkCandidate {
  id: string;
  name: string;
  image: string | null;
  price: number;
  category: GiffarineCategoryKey;
}

export function planRelink(orphans: OrphanProduct[], candidates: RelinkCandidate[]): Map<string, RelinkCandidate> {
  const used = new Set<string>();
  const plan = new Map<string, RelinkCandidate>();
  // เรียงตาม id เดิม ให้รันซ้ำได้คู่เดิมทุกครั้ง
  for (const o of [...orphans].sort((a, b) => a.productId.localeCompare(b.productId))) {
    const key = giffarineCategory(o.name, null);
    const free = candidates.filter((c) => !used.has(c.id));
    const pool = free.some((c) => c.category === key) ? free.filter((c) => c.category === key) : free;
    let best: RelinkCandidate | undefined;
    for (const c of pool) {
      const d = Math.abs(c.price - o.unitPrice);
      const bd = best ? Math.abs(best.price - o.unitPrice) : Infinity;
      if (d < bd || (d === bd && best && c.id < best.id)) best = c;
    }
    if (!best) break;
    used.add(best.id);
    plan.set(o.productId, best);
  }
  return plan;
}
