'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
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
      <nav aria-label="เมนูมือถือ" className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
        {/* พื้นแถบ + เส้นบน แยกชั้นเพื่อเจาะรูรอบวงกลมค้นหา (mask ใน globals) — ตัวแถบเองโปร่ง */}
        <div className={cn('tabbar-bg absolute inset-0 border-t border-line bg-surface', liquid.hole && 'tabbar-bg-hole')} aria-hidden />
        {/* เส้นขอบตามรอยแหวก — offset เข้าเนื้อแถบ 0.5px จากรูปรอยใน globals (วงรู 44.5 · มุมโค้ง 13.5) เส้นหนา 1 จึงทับตำแหน่งเดียวกับเส้นบน */}
        <svg className={cn('tabbar-line', liquid.hole && 'tabbar-line-on')} width="112.57" height="48" viewBox="0 0 112.57 48" fill="none" aria-hidden>
          <path d="M-4 0.5H0A13.5 13.5 0 0 1 13.101 10.741A44.5 44.5 0 0 0 99.469 10.741A13.5 13.5 0 0 1 112.57 0.5H116.57" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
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

