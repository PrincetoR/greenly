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
export function QuickAddButton({
  productId,
  soldOut,
  size = 'card',
  inCart = false,
  refId,
}: {
  productId: string;
  soldOut: boolean;
  /** bar = 48×48 มุมโค้ง ข้างหัวใจในหน้าสินค้า (พี่ต่อ 2026-12-13 ปุ่มใหญ่เป็น "ซื้อสินค้า") — สีธรรมดาแบบหัวใจที่ยังไม่กด · เขียวแวบเดียวตอนใส่สำเร็จ */
  size?: 'card' | 'bar';
  /** มีสินค้านี้ในตะกร้าแล้ว (size bar — บอกใน title เท่านั้น ไม่เปลี่ยนสี) */
  inCart?: boolean;
  /** id บทความลูกค้าที่พามา (การ์ดในบทความ/หน้าสินค้าที่เปิดจากบทความ) — ผู้เขียนได้เครดิต */
  refId?: string;
}) {
  const [pending, start] = useTransition();
  // idle → sent (รถเข็นวิ่งออก ถูกตามเข้ามา) → back (ถูกหาย รถเข็นวิ่งกลับเข้ามา) · idle แยกไว้ไม่ให้เล่นตอนเปิดหน้า
  const [phase, setPhase] = useState<'idle' | 'sent' | 'back'>('idle');
  const flash = phase === 'sent';
  const [error, setError] = useState<string | null>(null);
  // ข้อความให้โปรแกรมอ่านหน้าจอ (ใส่สำเร็จ / ได้ไม่ครบตามสต็อก) — บนจอใช้ title
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState('');

  const submit = (formData: FormData) =>
    start(async () => {
      const result = await addToCart({}, formData);
      if (!result.ok) {
        setError(result.message ?? 'ใส่ตะกร้าไม่สำเร็จ');
        return;
      }
      setError(result.warn ? (result.message ?? null) : null);
      setStatus(result.message ?? 'ใส่ตะกร้าแล้ว');
      setPhase('sent');
      dropIntoCart();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPhase('back'), 1600);
    });

  const label = soldOut ? 'สินค้าหมด' : flash ? 'ใส่ตะกร้าแล้ว' : 'ใส่ตะกร้า';
  const bar = size === 'bar';
  // เขียวเฉพาะตอนเครื่องหมายถูกขึ้นแล้วกลับสีเดิม ทั้งการ์ดและหน้าสินค้า (พี่ต่อ 2026-12-13 ลองเขียวค้างตอนมีในตะกร้าแล้วให้เอาออก) · inCart ใช้แค่ข้อความ title
  const green = flash;
  return (
    // relative: ข้อความ sr-only (absolute) ต้องอยู่ในกล่องนี้ — ไม่งั้นหลุดจากแถวเลื่อนข้าง (overflow auto ที่ไม่ใช่ positioned) ดันหน้าให้กว้างเกินจอ
    <form action={submit} className="relative">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="qty" value="1" />
      {refId && <input type="hidden" name="ref" value={refId} />}
      <button
        type="submit"
        aria-label={label}
        title={error ?? (bar && inCart && !flash ? 'มีในตะกร้าแล้ว · กดเพื่อเพิ่มอีก 1 ชิ้น' : label)}
        disabled={soldOut || pending}
        data-phase={phase}
        className={cn(
          'add-button relative flex shrink-0 items-center justify-center overflow-hidden border disabled:cursor-not-allowed',
          bar ? 'size-12 rounded-lg' : 'size-9 rounded-full',
          // การ์ด: เปลี่ยนเป็นสีเขียวหลังรถเข็นสีขาวออกไปแล้ว ไม่งั้นมองไม่เห็นตอนวิ่งออก · หน้าสินค้า: ขอบ/ไอคอนเทาแบบหัวใจที่ยังไม่กด
          bar
            ? green
              ? 'border-ok/50 bg-ok-soft text-ok-ink'
              : 'border-muted/35 bg-surface text-muted/45 hover:bg-surface-alt' // พื้นขาวเท่าหัวใจแบบปุ่ม (พี่ต่อ 2026-12-13)
            : green
              ? 'border-ok bg-ok-soft text-ok-ink delay-200'
              : 'border-aqua bg-aqua text-white hover:brightness-95',
          'transition-[background-color,border-color,filter] duration-150',
          soldOut && 'opacity-40',
        )}
      >
        <ShoppingCart className={cn('add-cart size-5', !bar && 'text-white')} strokeWidth={bar ? 1.5 : 2} aria-hidden />
        <Check className="add-check absolute size-5 text-ok-ink" strokeWidth={2.5} aria-hidden />
      </button>
      <p role="status" className="sr-only">
        {error ?? status}
      </p>
    </form>
  );
}
