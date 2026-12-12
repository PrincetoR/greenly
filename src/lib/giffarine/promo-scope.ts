import type { PromotionScope } from '../types';

/**
 * ผูกโปรที่ชี้หมวด/สินค้าซึ่งถูกลบตอนนำเข้า เข้ากับของใหม่ — pure
 * 2026-12-11: นำเข้า Giffarine ลง Neon แล้วโปรสาธิตยังชี้ id หมวด/สินค้า mockup → การ์ดขึ้น "สินค้าในหมวด ?" และโปรไม่ลดให้ใคร
 *
 * id ที่ยังอยู่ = คงไว้ · id ที่หายแต่รู้ว่าแทนด้วยอะไร = เปลี่ยน · ที่เหลือทิ้ง
 * ผูกไม่ได้เลยสักตัว (`empty`) = ผู้เรียกควรปิดโปรนั้น ไม่งั้นโปรค้างแบบไม่มีผลแต่ยังโชว์หน้าร้าน
 */
export function remapScope(
  scope: PromotionScope,
  live: { categories: Set<string>; products: Set<string> },
  replace: { categories: Map<string, string>; products: Map<string, string> },
): { scope: PromotionScope; changed: boolean; empty: boolean } {
  if (scope.kind === 'all') return { scope, changed: false, empty: false };
  const keep = scope.kind === 'categories' ? live.categories : live.products;
  const map = scope.kind === 'categories' ? replace.categories : replace.products;
  const ids = [...new Set(scope.ids.map((id) => (keep.has(id) ? id : map.get(id))).filter((id): id is string => !!id))];
  const changed = ids.length !== scope.ids.length || ids.some((id, i) => id !== scope.ids[i]);
  return { scope: { ...scope, ids }, changed, empty: ids.length === 0 };
}
