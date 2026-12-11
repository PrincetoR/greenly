import { requirePermission } from '@/lib/auth/session';
import { StampForm } from '@/components/admin/stamp-form';
import { StampProducts } from '@/components/admin/stamp-products';
import { Card, CardHeader } from '@/components/ui/card';
import { listCategories } from '@/lib/db/categories';

export const metadata = { title: 'เพิ่มสติกเกอร์' };

export default async function NewStampPage() {
  await requirePermission('catalog.manage');
  const categories = await listCategories();
  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">เพิ่มสติกเกอร์</h1>
      <Card>
        <CardHeader title="เพิ่มสติกเกอร์ใหม่" />
        <div className="p-5">
          <StampForm />
        </div>
      </Card>
      {/* เลือกสินค้าได้ตั้งแต่ตอนสร้าง (พี่ต่อ 2026-12-11) — เก็บไว้ในหน้า แล้วผูกตอนกดเพิ่มสติกเกอร์ */}
      <StampProducts formId="stamp-form" categories={categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon }))} />
    </div>
  );
}
