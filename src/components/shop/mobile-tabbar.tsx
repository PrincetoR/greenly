'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
 * หน้าอ่านบทความ (/articles/<slug>) ช่องบทความกลายเป็นปุ่มย้อนกลับ ลูกศรอยู่ในเม็ดยาเดิม (พี่ต่อ 2026-12-30 — แทนปุ่มกลับในหน้า)
 * ตัวเว้นที่ (spacer) สูงเท่าแถบอยู่ท้าย layout ให้ footer ไม่ถูกทับ
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  // อยู่ในบทความ = ช่องบทความเป็นปุ่มย้อนกลับ
  const reading = pathname.startsWith('/articles/');
  // นับการเปลี่ยนหน้าภายในเว็บ (แถบนี้อยู่ใน layout ไม่ถูกถอดตอนเปลี่ยนหน้า) — เปิดบทความจากลิงก์ข้างนอก history.back จะพาออกนอกเว็บ
  // เทียบกับหน้าแรกที่เปิด ไม่นับจำนวนรอบ effect (dev StrictMode รัน effect ซ้ำตอน mount)
  const firstPath = useRef(pathname);
  const moved = useRef(false);
  useEffect(() => {
    if (pathname !== firstPath.current) moved.current = true;
  }, [pathname]);
  // ช่องบทความสลับ หนังสือ ↔ ลูกศร ด้วยท่าเลื่อนขวาไปซ้าย (พี่ต่อ 2026-12-30): เข้าหน้าอ่าน = หนังสือออกซ้าย ลูกศรเข้าจากขวา · กดย้อนกลับ = ลูกศรออก หนังสือเข้า
  // เปลี่ยนหน้าทันทีไม่รอท่าจบ · swap = ท่าที่กำลังเล่น (to = ตัวที่กำลังเข้า, at = หน้าตอนเริ่ม)
  // swappedAt = กดย้อนกลับจบท่าแล้วแต่ยังอยู่หน้าเดิม (เน็ตช้า) — โชว์หนังสือค้างไว้ ไม่เด้งกลับเป็นลูกศร · ล้างเมื่อเปลี่ยนหน้า
  const [swap, setSwap] = useState<{ to: 'arrow' | 'book'; at: string } | null>(null);
  const [swappedAt, setSwappedAt] = useState<string | null>(null);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    // ตามหน้าที่เปลี่ยนระหว่าง render (ไม่ใช้ effect — ไม่งั้นเฟรมแรกของหน้าบทความเห็นลูกศรโผล่ก่อนท่าเริ่ม)
    setSeenPath(pathname);
    setSwappedAt(null);
    if (reading && !seenPath.startsWith('/articles/') && swap?.to !== 'book' && !matchMedia('(prefers-reduced-motion: reduce)').matches) setSwap({ to: 'arrow', at: pathname });
  }
  const arrow = reading && swappedAt !== pathname;
  const back = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setSwappedAt(pathname);
    else setSwap({ to: 'book', at: pathname });
    // มาจากหน้าอื่นในเว็บ = ย้อน history · เปิดบทความตรง/รีเฟรช = ไปหน้ารายการบทความ
    if (moved.current) router.back();
    else router.push('/articles');
  };
  const slide = (who: 'arrow' | 'book') => (!swap ? undefined : swap.to === who ? 'tab-swap-in' : 'tab-swap-out');
  // ช่องบทความใช้โครงเดียวทุกสถานะ (key คงที่) หนังสือที่เลื่อนเข้ามาจึงเป็นตัวเดิมต่อไป ไม่ถูกสร้างใหม่แล้วเล่นท่าเด้งซ้ำ
  const articleIcon = (
    <span
      className="tab-swap"
      onAnimationEnd={(e) => {
        // ท่าเด้งของหนังสือ (.si) ก็ส่ง event ขึ้นมา — จบเมื่อตัวที่เลื่อนเข้าถึงที่
        if (!swap || e.animationName !== 'tab-swap-in') return;
        if (swap.to === 'book') setSwappedAt(swap.at);
        setSwap(null);
      }}
    >
      {(swap || arrow) && (
        <span key="arrow" className={cn('tab-swap-item', slide('arrow'))}>
          <ArrowLeft aria-hidden />
        </span>
      )}
      {(swap || !arrow) && (
        // ระหว่างเลื่อนเข้าปิดท่าเด้งของหนังสือ — ถึงที่แล้วค่อยเด้ง (ตอนเม็ดยาสว่าง)
        <span key="book" className={cn('tab-swap-item', slide('book'))}>
          <SideIcon name="articles" />
        </span>
      )}
    </span>
  );
  const iconFor = (t: Tab) => (t.href === '/articles' ? (arrow ? <ArrowLeft aria-hidden /> : <SideIcon name={t.icon} />) : <SideIcon name={t.icon} />);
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
    const isArticles = t.href === '/articles';
    return (
      <Link
        key={t.href}
        href={t.href}
        aria-label={isArticles && arrow ? 'ย้อนกลับ' : t.label}
        aria-current={on ? 'page' : undefined}
        // ช่องบทความในหน้าอ่าน = ย้อนกลับ (ยังเป็น Link ตัวเดิม เม็ดยา/ไอคอนไม่ถูกสร้างใหม่ตอนสลับ)
        onClick={isArticles && reading ? (e) => {
          e.preventDefault();
          if (swap?.to !== 'book') back();
        } : undefined}
        className={cn('flex h-18 items-center justify-center', lit ? 'text-white' : 'text-muted')}
      >
        {/* หน้าที่อยู่ตอนนี้ = เม็ดยาสีหลักหลังไอคอน · ตอนเปลี่ยนเมนูสีย้ายไปอยู่ในชั้นที่ไหล */}
        {/* ใส่ tab-icon-play ตอนสีไหลมาถึงแล้ว (ไม่ใช่ตอน url เปลี่ยน ไม่งั้นชั้นสีทับช่วงต้นของท่า) · เล่นรอบเดียว กดซ้ำที่เดิมไม่เล่นใหม่ */}
        <span className={cn('tab-icon flex h-9 w-16 max-w-[calc(100%-4px)] items-center justify-center rounded-full', lit && 'tab-icon-play bg-sea', isArticles && swap && 'overflow-hidden')}>
          {isArticles ? articleIcon : <SideIcon name={t.icon} />}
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
                  <span className="tab-icon">{iconFor(t)}</span>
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

