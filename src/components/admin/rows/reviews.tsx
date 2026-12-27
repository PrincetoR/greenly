import 'server-only';
import Link from 'next/link';
import { countAdminReviews, findAdminReviews, type AdminReviewRow } from '@/lib/db/reviews';
import { removeReview, toggleReviewHidden } from '@/lib/actions/reviews';
import { formatDateTimeFixed } from '@/lib/datetime';
import { ADMIN_BATCH } from '@/lib/admin-batch';
import { ProductImage } from '@/components/product-image';
import { Stars } from '@/components/shop/product-reviews';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { Td } from '@/components/ui/table';
import { ACTIONS_BOX, ACTIONS_TD, STATUS_BOX, STATUS_TD } from '@/components/admin/table-cols';
import { cn } from '@/lib/cn';

export type AdminReviewQuery = { q: string; status: string };

const hiddenOf = (status: string) => (status === 'shown' ? false : status === 'hidden' ? true : undefined);

/** ชุดรีวิวตามตัวกรอง — หน้าและ action โหลดชุดถัดไปใช้ตัวเดียวกัน (DB เรียง+ตัดเอง ไม่ดึงทั้งตาราง) */
export async function findReviewsPage(query: AdminReviewQuery, offset = 0, limit = ADMIN_BATCH) {
  const opts = { q: query.q, hidden: hiddenOf(query.status) };
  const [rows, total] = await Promise.all([findAdminReviews({ ...opts, offset, limit }), countAdminReviews(opts)]);
  return { rows, total };
}

function Actions({ r }: { r: AdminReviewRow }) {
  return (
    <div className={ACTIONS_BOX}>
      <form action={toggleReviewHidden}>
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="hidden" value={r.hidden ? '0' : '1'} />
        {/* ซ่อน/แสดง ซ้อนสองคำในช่องเดียว ปุ่มกว้างคงที่ (แบบปิด/เปิดของตารางสินค้า) */}
        <Button type="submit" variant="secondary" size="sm">
          <span className="grid justify-items-center">
            <span className={cn('col-start-1 row-start-1', r.hidden && 'invisible')} aria-hidden={r.hidden || undefined}>
              ซ่อน
            </span>
            <span className={cn('col-start-1 row-start-1', !r.hidden && 'invisible')} aria-hidden={!r.hidden || undefined}>
              แสดง
            </span>
          </span>
        </Button>
      </form>
      <form action={removeReview}>
        <input type="hidden" name="id" value={r.id} />
        <ConfirmButton variant="danger" size="sm" className="border border-danger/50 text-danger!" message={`ลบรีวิวของ ${r.name} ? ผู้ซื้อรีวิวใหม่ได้`}>
          ลบ
        </ConfirmButton>
      </form>
    </div>
  );
}

export function reviewRows(rows: AdminReviewRow[]) {
  return rows.map((r) => (
    <tr key={r.id} className="hover:bg-surface-alt/50">
      <Td>
        <span className="block size-10 min-w-10 overflow-hidden rounded-md border border-line bg-surface">
          <ProductImage src={r.productImage} alt="" fit="contain" size="thumb" />
        </span>
      </Td>
      <Td className="max-w-0">
        <Link href={r.productSlug ? `/product/${r.productSlug}#reviews` : '#'} title={r.productName} className="block truncate leading-6 font-medium hover:text-aqua-deep">
          {r.productName}
        </Link>
        <p title={r.body} className="truncate text-xs text-muted">
          {r.images.length > 0 && `[รูป ${r.images.length}] `}
          {r.body || '(ไม่มีข้อความ)'}
        </p>
      </Td>
      <Td className="hidden w-px pl-10 whitespace-nowrap lg:table-cell">
        <span className="block leading-6">{r.name}</span>
        <span className="block text-xs text-muted tabular-nums">{formatDateTimeFixed(r.createdAt)}</span>
      </Td>
      <Td className="w-px pl-10 whitespace-nowrap">
        <Stars value={r.rating} className="" />
      </Td>
      <Td className={STATUS_TD}>
        <span className={STATUS_BOX}>
          <Badge tone={r.hidden ? 'neutral' : 'ok'}>{r.hidden ? 'ซ่อน' : 'แสดง'}</Badge>
        </span>
      </Td>
      <Td className={ACTIONS_TD}>
        <Actions r={r} />
      </Td>
    </tr>
  ));
}

export function reviewCards(rows: AdminReviewRow[]) {
  return rows.map((r) => (
    <li key={r.id} className="cap rounded-card border border-line bg-surface">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{r.productName}</p>
            <p className="mt-0.5 text-xs text-muted">
              {r.name} · {formatDateTimeFixed(r.createdAt)}
            </p>
          </div>
          <Badge tone={r.hidden ? 'neutral' : 'ok'}>{r.hidden ? 'ซ่อน' : 'แสดง'}</Badge>
        </div>
        <Stars value={r.rating} className="mt-2" />
        {r.body && <p className="mt-2 line-clamp-3 text-sm">{r.body}</p>}
        <div className="mt-3 flex justify-end">
          <Actions r={r} />
        </div>
      </div>
    </li>
  ));
}
