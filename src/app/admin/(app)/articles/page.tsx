import Link from 'next/link';
import { Newspaper, Plus } from 'lucide-react';
import { requirePermission } from '@/lib/auth/session';
import { listArticles } from '@/lib/db/articles';
import { toggleArticlePublished } from '@/lib/actions/articles';
import { formatDateTime, formatDateTimeFixed } from '@/lib/datetime';
import { ArticleCover } from '@/components/shop/article-card';
import { Table, Td, Th } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { EmptyState } from '@/components/ui/empty-state';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';
import { ACTIONS_BOX, ACTIONS_TD, ACTIONS_TH, STATUS_BOX, STATUS_TD, STATUS_TH } from '@/components/admin/table-cols';

export const metadata = { title: 'บทความ' };

/** สถานะที่ลูกค้าเห็นจริง: ฉบับร่าง → ยังไม่เผยแพร่ · ตั้งเวลา → ถึงเวลาแล้วค่อยขึ้น · เผยแพร่แล้ว */
function statusOf(published: boolean, publishedAt: string, now: Date, byCustomer = false) {
  // บทความลูกค้าที่ยังไม่เปิด = ส่งมารออนุมัติ · กด "เปิด" = อนุมัติ
  if (!published) return byCustomer ? { label: 'รออนุมัติ', tone: 'warn' as const } : { label: 'ฉบับร่าง', tone: 'neutral' as const };
  if (new Date(publishedAt).getTime() > now.getTime()) return { label: 'ตั้งเวลา', tone: 'info' as const };
  return { label: 'เผยแพร่', tone: 'ok' as const };
}

