'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { skeletonFor } from './shop-skeleton';
import { adminSkeletonFor } from './admin-skeleton';
import { revealInOrder } from './reveal';
import { dropKeyboard } from '@/components/shop/search-keyboard';
import { getListingPending, setListingPending } from '@/components/shop/nav-progress';
import { listingFamily, listingKey } from '@/lib/catalog/listing-key';
import type { SkeletonCategory } from './shop-skeleton';

/**
 * หน้าร้าน: กดแล้วขึ้นโครงของปลายทางแทบทันที (พี่ต่อ 2026-12-13 เลือก "skeleton ขึ้นทันทีที่กด" — เดิมรอ 0.8 วิ
 * ระหว่างนั้นจอยังเป็นหน้าเดิมแต่เมนู/เส้นใต้ย้ายไปแล้ว) · หน่วง 60ms ไว้ให้หน้าที่จำไว้แล้ว (router cache) มาถึงก่อน จะได้ไม่แวบโครง
 * หลังบ้านยังรอ 0.8 วิ (เปลี่ยนเฉพาะคอลัมน์เนื้อหา ไม่เกี่ยวกับเมนู header)
 */
const SLOW_MS = { shop: 60, admin: 800 } as const;
/** สลับหมวดในหน้ารายการเดิม — ดูเหตุผลที่จุดใช้ */
export const LISTING_SLOW_MS = 1000;
/**
 * กดการ์ดเข้าหน้าสินค้า: รอนานกว่าเมนู — โครงที่ 60ms ขึ้นแค่ ~3 เฟรมก่อนหน้าจริงมา เห็นเป็นวาบ (จอเด้งขึ้นบนเป็นโครงเทาแล้วกลายเป็นหน้า)
 * (พี่ต่อ 2026-12-14 "เลื่อนสินค้าแล้วเข้าหน้ารายละเอียดมันวาบ") · กฎ 60ms มีไว้ให้เมนู header ที่เส้นใต้ย้ายไปก่อน การ์ดไม่มีเส้นใต้ย้าย
 * ระหว่างรอ TopLine วิ่งบอกว่ากำลังไปอยู่แล้ว · เน็ตช้าจริงค่อยขึ้นโครง
 */
const PRODUCT_SLOW_MS = 400;

/** ให้การเปลี่ยนหน้าที่ไม่ใช่การกดลิงก์ (dropdown หมวด) บอกปลายทางได้ */
export const announceNavigation = (href: string) => window.dispatchEvent(new CustomEvent('nav:start', { detail: href }));

/**
 * หน้าใหม่ยังไม่มาภายใน SLOW_MS จึงสลับเป็นโครงการ์ดของปลายทาง (หน้าร้านแทบทันทีที่กด · หลังบ้าน 0.8 วิ)
 * ไม่ใช้ loading.tsx เพราะมันลบหน้าเดิมทันทีที่กด (โหลดไวก็แวบ) และทำให้หน้าไม่พบตอบ 200
 */
