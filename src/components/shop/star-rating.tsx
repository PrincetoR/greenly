import { Star } from 'lucide-react';

/**
 * ดาวรีวิวตามจริง (หน้าสินค้า แถวใต้ชื่อ — พี่ต่อ 2026-12-10)
 * ยังไม่มีระบบรีวิว: count = 0 → ดาวเปล่า + "ยังไม่มีรีวิว" (ไม่ใส่ดาวปลอม) · มีรีวิวแล้วส่ง rating 0–5 เติมดาวตามสัดส่วนได้เลย
 */
export function StarRating({ rating, count }: { rating: number; count: number }) {
  const value = count > 0 ? Math.min(5, Math.max(0, rating)) : 0;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={count > 0 ? `คะแนน ${value.toFixed(1)} จาก 5 · ${count} รีวิว` : 'ยังไม่มีรีวิว'}>
      {count > 0 && <span className="font-semibold text-ink">{value.toFixed(1)}</span>}
      <span className="relative inline-flex" aria-hidden>
        {/* ชั้นล่าง = ดาวเปล่า · ชั้นบน = ดาวเต็มตัดความกว้างตามคะแนน (ได้ครึ่งดาว/เศษดาว) */}
        <span className="flex gap-0.5 text-muted/45">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="size-3.5" strokeWidth={1.75} />
          ))}
        </span>
        {value > 0 && (
          <span className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-star" style={{ width: `${(value / 5) * 100}%` }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="size-3.5 shrink-0 fill-current" strokeWidth={1.75} />
            ))}
          </span>
        )}
      </span>
      <span>{count > 0 ? `(${count.toLocaleString('th-TH')})` : 'ยังไม่มีรีวิว'}</span>
    </span>
  );
}
