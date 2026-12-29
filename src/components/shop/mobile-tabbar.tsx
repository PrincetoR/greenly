'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { SideIcon } from '@/components/side-icons';
import { SearchGlyph } from './search-glyph';
import { holdKeyboard } from './search-keyboard';
import { LIFT, useTabFlow } from './tab-flow';
import { cn } from '@/lib/cn';

type Tab = { href: string; label: string; icon: string; active: (p: string) => boolean };

const TABS: Tab[] = [
  { href: '/', label: 'หน้าแรก', icon: 'home', active: (p) => p === '/' },
  // ถุงช้อปปิ้ง — พี่ต่อขอไอคอนที่ดูเป็นสินค้า/น่ากด (เดิมเป็นกล่องพัสดุ)
  { href: '/products', label: 'สินค้าทั้งหมด', icon: 'tab-products', active: (p) => p.startsWith('/products') || p.startsWith('/product/') },
  { href: '/promotions', label: 'โปรโมชัน', icon: 'promotions', active: (p) => p.startsWith('/promotions') },
  { href: '/articles', label: 'บทความ', icon: 'articles', active: (p) => p.startsWith('/articles') },
];
/**
 * แถบเมนูล่างบนมือถือ (พี่ต่อสั่ง 2026-09-15): หน้าแรก · สินค้าทั้งหมด · [ค้นหา] · โปรโมชัน · บทความ — ไอคอนล้วนไม่มีชื่อ · แสดงทั้งหน้าร้านและหลังบ้าน (layout ทั้งสอง render)
 * ปุ่มค้นหาตรงกลาง (พี่ต่อสั่ง 2026-12-08): ปกติเป็นไอคอนระดับเดียวกับปุ่มอื่น · อยู่หน้า /search = วงกลม 64 ลอยขึ้นทาบเส้นบนครึ่งวง
 *   มีช่องใสรอบวงกว้าง 12px · กดแล้วโฟกัสช่องค้นหาและเปิดคีย์บอร์ดทันที (search-keyboard.ts)
 * หน้า /search ยังมีแถบนี้ (พี่ต่อขอ) — ซ่อน footer เว็บอย่างเดียว
 * โปรไฟล์และทางเข้าการจัดการอยู่บน header ข้างตะกร้า (พี่ต่อ 2026-12-09)
 * หน้าสินค้าไม่แสดง — มีแถบ [ใส่ตะกร้า · หัวใจ] ติดล่างแทน (แบบ Shopee/Lazada) ไม่งั้นวงกลมค้นหาทับปุ่ม
 * ตัวเว้นที่ (spacer) สูงเท่าแถบอยู่ท้าย layout ให้ footer ไม่ถูกทับ
 */
