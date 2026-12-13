import 'server-only';
import { listProductCards } from '@/lib/db/products';
import type { Product, Promotion } from '@/lib/types';

/**
 * สินค้าที่การ์ดโปรต้องใช้ (ชื่อสินค้าในโปร · จำนวนสินค้าต่อหมวดในโปร · Flash Sale)
 * = สินค้าที่ระบุในโปร + สินค้าทุกตัวในหมวดที่ระบุ (รวมที่ปิดขาย เหมือน listProducts() เดิม) — ไม่ใช่ทั้งร้าน
 * wholeStore = มีโปรทั้งร้านที่ต้องคิดราคาทุกสินค้า (Flash Sale) → ดึงทั้งร้านแต่เฉพาะช่องที่การ์ดใช้
 */
export async function productsForPromotions(promotions: Promotion[], { wholeStore = false } = {}): Promise<Product[]> {
  if (wholeStore && promotions.some((p) => p.scope.kind === 'all')) return listProductCards({ activeOnly: false });
  const ids = [...new Set(promotions.flatMap((p) => (p.scope.kind === 'products' ? p.scope.ids : [])))];
  const categories = [...new Set(promotions.flatMap((p) => (p.scope.kind === 'categories' ? p.scope.ids : [])))];
  const [byId, inCategories] = await Promise.all([
    listProductCards({ ids, activeOnly: false }),
    listProductCards({ scope: { kind: 'categories', ids: categories }, activeOnly: false }),
  ]);
  const seen = new Set(inCategories.map((p) => p.id));
  return [...inCategories, ...byId.filter((p) => !seen.has(p.id))];
}
