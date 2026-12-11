'use client';

import { useEffect } from 'react';

/**
 * มือถือหน้าที่เนื้อหาชิด header ตั้งแต่ต้น ([data-flush-top] — แกลเลอรีหน้าสินค้า): ช่องว่างใต้ header ปิดไว้ตราบใดที่กล่องนี้ยังอยู่ใต้ header
 * พอขอบล่างกล่องเลื่อนผ่านเส้นตัด ช่องว่างค่อย ๆ โผล่ตามขอบล่างนั้นพอดี (`--flush-gap` 0–16) — ของถัดไป (สินค้าในหมวดเดียวกัน) จึงมี gap กับ header
 * ไม่โผล่ทีเดียว 16 เพราะจะทับเนื้อหาท้ายกล่องแบบกะทันหัน (พี่ต่อ 2026-12-11)
 */
export function FlushTopSync() {
  useEffect(() => {
    const root = document.documentElement;
    const box = document.querySelector<HTMLElement>('[data-flush-top]');
    const header = document.querySelector<HTMLElement>('.site-header');
    if (!box || !header) return;
    let raf = 0;
    let last = '';
    const update = () => {
      raf = 0;
      // ขอบล่าง header รวมเส้นแล้ว = จุดเริ่มแถบช่องว่าง
      const start = header.getBoundingClientRect().bottom;
      const gap = Math.min(16, Math.max(0, Math.floor(start + 16 - box.getBoundingClientRect().bottom)));
      const value = `${gap}px`;
      if (value !== last) root.style.setProperty('--flush-gap', (last = value));
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const ro = new ResizeObserver(later);
    ro.observe(box);
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', later);
      window.removeEventListener('resize', later);
      if (raf) cancelAnimationFrame(raf);
      root.style.removeProperty('--flush-gap');
    };
  }, []);
  return null;
}
