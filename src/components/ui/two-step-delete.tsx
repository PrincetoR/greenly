'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { buttonStyles, type ButtonProps } from './button';

/**
 * ปุ่มลบกดสองครั้ง (พี่ต่อ 2026-12-13 — แทน window.confirm ในหน้าแก้ไขสินค้า/บทความ):
 * ครั้งแรกเปลี่ยนข้อความเป็น "ยืนยันการลบ ?" · ครั้งที่สองถึง submit จริง
 * กดที่อื่น / Esc / ทิ้งไว้ 4 วิ = ยกเลิกกลับเป็นปุ่มเดิม · ปกติสีปุ่มรอง ชี้แล้วแดงละมุน
 */
export function TwoStepDelete({ children, className, onClick, size, ...rest }: Omit<ButtonProps, 'variant'>) {
  const [armed, setArmed] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!armed) return;
    const reset = () => setArmed(false);
    const timer = setTimeout(reset, 4000);
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) reset();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') reset();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [armed]);

  return (
    <button
      ref={ref}
      type="submit"
      aria-live="polite"
      data-armed={armed || undefined}
      // ปกติหน้าตาปุ่มรอง (สีปกติ) · ชี้แล้วค่อยแดงละมุน (พี่ต่อ 2026-12-13) · รอยืนยัน = แดงค้างพร้อมขอบเข้ม · ! เพราะ cn ไม่ merge กับ hover ของ secondary
      className={buttonStyles({
        variant: armed ? 'danger' : 'secondary',
        size,
        className: cn(armed ? 'border border-danger text-danger!' : 'hover:border-danger/50! hover:bg-danger-soft! hover:text-danger!', className),
      })}
      onClick={(e) => {
        if (!armed) {
          e.preventDefault();
          setArmed(true);
          return;
        }
        onClick?.(e);
      }}
      {...rest}
    >
      {armed ? 'ยืนยันการลบ ?' : children}
    </button>
  );
}
