'use client';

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
  // useActionState อ่าน `saved` แค่ตอน mount — หน้าสินค้ามีหัวใจ 2 ปุ่ม (จอใหญ่ + แถบมือถือ) กดปุ่มหนึ่งแล้ว server ส่ง saved ใหม่มา
  // อีกปุ่มต้องตาม ไม่งั้นสลับเป็นจอมือถือแล้วหัวใจยังไม่ติด (พี่ต่อเจอ 2026-12-13) · ค่าล่าสุดชนะ: prop จาก server หรือผลกดของปุ่มนี้เอง
  const [current, setCurrent] = useState(saved);
  const [seen, setSeen] = useState({ saved, state });
  if (seen.saved !== saved || seen.state !== state) {
    setSeen({ saved, state });
    setCurrent(seen.state !== state ? state.saved : saved);
  }
  const [optimistic, setOptimistic] = useOptimistic(current);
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
          // overflow-hidden: ท่าเล่นอยู่ในปุ่มเท่านั้น ไม่มีอะไรทะลุออก (พี่ต่อ 2026-12-11)
          'like-button relative inline-flex overflow-hidden items-center justify-center gap-2 border',
          variant === 'overlay' ? 'size-9 rounded-full' : 'size-12 rounded-lg',
          optimistic ? 'border-danger/50 bg-danger-soft text-danger' : cn('border-muted/35 text-muted/45 hover:bg-surface-alt', variant === 'button' && 'bg-surface'),
          // แบบปุ่ม (หน้าสินค้า) พื้นขาวเท่าปุ่มตะกร้า (พี่ต่อ 2026-12-13)
        )}
      >
        <Heart className="like-heart size-5" strokeWidth={optimistic ? 2 : 1.5} fill={optimistic ? 'currentColor' : 'none'} aria-hidden />
      </button>
    </form>
  );
}