export function MobileTabBar() {
  const pathname = usePathname();
  // ช่อง 0–4 ตามตำแหน่งบนแถบ (2 = ค้นหา)
  const slotFor = (path: string) => {
    if (path === '/search') return 2;
    const i = [TABS[0], TABS[1], null, TABS[2], TABS[3]].findIndex((t) => t?.active(path));
    return i < 0 ? null : i;
  };
  const layer = useRef<HTMLDivElement>(null);
  const searchIcon = useRef<HTMLDivElement>(null);
  const liquid = useTabFlow(layer, searchIcon, pathname, slotFor);
  const bar = useRef<HTMLElement>(null);
  useAboveKeyboard(bar);
  // วงค้นหาลอยเฉพาะตอนสีนิ่งอยู่ที่ค้นหา — ระหว่างไหลชั้นสีเป็นคนวาด
  const raised = liquid.lit === 2;
  // หน้าสินค้ามีแถบปุ่มใส่ตะกร้าติดล่างจอเอง ซ่อนแถบเมนู ไม่งั้นบังปุ่ม
  if (pathname.startsWith('/product/')) return null;

  const item = (t: Tab, slot: number) => {
    const on = t.active(pathname);
    const lit = liquid.lit === slot;
    return (
      <Link key={t.href} href={t.href} aria-label={t.label} aria-current={on ? 'page' : undefined} className={cn('flex h-18 items-center justify-center', lit ? 'text-white' : 'text-muted')}>
        {/* หน้าที่อยู่ตอนนี้ = เม็ดยาสีหลักหลังไอคอน · ตอนเปลี่ยนเมนูสีย้ายไปอยู่ในชั้นที่ไหล */}
        {/* ใส่ tab-icon-play ตอนสีไหลมาถึงแล้ว (ไม่ใช่ตอน url เปลี่ยน ไม่งั้นชั้นสีทับช่วงต้นของท่า) · เล่นรอบเดียว กดซ้ำที่เดิมไม่เล่นใหม่ */}
        <span className={cn('tab-icon flex h-9 w-16 max-w-[calc(100%-4px)] items-center justify-center rounded-full', lit && 'tab-icon-play bg-sea')}>
          <SideIcon name={t.icon} />
        </span>
      </Link>
    );
  };

  return (
    <>
      <div className="h-[calc(4.5rem+env(safe-area-inset-bottom))] md:hidden" aria-hidden />
      <nav ref={bar} aria-label="เมนูมือถือ" className="tab-bar fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] data-keyboard:pb-0 md:hidden">
        {/* พื้นแถบ + เส้นบน แยกชั้นเพื่อเจาะรูรอบวงกลมค้นหา (mask ใน globals) — ตัวแถบเองโปร่ง */}
        <div className={cn('tabbar-bg absolute inset-0 border-t border-line bg-surface', liquid.hole && 'tabbar-bg-hole')} aria-hidden />
        <div className="relative grid grid-cols-5">
          {item(TABS[0], 0)}
          {item(TABS[1], 1)}
          {/* โหลดหน้าช่องค้นหา (ว่าง ๆ ขนาดเล็ก) รอไว้ก่อน กดแล้วเห็นช่องพิมพ์ทันทีไม่ต้องรอเน็ต */}
          <Link
            href="/search"
            prefetch
            aria-label="ค้นหา"
            aria-current={pathname === '/search' ? 'page' : undefined}
            className="relative block h-18"
            onClick={(e) => {
              if (pathname === '/search') {
                e.preventDefault();
                document.querySelector<HTMLInputElement>('input[aria-label="ค้นหาทั้งเว็บ"]')?.focus();
              } else holdKeyboard(); // ต้องเรียกในจังหวะแตะ คีย์บอร์ดมือถือจึงเด้ง
            }}
          >
            {/* การลอยขึ้น/ตกลงเป็นหน้าที่ของชั้นสี ตรงนี้มีแค่สองท่านิ่ง */}
            <span
              className={cn(
                'absolute top-1 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full',
                raised ? 'search-orb -translate-y-9 bg-aqua text-white [--scan-bg:var(--aqua-splash)]' : 'text-muted',
                liquid.airborne && 'invisible',
              )}
            >
              <SearchGlyph className={cn('size-7', !raised && 'scale-[0.857]')} />
            </span>
          </Link>
          {item(TABS[2], 3)}
          {item(TABS[3], 4)}
        </div>
        {/*
          * ชั้นสีที่ไหล: พื้น aqua + ไอคอนขาวชุดเดียวกัน ตัดด้วย clip-path ทุกเฟรม (tab-flow.ts) ไอคอนจึงขาวเฉพาะตรงที่สีผ่าน
          * ยื่นขึ้นเหนือแถบเพื่อวาดวงค้นหาตอนตก/ลอย
          */}
        <div ref={layer} className="tab-liquid pointer-events-none invisible absolute inset-x-0 bg-aqua text-white" style={{ top: -LIFT, height: LIFT + 72 }} aria-hidden>
          <div className="grid grid-cols-5" style={{ marginTop: LIFT }}>
            {[TABS[0], TABS[1], null, TABS[2], TABS[3]].map((t, i) => (
              <div key={i} className="flex h-18 items-center justify-center">
                {t ? (
                  <span className="tab-icon">
                    <SideIcon name={t.icon} />
                  </span>
                ) : (
                  <div ref={searchIcon}>
                    <SearchGlyph className="size-7 scale-[0.857]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}

/**
 * แป้นพิมพ์มือถือโผล่ = ยกแถบขึ้นไปวางบนแป้น (พี่ต่อ 2026-12-30 — iPhone แป้นทับแถบตอนกดค้นหา)
 * fixed bottom-0 ยึด layout viewport ซึ่งไม่หดตอนแป้นขึ้น (iOS · Android Chrome ค่าเริ่มต้น) → วัดส่วนที่แป้นบังจาก visualViewport
 * นับเฉพาะตอนโฟกัสช่องพิมพ์ (ซูมด้วยนิ้วก็ทำให้ visualViewport เล็กลง ไม่ใช่แป้น) · ตอนยก ตัด safe-area ล่าง (แป้นบังแถบ home แล้ว)
 * ขยับด้วย transform ไม่ re-render · เส้นขอบโค้งของการ์ดไม่ได้อยู่ใต้แถบนี้ จึงไม่ขัดกฎห้าม transform คั่น sticky
 */
function useAboveKeyboard(bar: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vv = window.visualViewport;
    const el = bar.current;
    if (!vv || !el) return;
    const typing = () => {
      const a = document.activeElement as HTMLElement | null;
      if (!a) return false;
      if (a.isContentEditable || a.tagName === 'TEXTAREA') return true;
      return a.tagName === 'INPUT' && !/^(button|checkbox|radio|range|color|file|submit|reset|image|hidden)$/.test((a as HTMLInputElement).type);
    };
    let raf = 0;
    const place = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const covered = window.innerHeight - vv.height - vv.offsetTop;
        const lift = typing() && vv.scale < 1.05 && covered > 60 ? Math.round(covered) : 0;
        el.style.transform = lift ? `translateY(${-lift}px)` : '';
        el.toggleAttribute('data-keyboard', lift > 0);
      });
    };
    vv.addEventListener('resize', place);
    vv.addEventListener('scroll', place);
    document.addEventListener('focusin', place);
    document.addEventListener('focusout', place);
    place();
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener('resize', place);
      vv.removeEventListener('scroll', place);
      document.removeEventListener('focusin', place);
      document.removeEventListener('focusout', place);
      el.style.transform = '';
    };
  }, [bar]);
}
