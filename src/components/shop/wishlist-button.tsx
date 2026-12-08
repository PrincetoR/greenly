'use client';

import type { CSSProperties } from 'react';
import { useActionState, useOptimistic, useState } from 'react';
import { Heart } from 'lucide-react';
import { toggleWishlist, type WishlistState } from '@/lib/actions/wishlist';
import { cn } from '@/lib/cn';

/**
 * ปุ่มหัวใจ — สลับสถานะทันที (optimistic) แล้วให้ server ยืนยัน
 * variant "overlay" = ปุ่มกลมเล็กบนการ์ดสินค้า · "button" = ปุ่มสี่เหลี่ยม 48px ข้างปุ่มใส่ตะกร้าในหน้าสินค้า (ไอคอนอย่างเดียว)
 */
export function WishlistButton({ productId, saved, variant = 'overlay' }: { productId: string; saved: boolean; variant?: 'overlay' | 'button' }) {
  const [state, action, pending] = useActionState<WishlistState, FormData>(toggleWishlist, { saved });
  const [optimistic, setOptimistic] = useOptimistic(state.saved);
  const label = optimistic ? 'เอาออกจากรายการโปรด' : 'เพิ่มในรายการโปรด';
  // เล่นอนิเมชันเฉพาะตอนกดเอง — ของที่ถูกใจอยู่แล้วเปิดหน้ามาต้องนิ่ง
  const [fx, setFx] = useState<'idle' | 'like' | 'unlike'>('idle');

  return (
    <form
      action={(fd) => {
        setFx(optimistic ? 'unlike' : 'like');
        setOptimistic(!optimistic);
        action(fd);
      }}
    >
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        aria-label={label}
        aria-pressed={optimistic}
        title={label}
        disabled={pending}
        data-fx={fx}
        className={cn(
          'like-button relative inline-flex items-center justify-center gap-2 border',
          variant === 'overlay' ? 'size-9 rounded-full' : 'size-12 rounded-lg',
          optimistic ? 'border-danger/50 bg-danger-soft text-danger' : 'border-muted/35 text-muted/45 hover:bg-surface-alt',
        )}
      >
        <Heart className="like-heart size-5" strokeWidth={optimistic ? 2 : 1.5} fill={optimistic ? 'currentColor' : 'none'} aria-hidden />
        {fx === 'like' && (
          <span className="like-burst pointer-events-none absolute inset-0" aria-hidden>
            <b />
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ '--a': `${i * 45 + 22}deg` } as CSSProperties} />
            ))}
          </span>
        )}
      </button>
    </form>
  );
}
