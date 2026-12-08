'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { dropIntoCart } from './drop-into-cart';
import { addToCart, type CartActionState } from '@/lib/actions/cart';
import { Button } from '@/components/ui/button';
import { Check, ShoppingCart } from 'lucide-react';

/** เวลาที่รถเข็นวิ่งลบข้อความ — ต้องตรงกับ .atc-* ใน side-icons.css */
const RUN_MS = 650;
const DONE_MS = 1800;
/** เวลาเฟดจากเขียวกลับเป็นสีปุ่มปกติ — ตรงกับ .atc ใน side-icons.css */
const BACK_MS = 800;

const DONE = (
  <>
    <Check className="size-5" strokeWidth={3} aria-hidden />
    เรียบร้อย
  </>
);

/**
 * ปุ่มใส่ตะกร้าในหน้าสินค้า — ใส่ทีละ 1 ชิ้น (พี่ต่อเอาตัวเลือกจำนวนออก ปรับจำนวนที่หน้าตะกร้าแทน)
 * บนมือถือถูกวางไว้ในแถบ sticky ด้านล่าง · ไม่เด้งไปหน้าตะกร้า
 * สำเร็จไม่มีข้อความใต้ปุ่ม (พี่ต่อสั่ง 2026-12-08): รถเข็นวิ่งลบคำว่า "ใส่ตะกร้า" แล้วปุ่มเป็นสีเขียว ✓ เรียบร้อย (โทนเดียวกับปุ่มบนการ์ด) แล้วค่อย ๆ เฟดกลับ
 * ข้อความใต้ปุ่มเหลือเฉพาะกรณีที่ลูกค้าต้องรู้ (ใส่ไม่ได้ / ถูกจำกัดจำนวน)
 */
export function AddToCart({ productId, stock }: { productId: string; stock: number }) {
  const [state, action, pending] = useActionState<CartActionState, FormData>(addToCart, {});
  const soldOut = stock <= 0;
  const [phase, setPhase] = useState<'idle' | 'run' | 'done' | 'back'>('idle');
  const startedAt = useRef(0);

  // state เป็น object ใหม่ทุกครั้งที่ action จบ จึงเล่นซ้ำได้แม้กดสำเร็จติดกัน
  useEffect(() => {
    if (!startedAt.current) return;
    // server ตอบเร็วกว่าอนิเมชัน → รอรถวิ่งจบก่อนค่อยขึ้นเครื่องหมายถูก
    const wait = state.ok ? Math.max(0, RUN_MS - (performance.now() - startedAt.current)) : 0;
    const timers = [
      window.setTimeout(() => {
        setPhase(state.ok ? 'done' : 'idle');
        if (state.ok) dropIntoCart();
      }, wait),
      ...(state.ok ? [window.setTimeout(() => setPhase('back'), wait + DONE_MS), window.setTimeout(() => setPhase('idle'), wait + DONE_MS + BACK_MS)] : []),
    ];
    return () => timers.forEach(clearTimeout);
  }, [state]);

  return (
    <form
      action={action}
      onSubmit={() => {
        startedAt.current = performance.now();
        setPhase('run');
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="qty" value="1" />
      <Button type="submit" size="lg" disabled={soldOut || pending || phase === 'run' || phase === 'done'} data-phase={phase} className={`atc relative w-full overflow-hidden ${soldOut ? '' : 'disabled:opacity-100'}`}>
        {soldOut ? (
          'สินค้าหมด'
        ) : phase === 'done' ? (
          <span className="atc-done flex items-center gap-2">{DONE}</span>
        ) : (
          <>
            {/* รางรถกว้างเท่าข้อความ — รถกับรอยลบเลื่อนด้วย % เดียวกันจึงตรงกันตลอด */}
            <span className="atc-label relative inline-block pl-7">
              <span className="atc-text block">
                <span>ใส่ตะกร้า</span>
              </span>
              <span className="atc-runner pointer-events-none absolute inset-0 flex items-center" aria-hidden>
                <ShoppingCart className="absolute left-0 size-5" />
              </span>
            </span>
            {/* ตอนเฟดกลับ ข้อความเขียวจางออกซ้อนกับข้อความปกติที่จางเข้า ไม่กระพริบสลับ */}
            {phase === 'back' && (
              <span className="atc-leave pointer-events-none absolute inset-0 flex items-center justify-center gap-2" aria-hidden>
                {DONE}
              </span>
            )}
          </>
        )}
      </Button>
      {state.message &&
        (state.ok && !state.warn ? (
          <p role="status" className="sr-only">
            {state.message}
          </p>
        ) : (
          <p role="status" className={`self-start rounded-card px-2 py-1 text-sm ${state.ok ? 'bg-ok-soft text-ok-ink' : 'bg-danger-soft text-danger-ink'}`}>
            {state.message}
          </p>
        ))}
    </form>
  );
}
