import type { Role } from '@/lib/types';

/**
 * แกนของระบบสิทธิ์ — pure module (ห้าม import next/headers หรือ fs)
 * เพราะ proxy.ts, server component และ client component ใช้ร่วมกัน
 */
export const ROLES = ['admin', 'staff', 'customer'] as const satisfies readonly Role[];

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'ผู้ดูแลระบบ',
  staff: 'พนักงาน',
  customer: 'ลูกค้า',
};

/** พนักงานร้าน (เข้าหลังบ้านได้) — ลูกค้าที่ login ไม่นับ */
export function isStaffRole(role: Role | null | undefined): boolean {
  return role === 'admin' || role === 'staff';
}

export const PERMISSIONS = [
  'catalog.manage', // สินค้า + หมวดหมู่
  'order.manage', // ดู/เปลี่ยนสถานะคำสั่งซื้อ
  'promotion.manage',
  'article.manage', // บทความหน้าร้าน
  'payment.manage', // ดู ledger Beam · คืนเงิน · ตั้งค่าช่องทาง
  'user.manage',
  'settings.manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** role เป็นแค่ชุดของ permission — เพิ่มตำแหน่งใหม่ = เพิ่ม entry ตรงนี้ */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  staff: ['catalog.manage', 'order.manage', 'article.manage'],
  customer: [],
};

