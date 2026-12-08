'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Heart, LayoutDashboard, Menu, Package, ShoppingCart, User, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { isAdminMenuActive, type AdminMenuItem } from '@/lib/auth/roles';
import { logout } from '@/lib/actions/auth';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { TopLine } from './top-line';
import { DeliveryTagline } from './delivery-tagline';
import { StatusBarTuck } from './status-bar-tuck';

const NAV = [
  { href: '/products', label: 'สินค้าทั้งหมด' },
  { href: '/promotions', label: 'โปรโมชัน' },
  { href: '/articles', label: 'บทความ' },
] as const;
/** โผล่เฉพาะเมื่อ login หลังบ้านอยู่ (admin/staff) — layout ฝั่ง server เป็นคนตัดสิน */
const STAFF_NAV = { href: '/admin', label: 'การจัดการ' } as const;
const ACCOUNTING_NAV = { href: '/admin/accounting', label: 'บัญชี' } as const;
type NavItem = (typeof NAV)[number] | typeof STAFF_NAV | typeof ACCOUNTING_NAV;

/**
 * หัวเว็บฝั่งลูกค้า
 * แถบสถานะบนสุด (แบบ Shopee, จอ md+): ขวา = รายการโปรด · ประวัติการสั่งซื้อ · ชื่อผู้ใช้ (หรือ guest) — เลื่อนไปกับหน้า
 * แถบหลัก (sticky): โลโก้ · เมนู · การจัดการ/บัญชี (พนักงาน) · ตะกร้า (ขวาสุด)
 * มือถือ (พี่ต่อสั่ง 2026-09-15): หน้าร้าน = ตะกร้าอย่างเดียว (นำทางด้วยแถบเมนูล่าง MobileTabBar) · หน้าหลังบ้าน = ตะกร้า + ปุ่มเมนู (hamburger)
 * → drawer มือถือจึงเปิดได้เฉพาะหลังบ้าน และมีแค่เมนูหลังบ้าน + ออกจากระบบ (ไม่มีเมนูหน้าร้าน/บัญชี/หมวดหมู่ — แถบเมนูล่างทำหน้าที่แทน)
 * หลังบ้านใช้ header ตัวนี้ด้วย — เมนู "การจัดการ" active และเส้นแนวตั้งตรงกับ card เมนูหลังบ้าน
 */
