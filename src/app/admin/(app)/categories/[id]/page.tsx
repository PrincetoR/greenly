import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { findCategory } from '@/lib/db/categories';
import { CategoryForm } from '@/components/admin/category-form';
import { Card, CardHeader } from '@/components/ui/card';

export const metadata = { title: 'แก้ไขหมวดหมู่' };

export default async function EditCategoryPage({ params }: PageProps<'/admin/categories/[id]'>) {
  await requirePermission('catalog.manage');
  const { id } = await params;
  const category = await findCategory(id);
  if (!category) notFound();

  return (
    <Card>
      <h1 className="sr-only">แก้ไขหมวดหมู่</h1>
      <CardHeader title={`แก้ไข "${category.name}"`} />
      <div className="p-5">
        <CategoryForm category={category} />
      </div>
    </Card>
  );
}