export function roleCan(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

/**
 * เมนูหลังบ้าน = แหล่งความจริงเดียวของ "หน้าไหนต้องใช้สิทธิ์อะไร"
 * sidebar, proxy และ layout อ่านจากตรงนี้ทั้งหมด — เมนูที่เห็นกับหน้าที่เข้าได้จึงตรงกันเสมอ
 */
export type AdminIconName = 'dashboard' | 'products' | 'categories' | 'stamps' | 'promotions' | 'articles' | 'reviews' | 'assistant' | 'homepage' | 'orders' | 'shipping' | 'payments' | 'accounting' | 'users' | 'theme' | 'settings';

export interface AdminMenuItem {
  href: string;
  label: string;
  /** ชื่อไอคอน — map เป็น component ใน components/admin/icons.tsx (ไฟล์นี้ต้อง pure ไม่ import React) */
  icon: AdminIconName;
  /** null = ทุกคนที่ล็อกอินหลังบ้านได้ */
  permission: Permission | null;
  /** เมนูนี้อยู่บน header (ต่อจาก "การจัดการ") จึงไม่ซ้ำในแผงข้าง · drawer มือถือยังมี */
  topNav?: boolean;
  /** 'accounting' = อยู่ในแผงข้างของเมนู "บัญชี" (header) ไม่ใช่แผงการจัดการ */
  section?: 'accounting';
}

export const ADMIN_MENU: AdminMenuItem[] = [
  { href: '/admin/products', label: 'สินค้าทั้งหมด', icon: 'products', permission: 'catalog.manage' },
  { href: '/admin/categories', label: 'หมวดหมู่', icon: 'categories', permission: 'catalog.manage' },
  // สติกเกอร์ = โลโก้ PNG เล็ก ๆ ซ้อนมุมรูปสินค้า (เช่น โลโก้แบรนด์) เลือกใช้ในหน้าสินค้า หรือตั้งให้ใช้กับทุกสินค้า
  { href: '/admin/stamps', label: 'สติกเกอร์', icon: 'stamps', permission: 'catalog.manage' },
  { href: '/admin/promotions', label: 'โปรโมชัน', icon: 'promotions', permission: 'promotion.manage' },
  // หน้าแรก = สไลด์แบนเนอร์ + ป๊อปอัปตอนเข้าเว็บ (เนื้อหาการตลาด) — ให้ admin เหมือนตั้งค่าร้าน · อยู่ต่อจากโปรโมชัน (พี่ต่อ 2026-12-11 สลับกับบทความ)
  { href: '/admin/homepage', label: 'โฆษณา', icon: 'homepage', permission: 'settings.manage' },
  { href: '/admin/articles', label: 'บทความ', icon: 'articles', permission: 'article.manage' },
  // รีวิวจากผู้ซื้อขึ้นทันที — หน้านี้ไว้ซ่อน/ลบรีวิวที่ไม่เหมาะสม (staff ดูแลเนื้อหาหน้าร้านเหมือนบทความ)
  { href: '/admin/reviews', label: 'รีวิว', icon: 'reviews', permission: 'article.manage' },
  { href: '/admin/assistant', label: 'ออกแบบ', icon: 'assistant', permission: null },
  // ธีมสี = ตัวแปรสีทั้งเว็บ (lib/theme.ts) ทับ globals.css ที่ root layout
  { href: '/admin/theme', label: 'สีเว็บไซต์', icon: 'theme', permission: 'settings.manage' },
  { href: '/admin/settings', label: 'ตั้งค่าร้าน', icon: 'settings', permission: 'settings.manage' },
  // เมนู "บัญชี" บน header (พี่ต่อ 2026-12-11 ย้ายคำสั่งซื้อ · จัดส่ง · การชำระเงิน · ผู้ใช้ มาอยู่ที่นี่) — แผงข้างของบัญชีแสดงกลุ่มนี้
  { href: '/admin/accounting', label: 'บัญชี', icon: 'accounting', permission: 'payment.manage', topNav: true },
  // แดชบอร์ดยอดขายอยู่ใต้บัญชี (พี่ต่อ 2026-12-14) — การจัดการไม่มีแดชบอร์ดแล้ว
  { href: '/admin/sales', label: 'แดชบอร์ด', icon: 'dashboard', permission: 'order.manage', section: 'accounting' },
  { href: '/admin/orders', label: 'คำสั่งซื้อ', icon: 'orders', permission: 'order.manage', section: 'accounting' },
  // จัดส่ง = มุมมองคลัง (คิวแพ็ค · ใบปะหน้า · เลขพัสดุ · ตีกลับ) แยกจากคำสั่งซื้อที่เป็นมุมมองบริการลูกค้า/การเงิน — ข้อมูลชุดเดียวกัน
  { href: '/admin/shipping', label: 'จัดส่ง', icon: 'shipping', permission: 'order.manage', section: 'accounting' },
  { href: '/admin/payments', label: 'การชำระเงิน', icon: 'payments', permission: 'payment.manage', section: 'accounting' },
  { href: '/admin/users', label: 'ผู้ใช้', icon: 'users', permission: 'user.manage', section: 'accounting' },
];

/** หน้าที่อยู่ใต้เมนู "บัญชี" — header ไฮไลต์บัญชีแทนการจัดการ และแผงข้างเปลี่ยนเป็นเมนูบัญชี */
export const ACCOUNTING_PATHS = ['/admin/accounting', ...ADMIN_MENU.filter((m) => m.section === 'accounting').map((m) => m.href)];

export function isAccountingPath(pathname: string): boolean {
  return ACCOUNTING_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** แดชบอร์ดคือ /admin ตรง ๆ ไม่งั้นทุกหน้าใต้ /admin จะ active พร้อมกัน */
export function isAdminMenuActive(href: string, pathname: string): boolean {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

/**
 * /admin ไม่มีหน้าของตัวเอง (พี่ต่อ 2026-12-14 เอาแดชบอร์ดการจัดการออก) — ทางเข้าจาก login และเมนู "การจัดการ"
 * พาไปเมนูแรกของการจัดการที่ role นี้เข้าได้ · proxy เด้งให้เป็น 307 จริง (redirect ใน page ระหว่าง stream ตอบ 200 แล้วเด้งฝั่ง client)
 */
export function adminHome(role: Role): string {
  const menu = visibleMenu(role);
  return (menu.find((m) => !m.topNav && !m.section) ?? menu[0])?.href ?? '/';
}

export function visibleMenu(role: Role): AdminMenuItem[] {
  if (!isStaffRole(role)) return [];
  return ADMIN_MENU.filter((m) => m.permission === null || roleCan(role, m.permission));
}

/** หา item ที่คุม path นี้ — เลือก href ยาวสุดที่ตรง เพื่อให้ /admin/products/x ตกใต้ /admin/products */
export function menuItemForPath(pathname: string): AdminMenuItem | undefined {
  return ADMIN_MENU.filter((m) => pathname === m.href || pathname.startsWith(`${m.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
}

/** path ใต้ /admin ที่ไม่มีในเมนู = ปิดไว้ก่อน ปลอดภัยกว่าเปิดโดยลืม */
export function canAccessPath(role: Role, pathname: string): boolean {
  // ลูกค้าเข้าหลังบ้านไม่ได้เลย แม้แดชบอร์ดที่ permission = null
  if (!isStaffRole(role)) return false;
  const item = menuItemForPath(pathname);
  if (!item) return false;
  return item.permission === null || roleCan(role, item.permission);
}
