import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listStamps } from '@/lib/db/stamps';
import { findProduct } from '@/lib/db/products';
import { ProductForm } from '@/components/admin/product-form';

export const metadata = { title: 'แก้ไขสินค้า' };

export default async function EditProductPage({ params }: PageProps<'/admin/products/[id]'>) {
  await requirePermission('catalog.manage');
  const { id } = await params;
  const [product, categories, stamps] = await Promise.all([findProduct(id), listCategories(), listStamps({ activeOnly: true })]);
  if (!product) notFound();

  return (
    <div>
      <h1 className="sr-only">แก้ไขสินค้า</h1>
      <ProductForm product={product} categories={categories} stamps={stamps} />
    </div>
  );
}
