import Link from 'next/link';
import Form from 'next/form';
import { Search } from 'lucide-react';
import { AssistantImageDownload } from '@/components/admin/assistant-image-download';
import { AssistantPrompt } from '@/components/admin/assistant-prompt';
import { StickerAssistant } from '@/components/admin/sticker-assistant';
import { ProductImage } from '@/components/product-image';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { Button, buttonStyles } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { buildAssistantPrompt } from '@/lib/assistant';
import { canAccessPath } from '@/lib/auth/roles';
import { requireSession } from '@/lib/auth/session';
import { cn } from '@/lib/cn';
import { findProduct, listProductCards } from '@/lib/db/products';
import { getTheme } from '@/lib/db/theme';
import { isUploadedImage } from '@/lib/validation/common';

export const metadata = { title: 'ออกแบบ' };

const ASSISTANT_PATH = '/admin/assistant';
const PAGE_SIZE = 6;

const TASKS = [
  {
    id: 'sticker',
    title: 'ออกแบบสติ๊กเกอร์',
    icon: 'stamps',
    description: 'เตรียมแถบโปรโมชันหรือป้ายยอดนิยมสำหรับใช้ซ้ำกับสินค้าหลายรายการ',
    href: '/admin/stamps/new',
    action: 'เปิดฟอร์มเพิ่มสติกเกอร์',
  },
  {
    id: 'advertisement',
    title: 'ออกแบบโฆษณา',
    icon: 'homepage',
    description: 'ออกแบบแบนเนอร์หรือป๊อปอัปสำหรับหน้าร้าน โดยใช้ธีมสีและรูปสินค้าที่เลือก',
    instructions: 'สร้างภาพแบนเนอร์โฆษณาแนวนอน 16:9 โดยใช้ธีมสีร้าน วางสินค้าและข้อความสำคัญในบริเวณกลางภาพ เผื่อการครอปบนหน้าจอขนาดต่าง ๆ ใช้พาดหัวสั้นและคำเชิญชวนที่อ่านง่าย',
    href: '/admin/homepage',
    action: 'เปิดหน้าโฆษณา',
  },
] as const;

