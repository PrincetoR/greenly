import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listStamps } from '@/lib/db/stamps';
import { ProductForm } from '@/components/admin/product-form';

export const metadata = { title: 'เพิ่มสินค้า' };

export default async function NewProductPage() {
  await requirePermission('catalog.manage');
  const [categories, stamps] = await Promise.all([listCategories(), listStamps({ activeOnly: true })]);
  return (
    <div>
      {/* ไม่แสดงหัวหน้า เหมือนหน้ารายการสินค้า (พี่ต่อสั่ง 2026-12-08) */}
      <h1 className="sr-only">เพิ่มสินค้า</h1>
      <ProductForm categories={categories} stamps={stamps} />
    </div>
  );
}
