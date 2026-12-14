import { requirePermission } from '@/lib/auth/session';
import { StampForm } from '@/components/admin/stamp-form';
import { StampProducts } from '@/components/admin/stamp-products';
import { Card, CardHeader } from '@/components/ui/card';
import { listCategories } from '@/lib/db/categories';
import { sampleProductImage } from '@/lib/db/products';
import { getTheme } from '@/lib/db/theme';

export const metadata = { title: 'เพิ่มสติกเกอร์' };

export default async function NewStampPage({ searchParams }: PageProps<'/admin/stamps/new'>) {
  await requirePermission('catalog.manage');
  // ?draft=1 = มาจากปุ่ม "ใช้ภาพนี้เป็นสติกเกอร์" ในหน้าออกแบบ — ฟอร์มอ่านร่างจาก sessionStorage · ยกเลิกกลับหน้าออกแบบ
  const fromDesign = (await searchParams).draft === '1';
  const [categories, sample, theme] = await Promise.all([listCategories(), sampleProductImage(), getTheme()]);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">เพิ่มสติกเกอร์</h1>
      <Card>
        <CardHeader title="เพิ่มสติกเกอร์ใหม่" />
        <div className="p-5">
          <StampForm sampleImage={sample} draft={fromDesign} theme={theme} />
        </div>
      </Card>
      {/* เลือกสินค้าได้ตั้งแต่ตอนสร้าง (พี่ต่อ 2026-12-11) — เก็บไว้ในหน้า แล้วผูกตอนกดเพิ่มสติกเกอร์ */}
      <StampProducts formId="stamp-form" categories={categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon }))} />
    </div>
  );
}
