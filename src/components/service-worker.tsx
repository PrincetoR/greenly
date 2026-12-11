'use client';

import { useEffect } from 'react';

/* เฉพาะ production — ตอน dev ไฟล์โค้ดชื่อเดิมแต่เนื้อหาเปลี่ยน ถ้าเก็บไว้จะแก้แล้วไม่เห็นผล */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
  }, []);
  return null;
}
