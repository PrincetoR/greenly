'use client';

import { useActionState, useState } from 'react';
import { Star } from 'lucide-react';
import { saveReview, uploadCustomerImage, type ReviewFormState } from '@/lib/actions/customer';
import { MAX_REVIEW_IMAGES, MAX_REVIEW_TEXT } from '@/lib/customer-content';
import { ImageUploader } from '@/components/admin/image-uploader';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/cn';

const LABEL = ['', 'แย่', 'พอใช้', 'ดี', 'ดีมาก', 'ยอดเยี่ยม'];

/** ฟอร์มรีวิว: ดาว (ปุ่มแบบ radio · คีย์บอร์ดเลื่อนได้) · ข้อความ · รูป ≤ 5 */
export function ReviewForm({ orderId, productId, review }: { orderId: string; productId: string; review: { rating: number; body: string; images: string[] } | null }) {
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(saveReview, {});
  // ค่าดาวอยู่ใน state + hidden (React รีเซ็ตฟอร์มหลัง action — ดาวต้องไม่หลุดตอนกรอกผิด)
  const [rating, setRating] = useState(Number(state.values?.rating) || review?.rating || 0);
  const [hover, setHover] = useState(0);
  const [length, setLength] = useState((state.values?.body ?? review?.body ?? '').length);
  const shown = hover || rating;

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ''} />
      {state.error && <Alert tone="danger">{state.error}</Alert>}

      <div>
        <p className="text-sm font-medium">ให้คะแนน</p>
        <div role="radiogroup" aria-label="คะแนน" className="mt-2 flex items-center gap-1" onPointerLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ดาว · ${LABEL[n]}`}
              tabIndex={rating === n || (!rating && n === 1) ? 0 : -1}
              onClick={() => setRating(n)}
              onPointerEnter={() => setHover(n)}
              onKeyDown={(e) => {
                const next = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(5, (rating || 0) + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(1, (rating || 2) - 1) : null;
                if (next === null) return;
                e.preventDefault();
                setRating(next);
                (e.currentTarget.parentElement?.children[next - 1] as HTMLElement | undefined)?.focus();
              }}
              className="rounded-md p-1"
            >
              <Star className={cn('size-8 transition-colors', n <= shown ? 'fill-current text-star' : 'text-muted/45')} strokeWidth={1.5} aria-hidden />
            </button>
          ))}
          <span className="ml-2 text-sm text-muted">{shown ? LABEL[shown] : 'แตะดาวเพื่อให้คะแนน'}</span>
        </div>
      </div>

      <Field label="รีวิว" htmlFor="body" hint={`${length}/${MAX_REVIEW_TEXT} ตัวอักษร`}>
        <textarea
          id="body"
          name="body"
          rows={5}
          maxLength={MAX_REVIEW_TEXT}
          defaultValue={state.values?.body ?? review?.body ?? ''}
          onChange={(e) => setLength(e.target.value.length)}
          placeholder="ใช้แล้วเป็นอย่างไร รสชาติ ขนาด การจัดส่ง ฯลฯ"
        />
      </Field>

      <div>
        <p className="mb-2 text-sm font-medium">รูปถ่าย</p>
        <ImageUploader initial={review?.images ?? []} max={MAX_REVIEW_IMAGES} upload={uploadCustomerImage} coverLabel={false} hint={`JPG / PNG / WebP · รูปใหญ่ย่อให้อัตโนมัติ · สูงสุด ${MAX_REVIEW_IMAGES} รูป`} />
      </div>

      <Button type="submit" size="lg" disabled={pending || !rating} className="self-start">
        {pending ? 'กำลังส่ง…' : review ? 'บันทึกรีวิว' : 'ส่งรีวิว'}
      </Button>
    </form>
  );
}
