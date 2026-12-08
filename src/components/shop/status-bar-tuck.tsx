'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * แถบสถานะค้างบนจอตลอด จะหดก็ต่อเมื่อ "อยู่สุดหน้าแล้วยังฝืนเลื่อนลงอีกที" (พี่ต่อสั่ง) · เลื่อนขึ้นแล้วกลับมา
 * แค่ฟังเหตุการณ์แบบ passive ไม่แย่งการเลื่อนของเบราว์เซอร์
 * ต้องเป็น "การเลื่อนครั้งใหม่ที่เริ่มตอนอยู่สุดแล้ว" — ไม่งั้นแรงเฉื่อย trackpad ที่พาลงมาถึงก้นจะทำให้หดทันที
 */
export function StatusBarTuck() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const atBottom = () => window.scrollY + window.innerHeight >= root.scrollHeight - 1;
    // หน้าที่แทบไม่มีให้เลื่อนไม่หด — แถบยังกินที่เดิมอยู่ หดแล้วจะเห็นเป็นช่องว่าง
    const tuck = () => {
      if (window.scrollY > 24) root.classList.add('bar-tucked');
    };
    const show = () => root.classList.remove('bar-tucked');

    // เวลาที่มาถึงก้นหน้า — ใช้แทนการดูตำแหน่งตอน event มา เพราะ listener แบบ passive อาจทำงานหลังหน้าเลื่อนไปแล้ว
    let bottomSince: number | null = atBottom() ? 0 : null;
    const settled = (now: number) => bottomSince !== null && now - bottomSince > 150;

    let lastWheel = 0;
    let armed = false;
    const onWheel = (e: WheelEvent) => {
      const fresh = e.timeStamp - lastWheel > 200;
      lastWheel = e.timeStamp;
      if (fresh) armed = settled(e.timeStamp);
      if (e.deltaY < 0) show();
      else if (armed && e.deltaY > 0) tuck();
    };

    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touchY = settled(e.timeStamp) ? e.touches[0].clientY : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY !== null && touchY - e.touches[0].clientY > 40) tuck();
    };

    const onScroll = (e: Event) => {
      if (atBottom()) bottomSince ??= e.timeStamp;
      else {
        bottomSince = null;
        show();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', onScroll);
      show();
    };
  }, [pathname]);

  return null;
}
