'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Heart, LayoutDashboard, Menu, Package, ShoppingCart, User, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { StoreLogo } from '@/components/shop/store-logo';
import { isAccountingPath, isAdminMenuActive, type AdminMenuItem } from '@/lib/auth/roles';
import { logout } from '@/lib/actions/auth';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { SideIcon } from '@/components/side-icons';
import { TopLine } from './top-line';
import { usePendingPath } from './nav-progress';
import { SearchLens } from './search-lens';
import { DeliveryTagline } from './delivery-tagline';

const NAV = [
  { href: '/products', label: 'สินค้าทั้งหมด' },
  { href: '/promotions', label: 'โปรโมชัน' },
  { href: '/articles', label: 'บทความ' },
] as const;
/** โผล่เฉพาะเมื่อ login หลังบ้านอยู่ (admin/staff) — layout ฝั่ง server เป็นคนตัดสิน */
const STAFF_NAV = { href: '/admin', label: 'การจัดการ' } as const;
const ACCOUNTING_NAV = { href: '/admin/accounting', label: 'บัญชี' } as const;
type NavItem = { href: string; label: string };

/**
 * หัวเว็บฝั่งลูกค้า
 * แถบสถานะบนสุด (แบบ Shopee, จอ md+): ขวา = รายการโปรด · ประวัติการสั่งซื้อ · ชื่อผู้ใช้ (หรือ guest) — เลื่อนไปกับหน้า
 * แถบหลัก (sticky): โลโก้ · เมนู · การจัดการ/บัญชี (พนักงาน) · ตะกร้า (ขวาสุด)
 * มือถือ: หน้าร้าน = โปรไฟล์ + ตะกร้า (นำทางด้วยแถบเมนูล่าง MobileTabBar) · หน้าหลังบ้าน = ตะกร้า + ปุ่มเมนู (hamburger)
 * → drawer มือถือจึงเปิดได้เฉพาะหลังบ้าน และมีแค่เมนูหลังบ้าน + ออกจากระบบ (ไม่มีเมนูหน้าร้าน/บัญชี/หมวดหมู่ — แถบเมนูล่างทำหน้าที่แทน)
 * หลังบ้านใช้ header ตัวนี้ด้วย — เมนู "การจัดการ" active
 */
