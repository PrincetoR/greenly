import 'server-only';
import { cache } from 'react';
import { listProductCards } from '@/lib/db/products';
import { topSellingProductIds } from '@/lib/db/orders';
import type { Product } from '@/lib/types';
import { COLLECTION_SIZE, type CollectionKey } from './collections';
import type { SortValue } from '@/components/shop/sort-options';

/**
 * สินค้าขายดี = จำนวนชิ้นที่ขายได้ 30 วันล่าสุด (นิยามเดียวกับแดชบอร์ด `topProducts` และหน้าแรก)
 * ไม่พอเต็ม 2 แถวบนจอคอม (8 ตัว) ให้นับยอดขายทั้งหมด · ตัวที่ปิดขาย/ลบไปแล้วข้าม
 * DB รวมยอดให้ (เดิมดึงออเดอร์ทุกใบมาคิด — พี่ต่อ 2026-12-13) · หน้าแรกใช้ 9 ตัวแรกของชุดนี้ (ผลเท่ากับคิด 9 ตัวแยก)
 */
export const loadBestsellers = cache(async (): Promise<{ products: Product[]; hint: string }> => {
  const pick = async (since: Date | null) => {
    // เผื่อ 20 ตัว ให้พอหลังตัดตัวที่ปิดขาย/ลบไปแล้ว
    const ids = await topSellingProductIds(since, COLLECTION_SIZE + 20);
    const byId = new Map((await listProductCards({ ids })).map((p) => [p.id, p]));
    return ids
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, COLLECTION_SIZE);
  };
  const recent = await pick(new Date(Date.now() - 30 * 86_400_000));
  if (recent.length >= 8) return { products: recent, hint: 'จัดอันดับจากยอดขายจริง 30 วันล่าสุด' };
  return { products: await pick(null), hint: 'จัดอันดับจากยอดขายจริงทั้งหมด' };
});

/** สินค้าในแต่ละกลุ่มตามลำดับของกลุ่มเอง (แนะนำ/ใหม่ = ใหม่สุดก่อน · ขายดี = อันดับยอดขาย) — cache ต่อคำขอ แผงข้างกับรายการใช้ชุดเดียวกัน */
export const collectionProducts = cache(async (key: CollectionKey): Promise<Product[]> => {
  if (key === 'featured') return listProductCards({ featured: true, sort: 'newest' });
  if (key === 'new') return listProductCards({ sort: 'newest', limit: COLLECTION_SIZE });
  return (await loadBestsellers()).products;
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
  const matched = await listProductCards({ ids: base.map((p) => p.id), q, sort });
  return key === 'bestsellers' && !sortChosen ? matched.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!) : matched;
}
