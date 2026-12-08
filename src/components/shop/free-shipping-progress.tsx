'use client';

import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { SideIcon } from '@/components/side-icons';
import { formatBaht } from '@/lib/money';

/**
 * แถบ "ซื้ออีกเท่าไหร่ส่งฟรี" ในตะกร้า: รถส่งของคันเดียวกับแถบสถานะวิ่งตามยอด ถึงเป้าแล้วฉลองสั้น ๆ (พี่ต่อสั่ง)
 * เริ่มจาก 0 แล้วค่อยวิ่งไปตำแหน่งจริง · เปลี่ยนจำนวนสินค้าแล้ว component เดิมยังอยู่ รถจึงวิ่งต่อจากจุดเก่า
 */
export function FreeShippingProgress({ paid, min, free }: { paid: number; min: number; free: boolean }) {
  const target = free ? 100 : Math.min(99, Math.round((paid / min) * 100));
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setPercent(target));
    return () => cancelAnimationFrame(id);
  }, [target]);

  return (
    // overflow-clip: รางรถกว้างเกือบเท่าการ์ด พอเลื่อนไปสุดจะดันหน้าให้เลื่อนข้างได้
    <div className="overflow-clip rounded-card border border-line bg-surface px-4 py-3">
      <p className="text-sm font-medium" role="status">
        {free ? (
          <span className="text-ok-ink">ได้ส่งฟรีแล้ว</span>
        ) : (
          <>
            ซื้ออีก <span className="font-bold text-aqua-deep">{formatBaht(min - paid)}</span> ส่งฟรี
          </>
        )}
      </p>

      <div className="relative mt-1 h-6" aria-hidden>
        {/* ราง = กว้างเท่าแถบหักตัวรถ เลื่อนราง n% รถจึงวิ่งจากต้นถึงปลายพอดีไม่ล้น */}
        <div className="freeship-move absolute top-0 left-0 w-[calc(100%-1.5rem)]" style={{ transform: `translateX(${percent}%)` }}>
          {/* key = ตำแหน่งใหม่ → ล้อหมุนและเส้นความเร็วเล่นใหม่เฉพาะตอนรถขยับ */}
          <span key={percent} className="freeship-truck icon-live relative flex size-6 items-center justify-center text-aqua-deep [&>svg]:size-5" style={{ '--si-duration': '0.9s' } as CSSProperties}>
            <span className="freeship-lines absolute top-1/2 right-full flex -translate-y-1/2 flex-col items-end gap-[3px] opacity-0">
              <i className="h-px w-2.5 bg-current" />
              <i className="h-px w-4 bg-current" />
              <i className="h-px w-2 bg-current" />
            </span>
            <SideIcon name="shipping" />
          </span>
        </div>
        {free && (
          <span className="freeship-party absolute top-3 right-3">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ '--a': `${i * 45}deg` } as CSSProperties} />
            ))}
          </span>
        )}
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-surface-alt" role="progressbar" aria-label="ยอดสะสมเพื่อส่งฟรี" aria-valuemin={0} aria-valuemax={100} aria-valuenow={target}>
        <div className={`freeship-move h-full rounded-full ${free ? 'bg-ok' : 'bg-aqua'}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
