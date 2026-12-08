import { requirePermission } from '@/lib/auth/session';
import { CategoryForm } from '@/components/admin/category-form';
import { Card, CardHeader } from '@/components/ui/card';

export const metadata = { title: 'เพิ่มหมวดหมู่' };

export default async function NewCategoryPage() {
  await requirePermission('catalog.manage');
  return (
    <Card>
      <h1 className="sr-only">เพิ่มหมวดหมู่</h1>
      <CardHeader title="เพิ่มหมวดหมู่ใหม่" />
      <div className="p-5">
        <CategoryForm />
      </div>
    </Card>
  );
}
