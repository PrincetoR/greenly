import { Star } from 'lucide-react';
import { requirePermission } from '@/lib/auth/session';
import { countAdminReviews } from '@/lib/db/reviews';
import { loadMoreAdminReviews } from '@/lib/actions/admin-lists';
import { findReviewsPage, reviewCards, reviewRows, type AdminReviewQuery } from '@/components/admin/rows/reviews';
import { InfiniteList, MoreCards, MoreRows } from '@/components/admin/infinite-list';
import { FilterChip } from '@/components/admin/filter-chip';
import { Table, Th } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';
import { ACTIONS_BOX, ACTIONS_TH, STATUS_BOX, STATUS_TH } from '@/components/admin/table-cols';

export const metadata = { title: 'รีวิว' };

const STATUSES = [
  { key: '', label: 'ทั้งหมด' },
  { key: 'shown', label: 'แสดง' },
  { key: 'hidden', label: 'ซ่อน' },
];

/** รีวิวจากผู้ซื้อ — ขึ้นหน้าร้านทันที หน้านี้ไว้ซ่อน/ลบรีวิวที่ไม่เหมาะสม */
export default async function AdminReviewsPage({ searchParams }: PageProps<'/admin/reviews'>) {
  await requirePermission('article.manage');
  const sp = await searchParams;
  const query: AdminReviewQuery = {
    q: typeof sp.q === 'string' ? sp.q.trim().slice(0, 200) : '',
    status: sp.status === 'shown' || sp.status === 'hidden' ? sp.status : '',
  };
  const [{ rows, total }, all] = await Promise.all([findReviewsPage(query), countAdminReviews()]);
  // eslint-disable-next-line react-hooks/purity
  const version = Date.now();
  const href = (status: string) => {
    const p = new URLSearchParams();
    if (query.q) p.set('q', query.q);
    if (status) p.set('status', status);
    const s = p.toString();
    return s ? `/admin/reviews?${s}` : '/admin/reviews';
  };

  return (
    <div>
      <h1 className="sr-only">รีวิว</h1>
      <form className={`grid auto-rows-[2.5rem] gap-3 sm:grid-cols-[1fr_auto] ${STICKY_BAR}`}>
        <StickyMeasure />
        {query.status && <input type="hidden" name="status" value={query.status} />}
        <input type="search" name="q" defaultValue={query.q} placeholder="ค้นหาสินค้า ผู้รีวิว หรือข้อความ" aria-label="ค้นหารีวิว" className="h-10" />
        <Button type="submit" variant="secondary" className="h-auto! min-h-10">
          ค้นหา
        </Button>
      </form>
      <div className="mb-3 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <FilterChip key={s.key} href={href(s.key)} active={query.status === s.key}>
            {s.label}
            {s.key === '' && ` (${all.toLocaleString('th-TH')})`}
          </FilterChip>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Star />} title={query.q || query.status ? 'ไม่พบรีวิว' : 'ยังไม่มีรีวิว'} description="ผู้ซื้อรีวิวสินค้าได้หลังคำสั่งซื้อสำเร็จ" />
      ) : (
        <InfiniteList key={JSON.stringify(query)} load={loadMoreAdminReviews} query={query} total={total} version={version}>
          <div className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  <Th className="w-px" />
                  <Th className="w-full">รีวิว</Th>
                  <Th className="hidden w-px pl-10 lg:table-cell">ผู้รีวิว</Th>
                  <Th className="w-px pl-10">คะแนน</Th>
                  <Th className={STATUS_TH}>
                    <span className={STATUS_BOX}>สถานะ</span>
                  </Th>
                  <Th className={ACTIONS_TH}>
                    <span className={ACTIONS_BOX}>จัดการ</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {reviewRows(rows)}
                <MoreRows cols={6} />
              </tbody>
            </Table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {reviewCards(rows)}
            <MoreCards height="h-36" />
          </ul>
        </InfiniteList>
      )}
    </div>
  );
}
