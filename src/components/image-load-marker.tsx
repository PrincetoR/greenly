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
    // รูปที่เพิ่งใส่ลงหน้า (สลับหมวด/เปลี่ยนหน้า) แต่อยู่ในแคชแล้ว → ติดธงทันทีก่อนเบราว์เซอร์วาด + ไม่จางขึ้น (data-instant)
    // ไม่งั้นรอ event load (ช้าไปหนึ่งเฟรม) แล้วจาง 0.2 วิ ทุกการ์ดหายวูบแล้วค่อยขึ้น = กะพริบ (พี่ต่อ 2026-12-13)
    // MutationObserver ทำงานเป็น microtask หลัง React แก้ DOM ก่อนวาดเฟรมถัดไป
    const instant = (img: HTMLImageElement) => {
      if (img.dataset.loaded === undefined && img.complete && img.naturalWidth > 0) {
        img.dataset.instant = '';
        img.dataset.loaded = '';
      }
    };
    const observer = new MutationObserver((records) => {
      for (const r of records)
        for (const node of r.addedNodes) {
          if (node instanceof HTMLImageElement) instant(node);
          else if (node instanceof Element) node.querySelectorAll('img').forEach(instant);
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      document.removeEventListener('load', onDone, true);
      document.removeEventListener('error', onDone, true);
    };
  }, []);
  return null;
}
