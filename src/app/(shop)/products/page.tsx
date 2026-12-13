import { listCategories } from '@/lib/db/categories';
import { loadPromotionContext } from '@/lib/promotions/service';
import { listingBatch } from '@/lib/catalog/listing';
import { BATCH } from '@/lib/catalog/batch';
import { ProductListing, parseSort } from '@/components/shop/product-listing';
import { PromoProductCard } from '@/components/shop/promo-product-card';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export const metadata = { title: 'สินค้าทั้งหมด' };

export default async function ProductsPage({ searchParams }: PageProps<'/products'>) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = parseSort(sp.sort);
  const promoId = typeof sp.promo === 'string' ? sp.promo : '';
  const ctxPromise = loadPromotionContext();
  // ?promo=<id> = ดูเฉพาะสินค้าที่อยู่ใน scope ของโปรนั้น (ลิงก์จากการ์ดโปร)
  const promo = promoId ? (await ctxPromise).promotions.find((p) => p.id === promoId) : undefined;
  const [{ items: products, total }, categories, ctx] = await Promise.all([listingBatch({ q, sort, promo }, 0, BATCH), listCategories({ activeOnly: true }), ctxPromise]);

  return (
    <ProductListing
      title={promo ? promo.name : q ? `ผลการค้นหา "${q}"` : 'สินค้าทั้งหมด'}
      description={promo ? 'สินค้าที่ร่วมโปรโมชันนี้' : undefined}
      products={products}
      total={total}
      categories={categories}
      q={q}
      sort={sort}
      basePath="/products"
      promoId={promo?.id}
      version={ctx.now.getTime()}
      renderCard={(p, i) => <PromoProductCard key={p.id} product={p} ctx={ctx} priority={i < 4} />}
    />
  );
}
