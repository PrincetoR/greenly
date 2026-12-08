'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { ROLE_LABEL, isAdminMenuActive, type AdminMenuItem } from '@/lib/auth/roles';
import { logout } from '@/lib/actions/auth';
import type { Session } from '@/lib/auth/session';

const ACCOUNTING_MENU = [
  { href: '/admin/accounting', label: 'ภาพรวม', icon: 'dashboard' },
  { href: '/admin/accounting/in', label: 'เงินเข้า', icon: 'money-in' },
  { href: '/admin/accounting/out', label: 'เงินออก', icon: 'money-out' },
];

/**
 * เปลือกหลังบ้าน — รับเมนูที่กรองสิทธิ์มาแล้วจาก layout ฝั่ง server
 * ห้ามกรองสิทธิ์ตรงนี้ การตัดสินใจเรื่องสิทธิ์ต้องเกิดฝั่ง server เท่านั้น
 * คอลัมน์ซ้าย --aside-w เป็นแผงเมนูแบบเดียวกับหมวดหมู่สินค้า (class ร่วมใน side-nav.ts)
 * ติดใต้ header ตอนเลื่อนเหมือน card หมวดหมู่ · มือถือไม่มีคอลัมน์ซ้าย เมนูอยู่ใน drawer ของ header แทน
 */
export function AdminShell({ items, session, children }: { items: AdminMenuItem[]; session: Session; children: ReactNode }) {
  const pathname = usePathname();
  const period = useSearchParams().get('period');
  // หน้าบัญชีเป็นหมวดแยกบน header — แผงข้างเปลี่ยนเป็นเมนูของบัญชี และคงช่วงเวลาที่เลือกไว้ตอนสลับ
  const accounting = pathname.startsWith('/admin/accounting');
  const rows = accounting
    ? ACCOUNTING_MENU.map((m) => ({ ...m, to: period ? `${m.href}?period=${encodeURIComponent(period)}` : m.href, active: pathname === m.href }))
    : items.filter((m) => !m.topNav).map((m) => ({ href: m.href, label: m.label, icon: m.icon, to: m.href, active: isAdminMenuActive(m.href, pathname) }));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 md:grid md:grid-cols-[var(--aside-w)_1fr] md:items-start md:gap-4">
      <aside className="sticky top-[calc(81px+var(--bar-h))] mt-4 hidden md:block">
        {/* หน้าตาเดียวกับแผงหมวดหมู่หน้าสินค้า (พี่ต่อสั่ง 2026-12-08): ไอคอนวงกลม ไม่มีหัวข้อ ไม่ถมพื้นแถว */}
        <nav aria-label={accounting ? 'เมนูบัญชี' : 'เมนูหลังบ้าน'} className="rounded-card border border-line bg-surface p-2">
          <ul className="flex flex-col">
            {rows.map((item) => (
              <li key={item.href}>
                <Link href={item.to} aria-current={item.active ? 'page' : undefined} className={sideNavRow(item.active)}>
                  <SideNavIcon active={item.active} icon={item.icon} />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* ผู้ใช้ที่ login อยู่ + ออกจากระบบ — แยกเป็น card ของตัวเองให้แผงเมนูเหมือนหมวดหมู่สินค้าเป๊ะ */}
        <div className="mt-3 rounded-card bg-surface p-3 border border-line">
          <p className="truncate text-sm font-medium">{session.user.name}</p>
          <p className="text-xs text-muted">{ROLE_LABEL[session.role]}</p>
          <form action={logout} className="mt-2">
            <button type="submit" className="w-full rounded-lg px-2 py-1.5 text-xs text-muted border border-line hover:bg-danger-soft hover:text-danger-ink">
              ออกจากระบบ
            </button>
          </form>
        </div>
      </aside>

      {/* เนื้อหาเริ่มที่ 16px ใต้ header เท่าขอบบน card ซ้าย */}
      <div className="min-w-0 pt-4">{children}</div>
    </div>
  );
}
