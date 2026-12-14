import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { findStamp } from '@/lib/db/stamps';
import { countProducts, listProductsWithStamp, sampleProductImage } from '@/lib/db/products';
import { StampForm } from '@/components/admin/stamp-form';
import { StampProducts } from '@/components/admin/stamp-products';
import { Card, CardHeader } from '@/components/ui/card';
import { listCategories } from '@/lib/db/categories';
import { getTheme } from '@/lib/db/theme';
import { groupKeys } from '@/lib/stamps';

export const metadata = { title: 'แก้ไขสติกเกอร์' };

export default async function EditStampPage({ params, searchParams }: PageProps<'/admin/stamps/[id]'>) {
  await requirePermission('catalog.manage');
  const { id } = await params;
  // ?draft=1 = กลับมาจาก "ใช้แบบนี้กับสติกเกอร์" ในหน้าออกแบบ — ฟอร์มเติมแบบใหม่จากร่าง (ยังไม่บันทึก)
  const { show, draft } = await searchParams;
  const stamp = await findStamp(id);
  if (!stamp) notFound();
  const [used, total, categories, sample, theme] = await Promise.all([stamp.applyAll ? Promise.resolve([]) : listProductsWithStamp(stamp.id), stamp.applyAll ? countProducts() : Promise.resolve(0), listCategories(), sampleProductImage(stamp.id), getTheme()]);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">แก้ไขสติกเกอร์</h1>
      <Card>
        <CardHeader title={`แก้ไข "${stamp.name}"`} />
        <div className="p-5">
          <StampForm stamp={stamp} sampleImage={sample} draft={draft === '1'} theme={theme} />
        </div>
      </Card>
      {/* ลิงก์ "N สินค้า" จากรายการสติกเกอร์ (?show=products#stamp-products) กางการ์ดสินค้าที่ใช้ให้ · ปกติยุบไว้ */}
      <StampProducts stampId={stamp.id} applyAll={stamp.applyAll} products={used.map((p) => ({ id: p.id, name: p.name, sku: p.sku, image: p.images[0], active: p.active }))} total={total} initialOpen={show === 'products' ? 'used' : null} categories={categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon }))} groups={groupKeys(stamp.groups)} />
    </div>
  );
}
