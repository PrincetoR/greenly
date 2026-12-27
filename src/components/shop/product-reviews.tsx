import { Star } from 'lucide-react';
import type { Review } from '@/lib/types';
import type { ReviewStats } from '@/lib/db/reviews';
import { formatDate } from '@/lib/datetime';
import { ProductImage } from '@/components/product-image';
import { StarRating } from './star-rating';

/**
 * แท็บรีวิวหน้าสินค้า (พี่ต่อ 2026-12-27) — รีวิวจากผู้ซื้อที่ได้รับสินค้าแล้ว ขึ้นทันที ร้านซ่อนได้ที่หลังบ้าน
 * สรุปคะแนน + แถบจำนวนต่อดาว · รายการใหม่สุดก่อน · รูปกดเปิดไฟล์เต็มในแท็บใหม่
 */
export function ProductReviews({ reviews, stats }: { reviews: Review[]; stats: ReviewStats }) {
  if (!stats.count) {
    return <p className="text-muted">ยังไม่มีรีวิวสำหรับสินค้านี้ · ลูกค้าที่ได้รับสินค้าแล้วรีวิวได้จากหน้าคำสั่งซื้อหรือโปรไฟล์</p>;
  }
  return (
    <div className="grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
      <div>
        <p className="text-4xl leading-12 font-bold">{stats.average.toFixed(1)}</p>
        <div className="text-sm text-muted">
          <StarRating rating={stats.average} count={stats.count} />
        </div>
        <ul className="mt-3 flex flex-col gap-1 text-xs text-muted" aria-label="จำนวนรีวิวต่อดาว">
          {[5, 4, 3, 2, 1].map((star) => {
            const n = stats.byStar[star - 1];
            return (
              <li key={star} className="flex items-center gap-2">
                <span className="flex w-6 items-center gap-0.5 tabular-nums">
                  {star}
                  <Star className="size-3 fill-current text-star" aria-hidden />
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-alt">
                  <span className="block h-full rounded-full bg-star" style={{ width: `${(n / stats.count) * 100}%` }} />
                </span>
                <span className="w-6 text-right tabular-nums">{n}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <ul className="divide-y divide-line">
        {reviews.map((r) => (
          <li key={r.id} className="py-4 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">{r.name}</span>
              <span className="text-xs text-muted">{formatDate(r.createdAt)}</span>
            </div>
            <Stars value={r.rating} />
            {r.body && <p className="selectable mt-2 whitespace-pre-line">{r.body}</p>}
            {r.images.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {r.images.map((src, i) => (
                  <li key={src}>
                    <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-md border border-line">
                      <ProductImage src={src} alt={`รูปจากรีวิว ${i + 1}`} size="thumb" className="size-20" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** ดาวของรีวิวหนึ่งรายการ (เต็มดวง) — หลังบ้านใช้ตัวเดียวกัน */
export function Stars({ value, className = 'mt-1' }: { value: number; className?: string }) {
  return (
    <span className={`${className} flex gap-0.5`} role="img" aria-label={`${value} ดาว`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={i <= value ? 'size-4 fill-current text-star' : 'size-4 text-muted/45'} strokeWidth={1.75} aria-hidden />
      ))}
    </span>
  );
}
