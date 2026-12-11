import { notFound } from 'next/navigation';
import { listCategories } from '@/lib/db/categories';
import { ProductListing, parseSort } from '@/components/shop/product-listing';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { loadPromotionContext } from '@/lib/promotions/service';
import { collectionOf, isCollection } from '@/lib/catalog/collections';
import { collectionListing } from '@/lib/catalog/collection-products';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export async function generateMetadata({ params }: PageProps<'/products/[collection]'>) {
  const { collection } = await params;
  return { title: isCollection(collection) ? collectionOf(collection).label : 'สินค้า' };
}

/** สินค้าแนะนำ / ขายดี / ใหม่ — โครงเดียวกับหน้าหมวด (พี่ต่อ 2026-12-10: อยู่ในแผงข้างต่อจาก "ทั้งหมด") */
export default async function CollectionPage({ params, searchParams }: PageProps<'/products/[collection]'>) {
  const { collection } = await params;
  if (!isCollection(collection)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = parseSort(sp.sort);
  const sortChosen = typeof sp.sort === 'string';
  const [products, categories, ctx] = await Promise.all([collectionListing(collection, { q, sort, sortChosen }), listCategories({ activeOnly: true }), loadPromotionContext()]);

  return (
    <ProductListing
      title={collectionOf(collection).label}
      products={products}
      categories={categories}
      collection={collection}
      rankOrder={collection === 'bestsellers' && !sortChosen}
      q={q}
      sort={sort}
      basePath={`/products/${collection}`}
      version={ctx.now.getTime()}
      renderCard={(p, i) => <PromoProductCard key={p.id} product={p} ctx={ctx} priority={i < 4} />}
    />
  );
}
