'use server';

import { z } from 'zod';
import { findCategoryBySlug } from '@/lib/db/categories';
import { loadPromotionContext } from '@/lib/promotions/service';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { parseSort } from '@/components/shop/sort-options';
import { isCollection } from '@/lib/catalog/collections';
import { listingBatch } from '@/lib/catalog/listing';

const input = z.object({
  categorySlug: z.string().max(200).optional(),
  collection: z.string().max(20).optional(),
  q: z.string().max(200),
  sort: z.string().max(20),
  promoId: z.string().max(64).optional(),
  offset: z.number().int().min(0).max(100_000),
  limit: z.number().int().min(1).max(240),
});

export type ListingQuery = Omit<z.infer<typeof input>, 'offset' | 'limit'>;

/** การ์ดชุดถัดไปของหน้ารายการ (ข้อมูลสาธารณะ ไม่ต้อง login) — ใช้ `listingBatch` ตัวเดียวกับหน้า เงื่อนไขจึงตรงกันเสมอ */
export async function loadMoreProducts(raw: ListingQuery & { offset: number; limit: number }) {
  const { categorySlug, collection, q, sort, promoId, offset, limit } = input.parse(raw);
  if (collection && !isCollection(collection)) return { cards: [], count: 0, total: 0 };
  const category = categorySlug ? await findCategoryBySlug(categorySlug) : undefined;
  if (categorySlug && !category?.active) return { cards: [], count: 0, total: 0 };
  const ctx = await loadPromotionContext();
  const promo = promoId ? ctx.promotions.find((p) => p.id === promoId) : undefined;
  // sort 'rank' = หน้า /products/bestsellers ที่ยังไม่ได้เลือกการเรียงเอง ใช้อันดับยอดขาย
  const { items, total } = await listingBatch(
    { q, sort: parseSort(sort), categoryId: category?.id, promo, collection: collection && isCollection(collection) ? collection : undefined, rankOrder: sort === 'rank' },
    offset,
    limit,
  );
  return { cards: items.map((p) => <PromoProductCard key={p.id} product={p} ctx={ctx} />), count: items.length, total };
}
