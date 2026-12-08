import Link from 'next/link';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { listProducts } from '@/lib/db/products';
import { deleteCategory } from '@/lib/actions/catalog';
import { Table, Td, Th } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FolderOpen, Plus } from 'lucide-react';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { CategoryIcon } from '@/components/category-icon';
import { ProductImage } from '@/components/product-image';
import { STICKY_BAR } from '@/components/admin/sticky-bar';

export const metadata = { title: 'หมวดหมู่' };

export default async function CategoriesPage({ searchParams }: PageProps<'/admin/categories'>) {
  await requirePermission('catalog.manage');
  const sp = await searchParams;
  const { error, count } = sp;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const [all, products] = await Promise.all([listCategories(), listProducts()]);
  const categories = q ? all.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : all;
  const countOf = (id: string) => products.filter((p) => p.categoryId === id).length;

  return (
    <div>
      {/* ไม่แสดงหัวหน้า เหมือนหน้าสินค้า (พี่ต่อสั่ง 2026-12-08) */}
      <h1 className="sr-only">หมวดหมู่</h1>

      <form className={`grid gap-3 sm:grid-cols-[1fr_auto_auto] ${STICKY_BAR}`}>
        <input type="search" name="q" defaultValue={q} placeholder="ค้นหาหมวดหมู่" aria-label="ค้นหาหมวดหมู่" />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          กรอง
        </Button>
        <Link href="/admin/categories/new" className={buttonStyles({ className: 'h-auto! min-h-10' })}>
          <Plus className="size-4" aria-hidden />
          เพิ่มหมวดหมู่
        </Link>
      </form>

      {sp.saved && (
        <Alert tone="ok" className="mb-3">
          บันทึกหมวดหมู่แล้ว
        </Alert>
      )}
      {error === 'inuse' && (
        <Alert tone="warn" className="mb-3">
          ลบไม่ได้ — มีสินค้า {count} รายการอยู่ในหมวดนี้ ย้ายสินค้าออกก่อน
        </Alert>
      )}

      {categories.length === 0 && <EmptyState icon={<FolderOpen />} title="ไม่พบหมวดหมู่" description={q ? 'ลองเปลี่ยนคำค้น' : 'เริ่มจากเพิ่มหมวดหมู่แรก'} />}

      {/* ตารางบน desktop */}
      <div className={categories.length ? 'hidden md:block' : 'hidden'}>
        <Table>
          <thead>
            <tr>
              <Th className="w-16">ลำดับ</Th>
              <Th>ชื่อ</Th>
              <Th className="text-right">สินค้า</Th>
              <Th>สถานะ</Th>
              <Th className="w-40" />
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-surface-alt/50">
                <Td className="text-muted">{c.sortOrder}</Td>
                <Td className="font-medium">
                  <span className="flex items-center gap-3">
                    {c.image ? (
                      <ProductImage src={c.image} alt="" fit="contain" className="size-9" />
                    ) : (
                      <span className="flex size-9 items-center justify-center rounded-md bg-sea text-white" aria-hidden>
                        <CategoryIcon icon={c.icon} className="size-5" />
                      </span>
                    )}
                    {c.name}
                  </span>
                </Td>
                <Td className="text-right">{countOf(c.id)}</Td>
                <Td>{c.active ? <Badge tone="ok">แสดง</Badge> : <Badge>ซ่อน</Badge>}</Td>
                <Td>
                  <RowActions id={c.id} name={c.name} inUse={countOf(c.id) > 0} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* card list บนมือถือ */}
      <ul className="flex flex-col gap-3 md:hidden">
        {categories.map((c) => (
          <li key={c.id} className="rounded-card bg-surface p-4 border border-line">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{c.name}</p>
              </div>
              {c.active ? <Badge tone="ok">แสดง</Badge> : <Badge>ซ่อน</Badge>}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-muted">
                ลำดับ {c.sortOrder} · สินค้า {countOf(c.id)}
              </span>
              <RowActions id={c.id} name={c.name} inUse={countOf(c.id) > 0} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RowActions({ id, name, inUse }: { id: string; name: string; inUse: boolean }) {
  return (
    <div className="flex justify-end gap-1">
      <Link href={`/admin/categories/${id}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        แก้ไข
      </Link>
      <form action={deleteCategory}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton
          variant="danger"
          size="sm"
          disabled={inUse}
          title={inUse ? 'ย้ายสินค้าออกจากหมวดก่อน' : undefined}
          message={`ลบหมวดหมู่ "${name}" ?`}
        >
          ลบ
        </ConfirmButton>
      </form>
    </div>
  );
}