export function SlowNavigation({
  categories = [],
  scope = 'shop',
  children,
}: {
  /** ชื่อหมวดที่เปิดอยู่ ให้โครงการ์ดหมวดสูงและมีจำนวนเท่าจริง */
  categories?: SkeletonCategory[];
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
  const showing = useRef(false);
  useEffect(() => {
    showing.current = slow !== null;
  });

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
      if (scope === 'shop') {
        // สลับหมวดในหน้ารายการเดิม (สินค้า↔สินค้า · โปรโมชัน↔โปรโมชัน): ไม่บังทั้งหน้า ช่องค้นหา/dropdown/แผงหมวดอยู่กับที่
        // เปลี่ยนแค่การ์ดเป็นโครง (ListingBody) — พี่ต่อ 2026-12-13 "ไม่ต้องโหลดใหม่นิ ทำไมทำเหมือนโหลดใหม่"
        const fromKey = listingKey(location.href);
        const toKey = listingKey(url.href);
        if (fromKey && toKey && listingFamily(location.pathname) === listingFamily(url.pathname)) {
          setSlow(null);
          dropKeyboard();
          // กดหมวดของหน้าที่เปิดอยู่ระหว่างรอ = ยกเลิก
          if (toKey === fromKey) {
            setListingPending(null);
            return;
          }
          // โครงการ์ดขึ้นอยู่แล้ว (เน็ตช้า) แล้วกดหมวดอื่นต่อ = คงโครงไว้ ไม่แวบกลับเป็นการ์ดของหมวดเก่า
          const covering = getListingPending()?.skeleton ?? false;
          setListingPending({ key: toKey, skeleton: covering });
          // สลับหมวดรอได้นานกว่าเปลี่ยนหน้า: แผงหมวด/ชื่อหน้าย้ายไปปลายทางแล้วตั้งแต่กด การ์ดเดิมค้างไว้แล้วจางเป็นการ์ดใหม่ (ListingBody)
          // (พี่ต่อ 2026-12-13 ชอบแบบการ์ดเก่าจางเป็นใหม่ ให้ใช้กับหมวดที่โหลดครั้งแรกด้วย — เดิมขึ้นโครงที่ 60ms)
          // ขึ้นโครงเฉพาะเน็ตช้าจริง (เกิน 1 วิ) ไม่ให้การ์ดของหมวดเก่าค้างนานใต้ชื่อหมวดใหม่
          const delay = covering ? 0 : LISTING_SLOW_MS;
          timer.current = window.setTimeout(() => {
            // หน้าโปรโมชันเปลี่ยนแค่ query — มาถึงก่อนครบเวลาหน่วงแล้วไม่ต้องขึ้นโครง
            if (listingKey(location.href) === toKey) return;
            setListingPending({ key: toKey, skeleton: true });
            timer.current = window.setTimeout(() => setListingPending(null), 60000);
          }, delay);
          return;
        }
        setListingPending(null);
      }
      // เปลี่ยนแค่ query (ค้นหา/เรียง) ไม่ต้องมีโครง ของเดิมยังอยู่ · กดเมนูของหน้าเดิมระหว่างรอหน้าอื่น = เลิกรอ
      if (url.pathname === location.pathname) {
        setSlow(null);
        dropKeyboard();
        return;
      }
      const to = decodeURIComponent(url.pathname);
      // เปลี่ยนใจไปหน้าอื่นก่อนหน้าค้นหามาถึง ช่องตัวแทนต้องไม่ค้างทับ
      if (to !== '/search') dropKeyboard();
      if (!pickRef.current(to)) {
        // ปลายทางไม่มีโครง แต่โครงของเมนูก่อนหน้ายังบังอยู่ — ห้ามค้างโครงของหน้าที่ยกเลิกไปแล้ว
        setSlow(null);
        return;
      }
      // โครงขึ้นอยู่แล้ว (รู้แล้วว่าเน็ตช้า) แล้วกดเมนูอื่นต่อ = สลับเป็นโครงของปลายทางใหม่ทันที
      // เดิมรออีก 0.8 วิ ระหว่างนั้นเห็นโครงของหน้าที่ยกเลิกไปแล้ว ขณะที่เมนู/เส้นใต้ย้ายไปแล้ว (พี่ต่อ 2026-12-13 "หลอน")
      // หน้ารายการคนละชนิด (สินค้า ↔ โปรโมชัน) ใช้แผงหมวด/ช่องค้นหา/dropdown ตำแหน่งเดียวกัน — ไม่บังทั้งหน้าด้วยโครง
      // ให้หน้าเดิมอยู่จนหน้าใหม่มา (แถบโหลด/เส้นใต้เมนูบอกว่ากำลังไป) ขึ้นโครงเฉพาะเน็ตช้าจริง (พี่ต่อ 2026-12-13: ครั้งแรกแผงหมวด ช่องค้นหา filter กระพริบหมด)
      // รายการบทความ ↔ หน้าอ่าน ↔ บทความอื่น ก็แผงหมวดเดียวกัน (พี่ต่อ 2026-12-14 เปิดบทความแล้วแผงข้างยังอยู่)
      const articleShell = (p: string) => p === '/articles' || p.startsWith('/articles/');
      const sameShell = scope === 'shop' && ((listingKey(location.href) !== null && listingKey(url.href) !== null) || (articleShell(location.pathname) && articleShell(to)));
      const delay = showing.current || to === '/search' ? 0 : sameShell ? LISTING_SLOW_MS : scope === 'shop' && to.startsWith('/product/') ? PRODUCT_SLOW_MS : SLOW_MS[scope];
      timer.current = window.setTimeout(() => {
        setSlow({ to, from: current.current });
        // เผื่อเปลี่ยนหน้าไม่สำเร็จ คืนหน้าเดิม · 60 วิ เท่ากันค้างของ TopLine (เดิม 20 วิ — 2G หน้ายังไม่มาโครงก็หายกลับหน้าเดิม)
        timer.current = window.setTimeout(() => setSlow(null), 60000);
      }, delay); // หน้าค้นหาไม่มีเนื้อหา เคลียร์จอให้ช่องตัวแทนทันที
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
  }, [scope]);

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