export function ShopHeader({
  storeName,
  storeLogo,
  tagline,
  cartCount,
  wishlistCount,
  isStaff = false,
  previewAdmin = false,
  showAccounting = false,
  accountingHref = ACCOUNTING_NAV.href,
  userName,
  adminItems,
}: {
  storeName: string;
  /** รูปโลโก้จากตั้งค่าร้าน */
  storeLogo?: string;
  tagline?: string;
  cartCount: number;
  wishlistCount: number;
  /** login หลังบ้านอยู่ → แสดงเมนู "การจัดการ" */
  isStaff?: boolean;
  /** โหมดพัฒนา: guest เห็นเมนูการจัดการบนจอใหญ่ด้วย (มือถือไม่แสดง) */
  previewAdmin?: boolean;
  /** มีสิทธิ์หน้าใดหน้าหนึ่งในเมนูบัญชี (การเงิน/คำสั่งซื้อ/ผู้ใช้) → เมนู "บัญชี" ต่อท้ายการจัดการ */
  showAccounting?: boolean;
  /** หน้าแรกของเมนูบัญชีที่คนนี้เข้าได้ — ไม่มีสิทธิ์การเงินจะเริ่มที่คำสั่งซื้อ */
  accountingHref?: string;
  /** ชื่อที่แสดงของบัญชีที่ login (เช่น ผู้ดูแลระบบ) · ไม่มี = ยังไม่ login → "เข้าสู่ระบบ" พาไปบาน login ในโปรไฟล์ */
  userName?: string | null;
  /** หน้าหลังบ้านส่งเมนู (กรองสิทธิ์แล้ว) มาใส่ drawer มือถือ — จอใหญ่เมนูอยู่ใน card ซ้ายของ AdminShell */
  adminItems?: AdminMenuItem[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // อยู่หน้าหลังบ้าน (layout admin ส่งเมนูมา) → มือถือมี hamburger
  const onAdmin = Boolean(adminItems);
  const onProfile = ['/account', '/orders', '/order/', '/wishlist'].some((p) => pathname.startsWith(p));

  // ปิด drawer ทุกครั้งที่เปลี่ยนหน้า — ปรับ state ระหว่าง render ตามแนวทาง React แทน useEffect
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <SearchLens />
      {/* เส้นสีแบรนด์ตรึงบนสุด + วิ่งตอนโหลดหน้า */}
      <TopLine />
      {/* แถบสถานะค้างบนจอตลอด ไม่หดแม้เลื่อนสุดหน้า (พี่ต่อ 2026-12-10) — ของ sticky ข้างล่างบวก --bar-h */}
      <div className="status-bar sticky top-0 z-[41] hidden bg-sea-bar text-xs font-medium text-white md:block">
        {/* เว้นบน-ล่าง 2px — แถบสูง 24px */}
        <div className="mx-auto flex max-w-6xl items-end px-4 py-0.5 leading-5">
          {tagline && <DeliveryTagline text={tagline} />}
          <nav aria-label="แถบสถานะ" className="ml-auto flex items-center gap-4">
            <Link href="/wishlist" className="flex items-center gap-1 hover:underline">
              <Heart className="size-3.5" aria-hidden />
              รายการโปรด{wishlistCount > 0 && ` (${wishlistCount})`}
            </Link>
            {/* บัญชีหลังบ้านไม่ได้สั่งซื้อเอง — ไม่มีประวัติการสั่งซื้อ (พี่ต่อสั่ง 2026-12-08) */}
            {!isStaff && (
              <Link href="/orders" className="flex items-center gap-1 hover:underline">
                <Package className="size-3.5" aria-hidden />
                ประวัติการสั่งซื้อ
              </Link>
            )}
            <Link href={userName ? '/account' : '/account?login=1'} className="flex items-center gap-1 hover:underline">
              <User className="size-3.5" aria-hidden />
              {userName ?? 'เข้าสู่ระบบ'}
            </Link>
            {/* login แล้ว: "| ออกจากระบบ" ต่อท้ายชื่อ (พี่ต่อสั่ง 2026-09-15) — gap-4 ของ nav อยู่ระหว่าง | กับชื่อ/ปุ่มพอดี */}
            {userName && (
              <>
                <span className="-mx-2 text-white/70" aria-hidden>
                  |
                </span>
                <form action={logout}>
                  <button type="submit" className="hover:underline">
                    ออกจากระบบ
                  </button>
                </form>
              </>
            )}
          </nav>
        </div>
      </div>

    {/* พื้นทึบ ไม่ใช้ backdrop-blur — ตอนแบนเนอร์ใหญ่เลื่อนมุดใต้ header การเบลอต้องคำนวณใหม่ทุกเฟรม ทำให้กระตุก (พี่ต่อเห็นตอนเลื่อนไปหมวดหมู่) */}
    <header className="site-header sticky top-[var(--bar-h)] z-40 border-b border-line bg-surface transition-[top] duration-200 motion-reduce:transition-none">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        {/* เมนูต่อจากโลโก้เลย — เดิมยืดตามความกว้างแผงหมวดหมู่ พอชื่อร้านสั้นจะเหลือช่องว่างกว้าง (พี่ต่อ 2026-12-09) */}
        <nav aria-label="เมนูหลัก" className={cn('flex min-w-0 items-center', (isStaff || previewAdmin) && 'flex-1')}>
          <div className="flex min-w-0 items-center md:gap-5">
            {/* โลโก้ = รูปจากตั้งค่าร้าน (พี่ต่อ 2026-12-31) · class ตัวหนังสือมีไว้ตอนไม่มีรูป
                ยกขึ้น 2px (พี่ต่อ 2027-01-01 "ต่ำกว่าปกติ") — รูปอยู่กลางพอดีแต่ตัวใหญ่ krit/care อยู่ล่างรูป (the/หัวใจอยู่บน) น้ำหนักภาพต่ำกว่ากลาง ~3.7px · top ของ relative ไม่กระทบ layout */}
            <Link href="/" className="relative -top-0.5 flex min-w-0 items-center text-3xl font-bold tracking-tight text-brand">
              <StoreLogo name={storeName} logo={storeLogo} />
            </Link>
            {/* เมนูกดลง 4px ให้กลางตัวหนังสือตรงกลางตัว krit/care (พี่ต่อ 2027-01-01 "เมนูดูสูงไป" — วัดแล้วสูงกว่า 3.75px) · top ของ relative ไม่กระทบ layout */}
            <NavLink item={NAV[0]} pathname={pathname} className="top-1 hidden shrink-0 md:block" />
          </div>
          <div className="ml-1 hidden items-center gap-1 md:flex">
            {NAV.slice(1).map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} className="top-1" />
            ))}
          </div>
          {/* การจัดการ · บัญชี ชิดขวาก่อนตะกร้า */}
          {(isStaff || previewAdmin) && (
            <div className="ml-auto hidden items-center gap-1 md:flex">
              <NavLink item={STAFF_NAV} pathname={pathname} className="top-1" />
              {showAccounting && <NavLink item={{ ...ACCOUNTING_NAV, href: accountingHref }} pathname={pathname} className="top-1" />}
            </div>
          )}
        </nav>

        {/* ไม่มีช่องค้นหาใน header (พี่ต่อไม่ชอบ) — ค้นหาได้ในหน้ารายการสินค้า · ไม่มี hover effect */}
        <div className="ml-auto flex items-center">
          {/* มือถือ: [การจัดการ] [โปรไฟล์] [ตะกร้า] (พี่ต่อ 2026-12-09: แถบล่างช่องขวาสุดเป็นบทความ) · การจัดการแสดงเฉพาะตอน login พนักงาน แม้โหมดพัฒนา · หลังบ้านเข้าเมนูด้วย hamburger อยู่แล้ว */}
          {isStaff && !onAdmin && (
            <Link href="/admin" aria-label="การจัดการ" className="flex size-9 items-center justify-center text-ink md:hidden">
              <LayoutDashboard className="size-5" aria-hidden />
            </Link>
          )}
          <Link
            href="/account"
            aria-label="โปรไฟล์"
            data-profile-icon
            aria-current={onProfile ? 'page' : undefined}
            className={cn('flex size-9 items-center justify-center md:hidden', onProfile ? 'text-brand' : 'text-ink')}
          >
            <span className={cn('tab-icon flex [&>svg]:size-[22px]!', onProfile && 'tab-icon-play')}>
              <SideIcon name="profile" />
            </span>
          </Link>
          {/* ตะกร้าแสดงทุกบัญชีทุกหน้า (พี่ต่อ 2026-12-08: ยังไม่ต้องซ่อน)
              md+ กดลง 2px = ครึ่งของเมนู (พี่ต่อ 2027-01-01 ลองลง 4px เท่าเมนูแล้วต่ำไป ลองกลาง header แล้วสูงไป) · มือถือคงกลางคู่ไอคอนโปรไฟล์
              สีเหมือนเมนู: ink · ชี้ = aqua-deep · อยู่หน้าตะกร้าก็ไม่เปลี่ยนสี (พี่ต่อ 2027-01-01 teal เข้มเกิน)
              md+ เส้น 1.75 = หนาเท่าตัวหนังสือเมนู (~1.2px วัดจากจอ) · มือถือคง 2 ให้เท่าไอคอนโปรไฟล์และคนเข็นรถ (walk-cart-out) */}
          <Link
            href="/cart"
            data-cart-target
            aria-label={cartCount > 0 ? `ตะกร้า ${cartCount} ชิ้น` : 'ตะกร้า'}
            title="ตะกร้า"
            className="relative flex size-9 items-center justify-center text-ink hover:text-aqua-deep md:top-0.5"
          >
            <ShoppingCart className="size-5 md:stroke-[1.75]" aria-hidden />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-aqua px-1 text-center text-[10px] font-bold leading-4 text-white">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'}
            className={cn('size-9 items-center justify-center min-[48rem]:hidden', onAdmin ? 'flex' : 'hidden')}
          >
            {/* หลังบ้านไม่มีแผงเมนูต่ำกว่า 768 (ดู AdminShell) จึงมีปุ่มนี้ถึง 767 แม้ md = 672 */}
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {/* drawer มือถือ — เปิดได้เฉพาะหลังบ้าน: เมนูหลังบ้าน (แดชบอร์ด … ตั้งค่าร้าน) + ออกจากระบบ เท่านั้น ไม่มีหัวข้อ/เมนูหน้าร้าน (พี่ต่อสั่ง 2026-09-15) */}
      {adminItems && (
        <div id="mobile-menu" hidden={!open} className="border-t border-line bg-surface px-4 py-4 min-[48rem]:hidden">
          <nav aria-label="เมนูหลังบ้าน (มือถือ)" className="flex flex-col">
            {adminItems.map(({ href, label, icon }) => {
              const active = isAdminMenuActive(href, pathname);
              return (
                <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={sideNavRow(active)}>
                  <SideNavIcon active={active} icon={icon} />
                  {label}
                </Link>
              );
            })}
            <form action={logout}>
              <button type="submit" className="w-full rounded-lg px-3 py-2.5 text-left font-medium text-danger-ink hover:bg-danger-soft">
                ออกจากระบบ
              </button>
            </form>
          </nav>
        </div>
      )}
    </header>
    </>
  );
}

