'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * กล่องเลื่อนในแผงหมวด: เปิดหน้ามาแล้วหมวดที่เลือกต้องเห็น (อยู่ท้ายรายการก็เลื่อนกล่องไปหา)
 * ตั้ง scrollTop ของกล่องเอง ไม่ใช้ scrollIntoView — อันนั้นเลื่อนทั้งหน้าตามไปด้วย
 */
export function KeepActiveInView({ className, children, ...rest }: { className?: string; children: ReactNode; 'data-aside-scroll'?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !active) return;
    const top = active.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top + active.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top - (el.clientHeight - active.offsetHeight) / 2;
  }, []);
  return (
    <div ref={box} className={className} {...rest}>
      {children}
    </div>
  );
}
