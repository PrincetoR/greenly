'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * แผงข้างหน้ารายการ: นิ่งเหมือนช่องค้นหาตลอด รวมตอนเลื่อนถึงก้นหน้า (พี่ต่อ 2026-12-10)
 * เดิมเป็น sticky — ใกล้ก้นหน้ากล่องรายการจบก่อนขอบจอ เบราว์เซอร์ดันแผงขึ้นทันทีบน compositor
 * แล้ว JS ค่อยหดความสูงตามทีหลังหนึ่งเฟรม = แผงกระตุกขึ้นแล้วเด้งกลับ
 * ตอนนี้ตัวแผงเป็น fixed (ขอบบนไม่มีวันขยับ · แนวนอนใช้ตำแหน่งปกติในคอลัมน์ เพราะไม่ตั้ง left)
 * กล่องรองในคอลัมน์ (spacer) จองที่แทนในกริด · ใกล้ก้นหน้าแค่หดขอบล่างของแผงให้จบตรงท้ายรายการ (มีช่องว่าง 32px ก่อน footer เผื่อจังหวะ)
 * ฟัง scroll แบบ passive ปรับแค่ความสูงของแผงเอง ไม่แตะการเลื่อนของหน้า
 */
export function FitAside({ spacerClassName, className, children }: { spacerClassName: string; className: string; children: ReactNode }) {
  const spacer = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  // layout effect: สลับหมวดแล้วแผงตัวใหม่ได้ขนาดจริงก่อนจอวาด ไม่เห็นแผงยืด/หดหนึ่งเฟรม
  useLayoutEffect(() => {
    const box = spacer.current;
    const el = card.current;
    const grid = box?.parentElement;
    if (!box || !el || !grid) return;
    const scroller = el.querySelector<HTMLElement>('[data-aside-scroll]');

    // จองที่ในกริด = ความสูงจริงของแผงถ้าไม่ถูกจำกัด (แต่ไม่เกินจอ) — หน้ารายการสั้นจะได้ยาวพอให้แผงไม่ทับ footer
    const reserve = () => {
      if (box.offsetParent === null) return; // มือถือซ่อนแผงอยู่
      const top = parseFloat(getComputedStyle(el).top) || 0;
      const natural = scroller ? el.offsetHeight - scroller.clientHeight + scroller.scrollHeight : el.scrollHeight;
      box.style.height = `${Math.min(natural, window.innerHeight - top - 16)}px`;
    };
    const fit = () => {
      if (box.offsetParent === null) return;
      const top = parseFloat(getComputedStyle(el).top) || 0;
      const end = grid.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(grid).paddingBottom) || 0);
      el.style.maxHeight = `${Math.max(56, Math.min(window.innerHeight - top - 16, end - top))}px`;
    };
    const all = () => {
      reserve();
      fit();
    };
    all();
    window.addEventListener('scroll', fit, { passive: true });
    window.addEventListener('resize', all);
    const ro = new ResizeObserver(all);
    ro.observe(grid);
    if (scroller?.firstElementChild) ro.observe(scroller.firstElementChild);
    return () => {
      window.removeEventListener('scroll', fit);
      window.removeEventListener('resize', all);
      ro.disconnect();
    };
  }, []);
  return (
    <div ref={spacer} className={spacerClassName}>
      {/* fixed หลุดจากกริด ต้องกำหนดกว้างเอง = คอลัมน์แผงข้าง */}
      <aside ref={card} className={className} style={{ width: 'var(--aside-w)' }}>
        {children}
      </aside>
    </div>
  );
}
