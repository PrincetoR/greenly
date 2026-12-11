'use client';

import { useEffect, useRef } from 'react';

/**
 * วางไว้ในแถวเครื่องมือ (STICKY_BAR) → เขียนความสูงจริงของแถว (รวมช่องว่างล่าง) ลง `--tool-h` ที่ <html>
 * หัวตารางเริ่มชิดใต้แถวนี้พอดี จึงติดจอตรงที่มันอยู่ตั้งแต่แรก ไม่ขยับเลยตอนเลื่อน (พี่ต่อ 2026-12-09: นิ่งเหมือนช่องค้นหา)
 * แถวสูงไม่เท่ากันทุกจอ (md เรียง 2 แถว · lg แถวเดียว) เลยต้องวัดจริง
 */
export function StickyMeasure() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bar = ref.current?.parentElement;
    if (!bar) return;
    const root = document.documentElement;
    // ความสูงจริงแบบมีเศษ — offsetHeight ปัดเลข หัวตารางจะติดคลาดจากจุดเริ่ม (เกิดร่องเห็นแถวไหลผ่าน หรือขยับเศษพิกเซลตอนเริ่มเลื่อน)
    // แถวเครื่องมือควรสูงเต็มพิกเซลด้วย (หน้าสินค้าใช้ auto-rows 44) เส้นขอบบนหัวตารางจะได้คมตกพิกเซลเต็ม
    const set = () => root.style.setProperty('--tool-h', `${bar.getBoundingClientRect().height}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--tool-h');
    };
  }, []);
  return <span ref={ref} hidden />;
}
