'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SideIcon } from '@/components/side-icons';
import { SearchGlyph } from './search-glyph';
import { holdKeyboard } from './search-keyboard';
import { cn } from '@/lib/cn';

type Tab = { href: string; label: string; icon: string; active: (p: string) => boolean };

const TABS: Tab[] = [
  { href: '/', label: 'หน้าแรก', icon: 'home', active: (p) => p === '/' },
  // ถุงช้อปปิ้ง — พี่ต่อขอไอคอนที่ดูเป็นสินค้า/น่ากด (เดิมเป็นกล่องพัสดุ)
  { href: '/products', label: 'สินค้าทั้งหมด', icon: 'shopping-bag', active: (p) => p.startsWith('/products') || p.startsWith('/product/') },
  { href: '/promotions', label: 'โปรโมชัน', icon: 'promotions', active: (p) => p.startsWith('/promotions') },
];
const PROFILE_TAB: Tab = { href: '/account', label: 'โปรไฟล์', icon: 'profile', active: (p) => p.startsWith('/account') || p.startsWith('/orders') || p.startsWith('/order/') || p.startsWith('/wishlist') };
/** login หลังบ้าน (staff/admin) → ช่องขวาสุดเป็นทางเข้า "การจัดการ" แทนโปรไฟล์ (พี่ต่อสั่ง) */
const ADMIN_TAB: Tab = { href: '/admin', label: 'การจัดการ', icon: 'dashboard', active: (p) => p.startsWith('/admin') };

/** ปุ่มค้นหาลอยอยู่หรือเปล่าครั้งล่าสุด — อยู่นอก component เพราะข้าม layout (หลังบ้าน↔ร้าน) แถบถูกสร้างใหม่ */
let lastRaised = false;

/**
 * แถบเมนูล่างบนมือถือ (พี่ต่อสั่ง 2026-09-15): หน้าแรก · สินค้าทั้งหมด · [ค้นหา] · โปรโมชัน · โปรไฟล์ — ไอคอนล้วนไม่มีชื่อ · แสดงทั้งหน้าร้านและหลังบ้าน (layout ทั้งสอง render)
 * ปุ่มค้นหาตรงกลาง (พี่ต่อสั่ง 2026-12-08): ปกติเป็นไอคอนระดับเดียวกับปุ่มอื่น · อยู่หน้า /search = วงกลม 64 ลอยขึ้นทาบเส้นบนครึ่งวง
 *   มีช่องใสรอบวงกว้าง 12px · กดแล้วโฟกัสช่องค้นหาและเปิดคีย์บอร์ดทันที (search-keyboard.ts)
 * หน้า /search ยังมีแถบนี้ (พี่ต่อขอ) — ซ่อน footer เว็บอย่างเดียว
 * ช่องขวาสุด: guest = โปรไฟล์ · login หลังบ้าน (staff/admin) = การจัดการ (/admin)
 * หน้าสินค้าไม่แสดง — มีแถบ [ใส่ตะกร้า · หัวใจ] ติดล่างแทน (แบบ Shopee/Lazada) ไม่งั้นวงกลมค้นหาทับปุ่ม
 * ตัวเว้นที่ (spacer) สูงเท่าแถบอยู่ท้าย layout ให้ footer ไม่ถูกทับ
 */
export function MobileTabBar({ staff = false }: { staff?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const searching = pathname === '/search';
  const [raised, setRaised] = useState(lastRaised);
  // เปลี่ยนท่าหลังวาดท่าเดิมไปแล้วหนึ่งเฟรม transition ถึงจะเล่นทั้งขาขึ้นและขายุบกลับ
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        lastRaised = searching;
        setRaised(searching);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [searching]);
  // หน้าสินค้ามีแถบปุ่มใส่ตะกร้าติดล่างจอเอง ซ่อนแถบเมนู ไม่งั้นบังปุ่ม
  if (pathname.startsWith('/product/')) return null;

  const search = () => {
    if (pathname === '/search') {
      document.querySelector<HTMLInputElement>('input[aria-label="ค้นหาทั้งเว็บ"]')?.focus();
      return;
    }
    holdKeyboard();
    router.push('/search');
  };

  const item = (t: Tab) => {
    const on = t.active(pathname);
    return (
      <Link key={t.href} href={t.href} aria-label={t.label} aria-current={on ? 'page' : undefined} className={cn('flex h-18 items-center justify-center', on ? 'text-white' : 'text-muted')}>
        {/* หน้าที่อยู่ตอนนี้ = เม็ดยาสีหลักหลังไอคอน */}
        {/* class tab-icon-play ถูกใส่ตอนเพิ่งถูกเลือก ท่าจึงเล่นรอบเดียว (กดซ้ำที่เดิมไม่เล่นใหม่) */}
        <span className={cn('tab-icon flex h-9 w-16 max-w-[calc(100%-4px)] items-center justify-center rounded-full', on && 'tab-icon-play bg-sea')}>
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
        <div className={cn('tabbar-bg absolute inset-0 border-t border-line bg-surface', raised && 'tabbar-bg-hole')} aria-hidden />
        <div className="relative grid grid-cols-5">
          {TABS.slice(0, 2).map(item)}
          <button type="button" onClick={search} aria-label="ค้นหา" aria-current={searching ? 'page' : undefined} className="relative h-18">
            {/* ตัววงเดียวกันทั้งสองท่า เลื่อนขึ้น/ยุบลงด้วย transition */}
            <span
              className={cn(
                'absolute top-1 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full transition-[translate,background-color,color] duration-300 ease-out motion-reduce:transition-none',
                raised ? 'search-orb -translate-y-9 bg-aqua text-white [--scan-bg:var(--aqua-splash)]' : 'text-muted',
              )}
            >
              <SearchGlyph className={cn('size-7 transition-[scale] duration-300 motion-reduce:transition-none', !raised && 'scale-[0.857]')} />
            </span>
          </button>
          {[TABS[2], staff ? ADMIN_TAB : PROFILE_TAB].map(item)}
        </div>
      </nav>
    </>
  );
}
