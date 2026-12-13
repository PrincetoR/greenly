import 'server-only';
import { countProductCards, listProductCards, type CardQuery } from '@/lib/db/products';
import type { Product, Promotion } from '@/lib/types';
import type { CollectionKey } from './collections';
import { collectionListing } from './collection-products';
import type { SortValue } from '@/components/shop/sort-options';

export interface ListingParams {
  q: string;
  sort: SortValue;
  categoryId?: string;
  /** ?promo=<id> = เฉพาะสินค้าใน scope ของโปรนั้น */
  promo?: Promotion;
  collection?: CollectionKey;
  /** ขายดีที่ยังไม่ได้เลือกการเรียงเอง = เรียงตามอันดับยอดขาย */
  rankOrder?: boolean;
}

/**
 * การ์ดหนึ่งชุดของหน้ารายการ — หน้าแรกของรายการ (ชุดแรก) และ "โหลดต่อ" ใช้ตัวนี้ตัวเดียว เงื่อนไขจึงตรงกันเสมอ
 * DB เรียงและตัดชุดให้ (เดิมดึงสินค้าทุกตัวที่ตรงเงื่อนไขทุกช่องมาตัดใน JS ทุกครั้ง — พี่ต่อ 2026-12-13 ให้ไล่ performance)
 * กลุ่มพิเศษมีไม่เกิน 24 ตัว ตัดใน JS ได้
 */
export async function listingBatch(params: ListingParams, offset: number, limit: number): Promise<{ items: Product[]; total: number }> {
  if (params.collection) {
    const list = await collectionListing(params.collection, { q: params.q, sort: params.sort, sortChosen: !params.rankOrder });
    return { items: list.slice(offset, offset + limit), total: list.length };
  }
  const query: CardQuery = { q: params.q, sort: params.sort, categoryId: params.categoryId, scope: params.promo?.scope };
  const [items, total] = await Promise.all([listProductCards({ ...query, limit, offset }), countProductCards(query)]);
  return { items, total };
}