export default async function AdminArticlesPage({ searchParams }: PageProps<'/admin/articles'>) {
  await requirePermission('article.manage');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const all = await listArticles();
  const articles = q ? all.filter((a) => a.title.toLowerCase().includes(q.toLowerCase())) : all;
  const now = new Date();

  return (
    <div>
      <h1 className="sr-only">บทความ</h1>
      {/* ช่องค้นหาสูง 40 เท่าปุ่มขนาดปกติ (พี่ต่อ 2026-12-10) */}
      <form className={`grid auto-rows-[2.5rem] gap-3 sm:grid-cols-[1fr_auto_auto] ${STICKY_BAR}`}>
        <StickyMeasure />
        <input type="search" name="q" defaultValue={q} placeholder="ค้นหาหัวข้อบทความ" aria-label="ค้นหาบทความ" className="h-10" />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          ค้นหา
        </Button>
        {/* กว้างเท่าปุ่มเพิ่มหน้าหมวดหมู่/สติกเกอร์/โฆษณา/โปรโมชัน (8.75rem) + ชิดซ้าย ให้ + อยู่ที่เดียวกันทุกหน้า — พี่ต่อ 2026-12-13 */}
        <Link href="/admin/articles/new" className={buttonStyles({ className: 'h-auto! min-h-10 sm:min-w-[8.75rem] sm:justify-start' })}>
          <Plus className="size-4" aria-hidden />
          เพิ่มบทความ
        </Link>
      </form>

      {sp.saved && (
        <Alert tone="ok" className="mb-3">
          บันทึกบทความแล้ว
        </Alert>
      )}

      {articles.length === 0 ? (
        <EmptyState
          icon={<Newspaper />}
          title={q ? 'ไม่พบบทความ' : 'ยังไม่มีบทความ'}
          description="เขียนบทความแรกเพื่อให้ลูกค้าอ่านเรื่องน่ารู้เกี่ยวกับสินค้า"
          action={
            <Link href="/admin/articles/new" className={buttonStyles()}>
              เพิ่มบทความ
            </Link>
          }
        />
      ) : (
        <>
          {/* ตารางบน desktop */}
          <div className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  {/* รูปปกแยกคอลัมน์ หัว "บทความ" ตรงชื่อบทความ · 2 บรรทัด ชื่อ + สรุปสั้น แบบตารางสินค้า (พี่ต่อ 2026-12-13) */}
                  <Th className="w-px" />
                  <Th className="w-full">บทความ</Th>
                  {/* วันเผยแพร่ซ่อนต่ำกว่า lg — iPad แนวตั้งตารางล้นการ์ด (สถานะบอกอยู่แล้วว่าเผยแพร่/ตั้งเวลา) */}
                  <Th className="hidden w-px pl-10 lg:table-cell">เผยแพร่</Th>
                  <Th className={STATUS_TH}>
                    <span className={STATUS_BOX}>สถานะ</span>
                  </Th>
                  <Th className={ACTIONS_TH}>
                    <span className={ACTIONS_BOX}>จัดการ</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {articles.map((a) => {
                  const s = statusOf(a.published, a.publishedAt, now, !!a.authorKey);
                  return (
                    <tr key={a.id} className="hover:bg-surface-alt/50">
                      <Td>
                        <span className="block w-16 overflow-hidden rounded-md">
                          <ArticleCover src={a.cover} alt="" />
                        </span>
                      </Td>
                      <Td className="max-w-0">
                        <Link href={`/admin/articles/${a.id}`} title={a.title} className="block truncate leading-6 font-medium hover:text-aqua-deep">
                          {a.title}
                        </Link>
                        <p title={a.excerpt} className="truncate text-xs text-muted">
                          {a.authorKey && <span className="font-medium text-aqua-deep">ลูกค้า · {a.author} · </span>}
                          {a.excerpt}
                        </p>
                      </Td>
                      <Td className="hidden pl-10 text-sm whitespace-nowrap text-muted tabular-nums lg:table-cell">{formatDateTimeFixed(a.publishedAt)}</Td>
                      <Td className={STATUS_TD}>
                        <span className={STATUS_BOX}>
                          <Badge tone={s.tone}>{s.label}</Badge>
                        </span>
                      </Td>
                      <Td className={ACTIONS_TD}>
                        <div className={ACTIONS_BOX}>
                          <RowActions id={a.id} published={a.published} />
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>

          {/* card list บนมือถือ */}
          <ul className="flex flex-col gap-3 md:hidden">
            {articles.map((a) => {
              const s = statusOf(a.published, a.publishedAt, now, !!a.authorKey);
              return (
                <li key={a.id} className="cap rounded-card bg-surface border border-line"><div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{a.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {a.authorKey && `ลูกค้า · ${a.author} · `}
                        {formatDateTime(a.publishedAt)}
                      </p>
                    </div>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <RowActions id={a.id} published={a.published} />
                  </div>
                </div></li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function RowActions({ id, published }: { id: string; published: boolean }) {
  return (
    // แก้ไขขึ้นก่อนเหมือนตารางอื่น — หัว "จัดการ" ตรงปุ่มแรกทุกหน้า (พี่ต่อ 2026-12-13)
    <div className="flex gap-1">
      <Link href={`/admin/articles/${id}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        แก้ไข
      </Link>
      <form action={toggleArticlePublished}>
        <input type="hidden" name="id" value={id} />
        {/* ปิด/เปิด เหมือนตารางสินค้า (พี่ต่อ 2026-12-13 — เดิม พักไว้/เผยแพร่ ยาวจนคอลัมน์จัดการทุกหน้าต้องเว้นที่) · ซ้อนสองคำ ปุ่มกว้างคงที่ */}
        {/* ปิด = แดงละมุนแบบปุ่มปิดของตารางสินค้า · เปิด = ghost ขอบใส (กว้างเท่ากัน) */}
        <Button type="submit" variant={published ? 'danger' : 'ghost'} size="sm" className={published ? 'border border-danger/50 text-danger!' : 'border border-transparent'}>
          <span className="grid justify-items-center">
            <span className={cn('col-start-1 row-start-1', !published && 'invisible')} aria-hidden={!published || undefined}>
              ปิด
            </span>
            <span className={cn('col-start-1 row-start-1', published && 'invisible')} aria-hidden={published || undefined}>
              เปิด
            </span>
          </span>
        </Button>
      </form>
    </div>
  );
}