function isNavActive(item: NavItem, pathname: string) {
  // บัญชีมีเมนูของตัวเอง (เงิน · คำสั่งซื้อ · จัดส่ง · การชำระเงิน · ผู้ใช้) — "การจัดการ" ต้องไม่ติดสถานะเลือกพร้อมกัน
  return item.label === ACCOUNTING_NAV.label
    ? isAccountingPath(pathname)
    : item.href === STAFF_NAV.href
      ? pathname.startsWith(item.href) && !isAccountingPath(pathname)
      : pathname.startsWith(item.href);
}

function NavLink({ item, pathname, className }: { item: NavItem; pathname: string; className?: string }) {
  // กดเปลี่ยนหน้า = เส้นใต้ย้ายไปวิ่งใต้เมนูปลายทางทันทีแบบ progress แล้วขึ้นจุดเมื่อโหลดเสร็จ (พี่ต่อ 2026-12-13)
  // aria-current ยังบอกหน้าที่เปิดอยู่จริง ส่วนหน้าตาใช้ data-nav
  const pending = usePendingPath();
  const shown = isNavActive(item, pending ?? pathname);
  return (
    <Link
      href={item.href}
      aria-current={isNavActive(item, pathname) ? 'page' : undefined}
      data-nav={shown ? (pending ? 'loading' : 'on') : undefined}
      // เมนูที่เลือกบอกด้วยเส้นใต้หนาสีหลักต่อท้ายด้วยจุดกลม (พี่ต่อ 2026-12-08) · ::after = เส้น ::before = จุด ไม่กระทบระยะ · สี/อนิเมชันอยู่ที่ .nav-mark
      // hover เปลี่ยนแค่สีตัวอักษร ไม่โชว์เส้นจาง (พี่ต่อ 2026-12-09)
      className={cn(
        'nav-mark relative px-3 py-2 text-sm font-medium whitespace-nowrap text-ink hover:text-aqua-deep after:absolute after:right-[18.5px] after:bottom-[7px] after:left-3 after:h-[3px] after:rounded-full before:absolute before:right-3 before:bottom-[7px] before:size-1 before:translate-y-[0.5px] before:rounded-full',
        className,
      )}
    >
      {item.label}
    </Link>
  );
}
