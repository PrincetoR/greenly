'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types';

/** หน้าเมนูหลัก (header + แถบล่างมือถือ) */
const MENU = ['/', '/products', '/promotions', '/articles'];

/**
 * โหลดหน้าเมนูหลักรอไว้ตอนเครื่องว่างหลังเปิดเว็บ — กดเมนูครั้งแรกจึงขึ้นทันทีเหมือนหน้าที่เคยเปิดแล้ว
 * (พี่ต่อ 2026-12-13: สลับ สินค้าทั้งหมด → โปรโมชัน ครั้งแรก แผงหมวด/ช่องค้นหา/filter กระพริบ = หน้ายังไม่มา เกิน 60ms เลยขึ้นโครงทั้งหน้า ~0.25 วิ)
 * Link prefetch ของ Next ข้ามหน้า dynamic — router.prefetch แบบ full ได้ข้อมูลทั้งหน้า (Next ปิด prefetch ตอน dev ทดสอบผลต้องใช้ production build)
 * เฉพาะเมนูไม่กี่หน้า (ไม่ใช่ลิงก์หมวด/สินค้าทุกตัว) · ประหยัดเน็ต (Save-Data) = ไม่โหลดล่วงหน้า · ของที่จำไว้แล้วยังสดอยู่ Next ไม่ยิงซ้ำ
 */
export function MenuPrefetch() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const run = () => {
      for (const href of MENU) if (href !== pathname) router.prefetch(href, { kind: PrefetchKind.FULL });
    };
    // รอหน้าปัจจุบันโหลดรูป/สคริปต์ของตัวเองก่อน ไม่แย่งเน็ต
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(run, { timeout: 3000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(run, 1500);
    return () => clearTimeout(id);
  }, [router, pathname]);
  return null;
}
