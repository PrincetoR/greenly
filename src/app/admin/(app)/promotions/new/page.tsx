import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { PromotionForm } from '@/components/admin/promotion-form';

export const metadata = { title: 'สร้างโปรโมชัน' };

export default async function NewPromotionPage() {
  await requirePermission('promotion.manage');
  const [categories, products] = await Promise.all([listCategories(), listProducts({ sort: 'name' })]);
  return (
    <div>
      {/* ไม่แสดงหัวหน้า (พี่ต่อสั่ง 2026-12-08) */}
      <h1 className="sr-only">สร้างโปรโมชัน</h1>
      <PromotionForm categories={categories} products={products} serverNow={new Date().toISOString()} />
    </div>
  );
}