export default async function AdminAssistantPage({ searchParams }: PageProps<'/admin/assistant'>) {
  const [{ role }, { task, product: productId, q, page }] = await Promise.all([requireSession(), searchParams]);
  const selected = TASKS.find(({ id }) => id === task) ?? TASKS[0];
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : '';
  const pageNumber = typeof page === 'string' && /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1;
  const selectedProductId = typeof productId === 'string' && productId.length <= 160 ? productId : undefined;
  const product = selected.id === 'advertisement' && selectedProductId ? await findProduct(selectedProductId) : undefined;
  const results = selected.id === 'advertisement' && !product
    ? await listProductCards({ q: query, activeOnly: false, limit: PAGE_SIZE + 1, offset: (pageNumber - 1) * PAGE_SIZE })
    : [];
  const categoryQuery = selectedProductId ? { product: selectedProductId } : { q: query || undefined };
  const theme = selected.id === 'sticker' || product ? await getTheme() : {};
  // สินค้าจริงสำหรับตัวอย่างสติกเกอร์บนการ์ด — แนะนำที่ยังมีของและมีรูปก่อน
  const sample = selected.id === 'sticker'
    ? (await listProductCards({ featured: true, limit: 12 })).concat(await listProductCards({ limit: 12 })).find((p) => p.stock > 0 && p.images.some(isUploadedImage)) ?? null
    : null;
  const prompt = selected.id === 'advertisement' && product ? buildAssistantPrompt(selected.instructions, product) : undefined;
  const productImages = [...new Set(product?.images.filter(isUploadedImage))];
  // ปุ่มเปิดฟอร์มของงาน — ชิดขวาในแถวปุ่ม AI Prompt (พี่ต่อ 2026-12-14)
  const formLink = canAccessPath(role, selected.href) ? (
    <Link href={selected.href} className={buttonStyles({ variant: 'secondary' })}>{selected.action}</Link>
  ) : null;

  return (
    <section aria-labelledby="assistant-title">
      <h1 id="assistant-title" className="sr-only">{metadata.title}</h1>
      <Card>
        <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-labelledby="assistant-task-menu" className="min-w-0 p-4">
            <h2 id="assistant-task-menu" className="mb-2 px-1 text-sm font-semibold text-ink">เลือกประเภทงาน</h2>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {TASKS.map(({ id, icon, title }) => {
                const active = selected.id === id;
                return (
                  <li key={id} className="min-w-0">
                    <Link
                      href={{ pathname: ASSISTANT_PATH, query: { task: id, ...categoryQuery } }}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      className={cn(sideNavRow(active), 'min-h-11', active ? 'bg-surface-alt' : 'hover:bg-surface-alt/60')}
                    >
                      <SideNavIcon active={active} icon={icon} />
                      {title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section aria-labelledby="assistant-task-title" className="min-w-0 border-t border-line p-5 lg:border-t-0 lg:border-l">
            <h2 id="assistant-task-title" className="text-lg font-semibold text-ink">{selected.title}</h2>
            <p className="mt-1 max-w-prose text-sm text-muted">{selected.description}</p>
            {selected.id === 'sticker' ? (
              <StickerAssistant theme={theme} canCreate={canAccessPath(role, '/admin/stamps/new')} sample={sample} formLink={formLink} />
            ) : product && prompt ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-ink">{product.name}</h3>
                    <p className="break-words text-xs text-muted">{product.sku}</p>
                  </div>
                  <Link href={`${ASSISTANT_PATH}?task=${selected.id}`} scroll={false} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                    เปลี่ยนสินค้า
                  </Link>
                </div>
                <AssistantImageDownload key={`images:${product.id}`} sku={product.sku} images={productImages} />
                <AssistantPrompt key={`prompt:${product.id}`} text={prompt} theme={theme} action={formLink} />
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <Form action={ASSISTANT_PATH} scroll={false} className="flex items-end gap-2">
                  <input type="hidden" name="task" value={selected.id} />
                  <Field label="เลือกสินค้า" htmlFor="assistant-product-search" className="min-w-0 flex-1">
                    <input id="assistant-product-search" name="q" key={query} type="search" defaultValue={query} maxLength={120} placeholder="ค้นหาชื่อหรือรหัสสินค้า" className="h-10 text-sm!" />
                  </Field>
                  <Button type="submit" variant="secondary">
                    <Search className="size-4" aria-hidden />
                    ค้นหา
                  </Button>
                </Form>
                {productId && <p role="status" className="text-sm text-muted">ไม่พบสินค้าที่เลือก กรุณาเลือกสินค้าใหม่</p>}
                {results.length > 0 ? (
                  <ul aria-label="รายการสินค้า" className="divide-y divide-line rounded-lg border border-line">
                    {results.slice(0, PAGE_SIZE).map(({ id, name, sku, images }) => (
                      <li key={id}>
                        <Link
                          href={{ pathname: ASSISTANT_PATH, query: { task: selected.id, product: id } }}
                          scroll={false}
                          prefetch={false}
                          className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-surface-alt"
                        >
                          <ProductImage src={images.find(isUploadedImage)} alt="" size="thumb" className="size-9 rounded-md" />
                          <span className="min-w-0 break-words text-sm font-medium">
                            {name}
                            <span className="block text-xs font-normal text-muted">{sku}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : <p className="rounded-lg border border-line px-3 py-4 text-sm text-muted">ไม่พบสินค้า</p>}
                {(pageNumber > 1 || results.length > PAGE_SIZE) && (
                  <nav aria-label="หน้ารายการสินค้า" className="flex flex-wrap justify-end gap-2">
                    {pageNumber > 1 && (
                      <Link href={{ pathname: ASSISTANT_PATH, query: { task: selected.id, q: query, page: pageNumber - 1 } }} scroll={false} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                        หน้าก่อน
                      </Link>
                    )}
                    {results.length > PAGE_SIZE && (
                      <Link href={{ pathname: ASSISTANT_PATH, query: { task: selected.id, q: query, page: pageNumber + 1 } }} scroll={false} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                        หน้าถัดไป
                      </Link>
                    )}
                  </nav>
                )}
              </div>
            )}
            {/* มีแถวปุ่มคำสั่งแล้ว ปุ่มเปิดฟอร์มไปชิดขวาในแถวนั้น (พี่ต่อ 2026-12-14) — ยังไม่เลือกสินค้าค่อยอยู่ท้ายหน้า */}
            {formLink && selected.id !== 'sticker' && !(product && prompt) && <div className="mt-4">{formLink}</div>}
          </section>
        </div>
      </Card>
    </section>
  );
}
