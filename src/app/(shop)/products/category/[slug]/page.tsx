import { notFound } from 'next/navigation';
import { findCategoryBySlug, listCategories } from '@/lib/db/categories';
import { listingBatch } from '@/lib/catalog/listing';
import { BATCH } from '@/lib/catalog/batch';
import { ProductListing, parseSort } from '@/components/shop/product-listing';
import { PromoProductCard } from '@/components/shop/promo-product-card';
import { loadPromotionContext } from '@/lib/promotions/service';
import { decodeSlug } from '@/lib/validation/common';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export async function generateMetadata({ params }: PageProps<'/products/category/[slug]'>) {
  const { slug } = await params;
  const category = await findCategoryBySlug(decodeSlug(slug));
  return { title: category?.name ?? 'หมวดหมู่' };
}

export default async function CategoryPage({ params, searchParams }: PageProps<'/products/category/[slug]'>) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await findCategoryBySlug(decodeSlug(slug));
  if (!category || !category.active) notFound();

  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = parseSort(sp.sort);
  const [{ items: products, total }, categories, ctx] = await Promise.all([
    listingBatch({ q, sort, categoryId: category.id }, 0, BATCH),
    listCategories({ activeOnly: true }),
    loadPromotionContext(),
  ]);

  return (
    <ProductListing
      title={category.name}
      products={products}
      total={total}
      categories={categories}
      current={category}
      q={q}
      sort={sort}
      basePath={`/products/category/${category.slug}`}
      version={ctx.now.getTime()}
      renderCard={(p, i) => <PromoProductCard key={p.id} product={p} ctx={ctx} priority={i < 4} />}
    />
  );
}
