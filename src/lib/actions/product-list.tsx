'use server';

import { z } from 'zod';
import { findCategoryBySlug } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { loadPromotionContext } from '@/lib/promotions/service';
import { matchesScope } from '@/lib/pricing/quote';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { parseSort } from '@/components/shop/sort-options';
import { isCollection } from '@/lib/catalog/collections';
import { collectionListing } from '@/lib/catalog/collection-products';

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

/** การ์ดชุดถัดไปของหน้ารายการ (ข้อมูลสาธารณะ ไม่ต้อง login) — เงื่อนไขต้องตรงกับที่หน้า /products ใช้ */
export async function loadMoreProducts(raw: ListingQuery & { offset: number; limit: number }) {
  const { categorySlug, collection, q, sort, promoId, offset, limit } = input.parse(raw);
  if (collection) {
    if (!isCollection(collection)) return { cards: [], count: 0, total: 0 };
    // sortChosen: หน้า /products/bestsellers ส่ง sort มาเสมอ — 'rank' = ยังไม่ได้เลือก ใช้อันดับยอดขาย
    const [list, ctx] = await Promise.all([collectionListing(collection, { q, sort: parseSort(sort), sortChosen: sort !== 'rank' }), loadPromotionContext()]);
    const slice = list.slice(offset, offset + limit);
    return { cards: slice.map((p) => <PromoProductCard key={p.id} product={p} ctx={ctx} />), count: slice.length, total: list.length };
  }
  const category = categorySlug ? await findCategoryBySlug(categorySlug) : undefined;
  if (categorySlug && !category?.active) return { cards: [], count: 0, total: 0 };
  const [all, ctx] = await Promise.all([
    listProducts({ q, categoryId: category?.id, activeOnly: true, sort: parseSort(sort) }),
    loadPromotionContext(),
  ]);
  const promo = promoId ? ctx.promotions.find((p) => p.id === promoId) : undefined;
  const products = promo ? all.filter((p) => matchesScope(promo, p)) : all;
  const slice = products.slice(offset, offset + limit);
  return { cards: slice.map((p) => <PromoProductCard key={p.id} product={p} ctx={ctx} />), count: slice.length, total: products.length };
}
