'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * กล่องเลื่อนในแผงหมวด: เปิดหน้ามาแล้วหมวดที่เลือกต้องเห็น (อยู่ท้ายรายการก็เลื่อนกล่องไปหา)
 * ตั้ง scrollTop ของกล่องเอง ไม่ใช้ scrollIntoView — อันนั้นเลื่อนทั้งหน้าตามไปด้วย
 */
/** ตำแหน่งเลื่อนของแผงตัวก่อน — สลับหมวดหน้าสินค้า = แผงตัวใหม่ (คนละหน้า) ต้องอยู่ตรงเดิม ไม่เด้งกลับบนสุด (พี่ต่อ 2026-12-13 แผงต้องนิ่ง) */
let lastTop: number | null = null;

export function KeepActiveInView({ className, children, ...rest }: { className?: string; children: ReactNode; 'data-aside-scroll'?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el) return;
    if (lastTop !== null) el.scrollTop = lastTop;
    const save = () => {
      lastTop = el.scrollTop;
    };
    el.addEventListener('scroll', save, { passive: true });
    if (active) {
      const top = active.offsetTop - el.offsetTop;
      if (top < el.scrollTop || top + active.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top - (el.clientHeight - active.offsetHeight) / 2;
    }
    save();
    return () => el.removeEventListener('scroll', save);
  }, []);
  return (
    <div ref={box} className={className} {...rest}>
      {children}
    </div>
  );
}
