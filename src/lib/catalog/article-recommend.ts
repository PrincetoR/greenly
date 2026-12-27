import 'server-only';
import type { Article, Product } from '@/lib/types';
import { listProductCards, nameKeywordCounts, productsMatchingNames } from '@/lib/db/products';
import { soldQtyByProduct, topSellingProductIds } from '@/lib/db/orders';
import { bySales, pickKeywords, rankByKeywords, titleKeywords } from './article-products';

/**
 * สินค้าแนะนำท้ายหน้าอ่านบทความ (พี่ต่อ 2026-12-14)
 * 1. สินค้าที่ชื่อมีคำจากชื่อบทความ (มัทฉะ → สินค้ามัทฉะ) เรียงตามยอดขายรวม มากก่อน (เสมอกัน = คะแนนคำ)
 * 2. ไม่ครบ = เติมด้วยสินค้าขายดีของหมวดบทความตามอันดับ (ไม่มีหมวด = ขายดีทั้งร้าน) แล้วค่อยสินค้าใหม่สุดในหมวด / สินค้าแนะนำ
 * ไม่ดึงทั้งตาราง: นับคำ → id+ชื่อของตัวที่ตรง → ยอดขายของตัวที่ตรง → การ์ดเฉพาะที่เลือก
 * `keyword` = คำที่ให้คะแนนสูงสุดในสินค้าที่ตรงที่สุด — "ดูทั้งหมด" ค้นด้วยคำนี้
 */
export async function loadArticleProducts(article: Pick<Article, 'title' | 'categoryId'>, limit = 6): Promise<{ products: Product[]; keyword: string | null }> {
  const kws = titleKeywords(article.title);
  const { counts, total } = kws.length ? await nameKeywordCounts(kws) : { counts: {}, total: 0 };
  const keep = pickKeywords(counts, total);
  const ranked = rankByKeywords(await productsMatchingNames(keep), keep, counts, total, article.categoryId);
  const picked = bySales(ranked, await soldQtyByProduct(ranked.map((p) => p.id))).slice(0, limit);

  const ids = picked.map((p) => p.id);
  if (ids.length < limit) {
    // ขายดีตามอันดับก่อน แล้วค่อยของใหม่ (ร้านใหม่/หมวดที่ยังไม่มีออเดอร์)
    const top = await topSellingProductIds(null, limit * 2, article.categoryId ? { categoryId: article.categoryId } : {});
    for (const id of top) if (ids.length < limit && !ids.includes(id)) ids.push(id);
  }
  const cards = ids.length ? await listProductCards({ ids }) : [];
  const byId = new Map(cards.map((p) => [p.id, p]));
  // listProductCards เรียงใหม่สุด — คืนลำดับที่เลือก (ตัวที่ปิดขายหลุดไปเอง)
  const out = ids.map((id) => byId.get(id)).filter((p): p is Product => !!p).slice(0, limit);
  if (out.length < limit) {
    const fill = await listProductCards(article.categoryId ? { categoryId: article.categoryId, sort: 'newest', limit: limit + out.length } : { featured: true, sort: 'newest', limit: limit + out.length });
    for (const p of fill) if (out.length < limit && !out.some((o) => o.id === p.id)) out.push(p);
  }
  const best = ranked[0]?.name.toLowerCase();
  const keyword = best ? (keep.filter((k) => best.includes(k)).sort((a, b) => b.length - a.length)[0] ?? null) : null;
  return { products: out, keyword };
}
