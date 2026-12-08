'use client';

import { useRef, useState, useTransition } from 'react';
import { Check, ShoppingCart } from 'lucide-react';
import { addToCart } from '@/lib/actions/cart';
import { cn } from '@/lib/cn';
import { dropIntoCart } from './drop-into-cart';

/**
 * ปุ่มใส่ตะกร้าบนการ์ดสินค้า — ใส่ทีละ 1 ชิ้นโดยไม่ต้องเข้าหน้าสินค้า
 * สำเร็จแล้วมีของหล่นลงตะกร้ามุมขวา + รถเข็นบนปุ่มวิ่งออกแล้วเครื่องหมายถูกตามเข้ามา (badge ตะกร้าใน header อัปเดตเองจาก revalidatePath)
 */
export function QuickAddButton({ productId, soldOut }: { productId: string; soldOut: boolean }) {
  const [pending, start] = useTransition();
  // idle → sent (รถเข็นวิ่งออก ถูกตามเข้ามา) → back (ถูกหาย รถเข็นวิ่งกลับเข้ามา) · idle แยกไว้ไม่ให้เล่นตอนเปิดหน้า
  const [phase, setPhase] = useState<'idle' | 'sent' | 'back'>('idle');
  const flash = phase === 'sent';
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const submit = (formData: FormData) =>
    start(async () => {
      const result = await addToCart({}, formData);
      if (!result.ok) {
        setError(result.message ?? 'ใส่ตะกร้าไม่สำเร็จ');
        return;
      }
      setError(null);
      setPhase('sent');
      dropIntoCart();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPhase('back'), 1600);
    });

  const label = soldOut ? 'สินค้าหมด' : flash ? 'ใส่ตะกร้าแล้ว' : 'ใส่ตะกร้า';
  return (
    <form action={submit}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="qty" value="1" />
      <button
        type="submit"
        aria-label={label}
        title={error ?? label}
        disabled={soldOut || pending}
        data-phase={phase}
        className={cn(
          'add-button relative flex size-9 items-center justify-center overflow-hidden rounded-full border disabled:cursor-not-allowed',
          // เปลี่ยนเป็นสีเขียวหลังรถเข็นสีขาวออกไปแล้ว ไม่งั้นมองไม่เห็นตอนวิ่งออก
          flash ? 'border-ok bg-ok-soft text-ok-ink delay-200' : 'border-aqua bg-aqua text-white hover:brightness-95',
          'transition-[background-color,border-color,filter] duration-150',
          soldOut && 'opacity-40',
        )}
      >
        <ShoppingCart className="add-cart size-5 text-white" strokeWidth={2} aria-hidden />
        <Check className="add-check absolute size-5 text-ok-ink" strokeWidth={2.5} aria-hidden />
      </button>
    </form>
  );
}
