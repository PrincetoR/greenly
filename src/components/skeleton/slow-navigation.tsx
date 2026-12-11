'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { skeletonFor } from './shop-skeleton';
import { adminSkeletonFor } from './admin-skeleton';
import { revealInOrder } from './reveal';
import { dropKeyboard } from '@/components/shop/search-keyboard';

/** ช้ากว่านี้ถึงจะขึ้นโครง — โหลดปกติจบก่อน ผู้ใช้ไม่เห็นอะไรแวบ */
const SLOW_MS = 800;

/** ให้การเปลี่ยนหน้าที่ไม่ใช่การกดลิงก์ (dropdown หมวด) บอกปลายทางได้ */
export const announceNavigation = (href: string) => window.dispatchEvent(new CustomEvent('nav:start', { detail: href }));

/**
 * หน้าเดิมค้างไว้ก่อน ถ้าหน้าใหม่ยังไม่มาใน 0.8 วิ จึงสลับเป็นโครงการ์ดของปลายทาง
 * ไม่ใช้ loading.tsx เพราะมันลบหน้าเดิมทันทีที่กด (โหลดไวก็แวบ) และทำให้หน้าไม่พบตอบ 200
 */
export function SlowNavigation({
  categories = [],
  scope = 'shop',
  children,
}: {
  /** ชื่อหมวดที่เปิดอยู่ ให้โครงการ์ดหมวดสูงและมีจำนวนเท่าจริง */
  categories?: string[];
  /** admin = วางในคอลัมน์เนื้อหาหลังบ้าน (พี่ต่อ 2026-12-10) สนใจเฉพาะปลายทาง /admin · shop ไม่สนใจ /admin เพราะคนละเปลือก */
  scope?: 'shop' | 'admin';
  children: ReactNode;
}) {
  const pick = (to: string) => (scope === 'admin' ? adminSkeletonFor(to) : skeletonFor(to, categories));
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });
  const pathname = usePathname();
  const current = useRef(pathname);
  const timer = useRef(0);
  const [slow, setSlow] = useState<{ to: string; from: string } | null>(null);

  // หน้าใหม่มาแล้ว ล้างทิ้งตั้งแต่ตอน render ไม่ให้โครงทับหน้าใหม่แม้เฟรมเดียว
  if (slow && slow.from !== pathname) setSlow(null);

  // โครงต้องเริ่มที่บนสุดเหมือนหน้าจริงตอนมาถึง ไม่งั้นกดตอนเลื่อนอยู่ล่าง โครงจะโผล่กลางหน้า
  const shown = slow !== null;
  const content = useRef<HTMLDivElement>(null);
  const covered = useRef(false);
  useLayoutEffect(() => {
    if (shown) window.scrollTo({ top: 0, behavior: 'instant' });
    // เพิ่งเลิกบังด้วยโครง = หน้าใหม่มาแล้ว
    else if (covered.current) revealInOrder(content.current);
    covered.current = shown;
  }, [shown]);

  useEffect(() => {
    current.current = pathname;
    clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    const start = (href: string) => {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      clearTimeout(timer.current);
      // เปลี่ยนแค่ query (ค้นหา/เรียง) ไม่ต้องมีโครง ของเดิมยังอยู่ · กดเมนูของหน้าเดิมระหว่างรอหน้าอื่น = เลิกรอ
      if (url.pathname === location.pathname) {
        setSlow(null);
        dropKeyboard();
        return;
      }
      const to = decodeURIComponent(url.pathname);
      // เปลี่ยนใจไปหน้าอื่นก่อนหน้าค้นหามาถึง ช่องตัวแทนต้องไม่ค้างทับ
      if (to !== '/search') dropKeyboard();
      if (!pickRef.current(to)) return;
      timer.current = window.setTimeout(() => {
        setSlow({ to, from: current.current });
        // เผื่อเปลี่ยนหน้าไม่สำเร็จ คืนหน้าเดิม
        timer.current = window.setTimeout(() => setSlow(null), 20000);
      }, to === '/search' ? 0 : SLOW_MS); // หน้าค้นหาไม่มีเนื้อหา เคลียร์จอให้ช่องตัวแทนทันที
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest('a[href]');
      if (!a || a.getAttribute('target') === '_blank' || a.hasAttribute('download')) return;
      start((a as HTMLAnchorElement).href);
    };
    const onStart = (e: Event) => start((e as CustomEvent<string>).detail);
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', dropKeyboard);
    window.addEventListener('nav:start', onStart);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', dropKeyboard);
      window.removeEventListener('nav:start', onStart);
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      {slow && (
        <div role="status" aria-label="กำลังโหลด" className="skeleton-page">
          {pick(slow.to)}
        </div>
      )}
      {/* ซ่อนไม่ถอด หน้าเดิมกลับมาได้โดยไม่เสียสถานะ */}
      <div ref={content} style={{ display: slow ? 'none' : 'contents' }}>
        {children}
      </div>
    </>
  );
}
