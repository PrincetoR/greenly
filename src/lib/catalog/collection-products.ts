import 'server-only';
import { cache } from 'react';
import { listProducts } from '@/lib/db/products';
import { listOrders } from '@/lib/db/orders';
import { topProducts } from '@/lib/analytics/categories';
import type { Order, Product } from '@/lib/types';
import { COLLECTION_SIZE, type CollectionKey } from './collections';
import type { SortValue } from '@/components/shop/sort-options';

/**
 * สินค้าขายดี = จำนวนชิ้นที่ขายได้ 30 วันล่าสุด (นิยามเดียวกับแดชบอร์ดและหน้าแรก)
 * ไม่พอเต็ม 2 แถวบนจอคอม (8 ตัว) ให้นับยอดขายทั้งหมด · ตัวที่ปิดขาย/ลบไปแล้วข้าม
 */
export function pickBestsellers(orders: Order[], active: Product[], now: Date, limit: number) {
  const byId = new Map(active.map((p) => [p.id, p]));
  const pick = (start: Date) =>
    topProducts(orders, { start, end: now }, limit + 20)
      .map((t) => byId.get(t.productId))
      .filter((p): p is Product => Boolean(p))
      .slice(0, limit);
  const recent = pick(new Date(now.getTime() - 30 * 86_400_000));
  if (recent.length >= 8) return { products: recent, hint: 'จัดอันดับจากยอดขายจริง 30 วันล่าสุด' };
  return { products: pick(new Date(0)), hint: 'จัดอันดับจากยอดขายจริงทั้งหมด' };
}

/** สินค้าในแต่ละกลุ่มตามลำดับของกลุ่มเอง (แนะนำ/ใหม่ = ใหม่สุดก่อน · ขายดี = อันดับยอดขาย) — cache ต่อคำขอ แผงข้างกับรายการใช้ชุดเดียวกัน */
export const collectionProducts = cache(async (key: CollectionKey): Promise<Product[]> => {
  if (key === 'featured') return listProducts({ activeOnly: true, featuredOnly: true, sort: 'newest' });
  const active = await listProducts({ activeOnly: true, sort: 'newest' });
  if (key === 'new') return active.slice(0, COLLECTION_SIZE);
  return pickBestsellers(await listOrders(), active, new Date(), COLLECTION_SIZE).products;
});

export async function collectionCounts(): Promise<Record<CollectionKey, number>> {
  const [featured, bestsellers, fresh] = await Promise.all([collectionProducts('featured'), collectionProducts('bestsellers'), collectionProducts('new')]);
  return { featured: featured.length, bestsellers: bestsellers.length, new: fresh.length };
}

/**
 * รายการของหน้า /products/<กลุ่ม> ตามคำค้น + การเรียง
 * ขายดีที่ยังไม่ได้เลือกการเรียงเอง = เรียงตามอันดับ (ลำดับคือความหมายของกลุ่มนี้)
 */
export async function collectionListing(key: CollectionKey, { q, sort, sortChosen }: { q: string; sort: SortValue; sortChosen: boolean }) {
  const base = await collectionProducts(key);
  if (key === 'bestsellers' && !sortChosen && !q) return base;
  const rank = new Map(base.map((p, i) => [p.id, i]));
  const matched = (await listProducts({ q, activeOnly: true, sort })).filter((p) => rank.has(p.id));
  return key === 'bestsellers' && !sortChosen ? matched.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!) : matched;
}
