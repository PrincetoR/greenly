'use client';

import { useEffect } from 'react';

/**
 * ติดธงรูปที่โหลดจบแล้ว ให้ skeleton ใต้รูป (.img-bone) หยุดกะพริบ — ไม่งั้นแอนิเมชันวิ่งหลังรูปทุกใบเปลืองเครื่อง
 * ฟังที่ document (load ไม่ bubble ต้องใช้ capture) จะได้ไม่ต้องแปลงทุกรูปเป็น client component
 */
export function ImageLoadMarker() {
  useEffect(() => {
    const mark = (img: EventTarget | null) => {
      if (img instanceof HTMLImageElement) img.dataset.loaded = '';
    };
    const onDone = (e: Event) => mark(e.target);
    // ธงว่าตัวติดธงพร้อมแล้ว — กฎ skeleton ของ .img-wrap ใช้เฉพาะตอนนี้ (ก่อน hydrate รูปที่โหลดเสร็จยังไม่มีธง จะกลายเป็นกะพริบค้าง)
    document.documentElement.classList.add('img-ready');
    document.addEventListener('load', onDone, true);
    document.addEventListener('error', onDone, true);
    // รูปที่โหลดจบก่อน hydrate ไม่ยิง load ให้อีก
    Array.from(document.images).filter((i) => i.complete).forEach(mark);
    return () => {
      document.removeEventListener('load', onDone, true);
      document.removeEventListener('error', onDone, true);
    };
  }, []);
  return null;
}
