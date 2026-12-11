'use client';

import { usePathname, useRouter } from 'next/navigation';
import { startTransition, useEffect, useRef } from 'react';

/** หน้าที่เบราว์เซอร์จำไว้ทั้งวัน (unstable_dynamicStaleTime = 86400) — ตะกร้า/ชำระเงิน/ออเดอร์ไม่จำ ขอใหม่ทุกครั้งอยู่แล้ว */
const CACHED = /^\/(?:$|products(?:\/|$)|product\/|promotions$|articles(?:\/|$)|search$|account$)/;
/** เพิ่งเห็นหน้านี้ไม่ถึงเท่านี้ ถือว่ายังสด ไม่ต้องขอซ้ำ */
const FRESH_MS = 15_000;
/** แอปถูกพับไว้นานเกินนี้ กลับมาแล้วขอข้อมูลหน้าปัจจุบันใหม่ */
const RESUME_MS = 60_000;

/**
 * จำหน้าไว้นาน + อัปเดตเงียบ ๆ ด้านหลัง (พี่ต่อเลือก 2026-12-11):
 * กลับมาหน้าที่เคยเปิด → ขึ้นทันทีจากที่จำไว้ แล้ว router.refresh() ขอข้อมูลล่าสุด (ราคา สต็อก โปร) มาแทนที่ในหน้าเดิม
 * ไม่มี skeleton ไม่เสียตำแหน่งเลื่อน state ฝั่ง client อยู่ครบ · refresh ล้างแค่หน้าปัจจุบัน หน้าอื่นที่จำไว้ยังอยู่
 * เข้าหน้าครั้งแรก = เพิ่งขอจากเซิร์ฟเวอร์อยู่แล้ว ไม่ขอซ้ำ · แอปกลับมาจากพื้นหลังนานกว่า 1 นาที ก็ขอใหม่
 */
export function BackgroundRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const seen = useRef(new Map<string, number>());

  useEffect(() => {
    const key = location.pathname + location.search;
    const last = seen.current.get(key);
    seen.current.set(key, Date.now());
    if (last === undefined || Date.now() - last < FRESH_MS || !CACHED.test(location.pathname)) return;
    // รอให้หน้าที่จำไว้วาดเสร็จก่อน แล้วค่อยขอ — transition: ไม่บล็อกการแตะ/เลื่อนระหว่างรอ
    const id = window.setTimeout(() => startTransition(() => router.refresh()), 250);
    return () => window.clearTimeout(id);
  }, [pathname, router]);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > RESUME_MS && CACHED.test(location.pathname)) {
        seen.current.set(location.pathname + location.search, Date.now());
        startTransition(() => router.refresh());
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [router]);

  return null;
}
