import 'server-only';
import { cache } from 'react';
import { loadStamps } from '@/lib/db/stamps';
import { getTheme } from '@/lib/db/theme';
import { collectionProducts } from '@/lib/catalog/collection-products';
import { needsGroupMembers, type StampGroupMembers } from '@/lib/stamps';
import { resolveStamps, type ShownStamp } from '@/lib/sticker-art';
import type { Product } from '@/lib/types';

/**
 * ของที่ต้องใช้วาดสติกเกอร์ทั้งหน้า — คิดครั้งเดียวต่อคำขอ (cache) การ์ดหลายสิบใบใช้ชุดเดียวกัน
 * อันดับขายดี/สินค้าใหม่ดึงเฉพาะเมื่อมีสติกเกอร์ที่เปิดใช้ผูกกลุ่มนั้น (ชุดเดียวกับหน้า /products/bestsellers|new)
 */
export const loadStampContext = cache(async () => {
  const all = await loadStamps();
  const need = needsGroupMembers(all);
  const [best, fresh, theme] = await Promise.all([
    need.bestsellers ? collectionProducts('bestsellers') : Promise.resolve([]),
    need.fresh ? collectionProducts('new') : Promise.resolve([]),
    all.some((s) => s.active && s.design) ? getTheme() : Promise.resolve({}),
  ]);
  const members: StampGroupMembers = { bestsellerRank: new Map(best.map((p, i) => [p.id, i + 1])), newIds: new Set(fresh.map((p) => p.id)) };
  return { all, theme, members };
});

export async function shownStampsFor(product: Product): Promise<ShownStamp[]> {
  const { all, theme, members } = await loadStampContext();
  return resolveStamps(product, all, theme, members);
}
