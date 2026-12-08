import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { findPromotion } from '@/lib/db/promotions';
import { PromotionForm } from '@/components/admin/promotion-form';

export const metadata = { title: 'แก้ไขโปรโมชัน' };

export default async function EditPromotionPage({ params }: PageProps<'/admin/promotions/[id]'>) {
  await requirePermission('promotion.manage');
  const { id } = await params;
  const [promotion, categories, products] = await Promise.all([findPromotion(id), listCategories(), listProducts({ sort: 'name' })]);
  if (!promotion) notFound();

  return (
    <div>
      <h1 className="sr-only">แก้ไขโปรโมชัน</h1>
      <PromotionForm promotion={promotion} categories={categories} products={products} serverNow={new Date().toISOString()} />
    </div>
  );
}