export function ShopHeader({
  storeName,
  tagline,
  cartCount,
  wishlistCount,
  isStaff = false,
  previewAdmin = false,
  showAccounting = false,
  userName,
  adminItems,
}: {
  storeName: string;
  tagline?: string;
  cartCount: number;
  wishlistCount: number;
  /** login หลังบ้านอยู่ → แสดงเมนู "การจัดการ" */
  isStaff?: boolean;
  /** โหมดพัฒนา: guest เห็นเมนูการจัดการด้วย (ตะกร้ายังอยู่) */
  previewAdmin?: boolean;
  /** มีสิทธิ์การเงิน → เมนู "บัญชี" ต่อท้ายการจัดการ */
  showAccounting?: boolean;
  /** ชื่อที่แสดงของบัญชีที่ login (เช่น ผู้ดูแลระบบ) · ไม่มี = ยังไม่ login → "เข้าสู่ระบบ" พาไปบาน login ในโปรไฟล์ */
  userName?: string | null;
  /** หน้าหลังบ้านส่งเมนู (กรองสิทธิ์แล้ว) มาใส่ drawer มือถือ — จอใหญ่เมนูอยู่ใน card ซ้ายของ AdminShell */
  adminItems?: AdminMenuItem[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // อยู่หน้าหลังบ้าน (layout admin ส่งเมนูมา) → มือถือมี hamburger
  const onAdmin = Boolean(adminItems);

  // ปิด drawer ทุกครั้งที่เปลี่ยนหน้า — ปรับ state ระหว่าง render ตามแนวทาง React แทน useEffect
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  return (
    <>
      {/* เส้นสีแบรนด์ตรึงบนสุด + วิ่งตอนโหลดหน้า */}
      <TopLine />
      {/* แถบสถานะค้างบนจอ (พี่ต่อสั่ง) หดเฉพาะตอนฝืนเลื่อนที่ก้นหน้า — ของ sticky ข้างล่างบวก --bar-h */}
      <StatusBarTuck />
      <div className="status-bar sticky top-0 z-[41] hidden bg-sea-bar text-xs text-white transition-transform duration-200 motion-reduce:transition-none md:block">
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
            <Link href={userName ? '/account' : '/account?login=1'} className="flex items-center gap-1 font-medium hover:underline">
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
        {/*
         * เส้นแนวตั้งร่วมกับหน้ารายการสินค้า (จอ md+):
         * กล่องซ้ายกว้าง = --aside-w และดันเมนูแรกไปชิดขวา → ขอบขวา "สินค้าทั้งหมด" = ขอบขวา card หมวดหมู่
         * เมนูถัดไปห่าง 4px + padding 12 → ข้อความ "โปรโมชัน" เริ่มตรงขอบซ้ายของการ์ดสินค้า/ช่องค้นหา
         * ทุกเมนูกว้างตามข้อความ padding ซ้าย-ขวาเท่ากัน · โลโก้ยาวเกินจะถูกตัด
         */}
        <nav aria-label="เมนูหลัก" className={cn('flex min-w-0 items-center', (isStaff || previewAdmin) && 'flex-1')}>
          <div className="flex min-w-0 items-center md:w-[var(--aside-w)] md:shrink-0 md:justify-between md:gap-2">
            {/* โลโก้สองเฉด โดยเน้นสองตัวท้ายของชื่อร้าน */}
            <Link href="/" className="flex min-w-0 items-center text-3xl font-bold tracking-tight text-brand">
              <span className="truncate">
                {storeName.length > 3 ? (
                  <>
                    {storeName.slice(0, -2)}
                    <span className="text-logo-accent">{storeName.slice(-2)}</span>
                  </>
                ) : (
                  storeName
                )}
              </span>
            </Link>
            <NavLink item={NAV[0]} pathname={pathname} className="hidden shrink-0 md:block" />
          </div>
          <div className="ml-1 hidden items-center gap-1 md:flex">
            {NAV.slice(1).map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </div>
          {/* การจัดการ · บัญชี ชิดขวาก่อนตะกร้า */}
          {(isStaff || previewAdmin) && (
            <div className="ml-auto hidden items-center gap-1 md:flex">
              <NavLink item={STAFF_NAV} pathname={pathname} />
              {showAccounting && <NavLink item={ACCOUNTING_NAV} pathname={pathname} />}
            </div>
          )}
        </nav>

        {/* ไม่มีช่องค้นหาใน header (พี่ต่อไม่ชอบ) — ค้นหาได้ในหน้ารายการสินค้า · ไม่มี hover effect */}
        <div className="ml-auto flex items-center">
          {/* มือถือ: แถบล่างยังต้องมีโปรไฟล์ ทางเข้าการจัดการของโหมดพัฒนาจึงอยู่ข้างตะกร้า */}
          {previewAdmin && (
            <Link href="/admin" aria-label="การจัดการ" className="flex size-9 items-center justify-center text-ink md:hidden">
              <LayoutDashboard className="size-5" aria-hidden />
            </Link>
          )}
          {/* ตะกร้าแสดงทุกบัญชีทุกหน้า (พี่ต่อ 2026-12-08: ยังไม่ต้องซ่อน) */}
          <Link
            href="/cart"
            data-cart-target
            aria-label={cartCount > 0 ? `ตะกร้า ${cartCount} ชิ้น` : 'ตะกร้า'}
            title="ตะกร้า"
            className={cn('relative flex size-9 items-center justify-center', pathname.startsWith('/cart') ? 'text-brand' : 'text-ink')}
          >
            <ShoppingCart className="size-5" aria-hidden />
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
            className={cn('size-9 items-center justify-center md:hidden', onAdmin ? 'flex' : 'hidden')}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {/* drawer มือถือ — เปิดได้เฉพาะหลังบ้าน: เมนูหลังบ้าน (แดชบอร์ด … ตั้งค่าร้าน) + ออกจากระบบ เท่านั้น ไม่มีหัวข้อ/เมนูหน้าร้าน (พี่ต่อสั่ง 2026-09-15) */}
      {adminItems && (
        <div id="mobile-menu" hidden={!open} className="border-t border-line bg-surface px-4 py-4 md:hidden">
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

function NavLink({ item, pathname, className }: { item: NavItem; pathname: string; className?: string }) {
  // บัญชีมีเมนูของตัวเอง — "การจัดการ" ต้องไม่ติดสถานะเลือกพร้อมกัน
  const active = pathname.startsWith(item.href) && !(item.href === STAFF_NAV.href && pathname.startsWith(ACCOUNTING_NAV.href));
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      // ตัวอักษรสีปกติ เมนูที่เลือกบอกด้วยเส้นใต้หนาสีหลักต่อท้ายด้วยจุดกลมหนาเท่าเส้น กว้างรวมเท่าข้อความ (พี่ต่อสั่ง 2026-12-08) · ::after = เส้น ::before = จุด ไม่กระทบระยะ
      className={cn(
        'relative px-3 py-2 text-sm font-medium whitespace-nowrap text-ink after:absolute after:right-[18px] after:bottom-[3px] after:left-3 after:h-[3px] after:rounded-full after:transition-colors before:absolute before:right-3 before:bottom-[3px] before:size-[3px] before:rounded-full before:transition-colors',
        active ? 'after:bg-aqua before:bg-aqua' : 'hover:after:bg-aqua/40 hover:before:bg-aqua/40',
        className,
      )}
    >
      {item.label}
    </Link>
  );
}
