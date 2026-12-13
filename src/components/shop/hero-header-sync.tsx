'use client';

import { useLayoutEffect } from 'react';

/**
 * หน้าแรก — ผูกแบนเนอร์กับการเลื่อน (พี่ต่อสั่ง):
 *  1) เส้นล่างของ header โปร่งตราบใดที่แถบแบนเนอร์ยังอยู่ใต้ header · โผล่เมื่อ "เส้นขอบล่างของแถบ" เลื่อนขึ้นมาถึง header (เหมือนเส้นเดียวกันหดขึ้นมา)
 *  2) รูปสไลด์/ภาพเล็กค่อย ๆ จางตามการเลื่อน — จางหมด (opacity 0) เมื่อเลื่อนได้ 30% ของความสูงแถบ
 * ใส่ class ที่ <html> (CSS ใน globals.css) และ style opacity ที่ [data-hero-content] · ถอดทิ้งตอนออกจากหน้า
 *
 * กลับมาหน้าแรกต้องไม่วาบที่หัวรูปโฆษณา (พี่ต่อ 2026-12-13): เดิมตั้ง class ใน useEffect ซึ่งรันหลังเบราว์เซอร์วาดเฟรมแรก
 * เฟรมนั้นจึงมีแถบช่องว่าง 16px + เส้น header ทับหัวแบนเนอร์ → ใช้ layout effect (ก่อนวาด)
 * และ <style> ข้างล่างให้หน้าตา "แถบอยู่ใต้ header" ตั้งแต่ HTML แรกจนกว่า JS จะรับช่วง (html.hero-synced)
 */
const BEFORE_SYNC =
  'html:not(.hero-synced) .site-header{border-bottom-color:transparent}' +
  'html:not(.hero-synced) .site-header::after{display:none}';

export function HeroHeaderSync() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const band = document.querySelector<HTMLElement>('[data-hero-band]');
    const content = document.querySelector<HTMLElement>('[data-hero-content]');
    const header = document.querySelector<HTMLElement>('.site-header');
    if (!band || !content || !header) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      root.classList.add('hero-synced');
      const rect = band.getBoundingClientRect();
      const headerBottom = header.getBoundingClientRect().bottom;
      // จางหมดเมื่อเลื่อนได้ 30% ของความสูงแถบ (พี่ต่อสั่ง — เดิม 50%)
      const fadeDistance = Math.max(1, rect.height * 0.3);
      content.style.opacity = String(Math.max(0, 1 - window.scrollY / fadeDistance));
      // "เส้นเดียวกันหดขึ้นมา": เส้นล่างของแถบเลื่อนขึ้นจนถึง header แล้วเส้น header รับช่วงต่อ — ก่อนหน้านั้น header ไม่มีเส้น (พี่ต่อสั่งย้ำ 2026-09-15)
      // สูง 0 = หน้าแรกถูกซ่อนอยู่ (กำลังโชว์โครงของหน้าอื่น) ต้องคืนเส้นให้ header
      root.classList.toggle('hero-at-top', rect.height > 0 && rect.bottom > headerBottom + 0.5);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // การซ่อน/แสดงแถบไม่ยิง scroll หรือ resize ของ window
    const observer = new ResizeObserver(onScroll);
    observer.observe(band);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      root.classList.remove('hero-at-top', 'hero-synced');
      content.style.opacity = '';
    };
  }, []);
  return <style>{BEFORE_SYNC}</style>;
}
