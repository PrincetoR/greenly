import 'server-only';
import { cartCount, readCart } from '@/lib/cart/storage';
import { getSettings } from '@/lib/db/settings';
import { readMyWishlist } from '@/lib/wishlist/storage';
import { getSession } from '@/lib/auth/session';
import { isStaffRole, roleCan } from '@/lib/auth/roles';
import { isDemo } from '@/lib/env';

/**
 * ข้อมูลที่ header หน้าร้านต้องใช้ — โหลดที่เดียว ใช้ทั้งเปลือกหน้าร้านและหลังบ้าน
 * (หลังบ้านใช้ header เดียวกับหน้าร้าน ให้เมนู "การจัดการ" ต่อเนื่องกับหน้าสินค้าทั้งหมด)
 */
export async function loadShopHeaderProps() {
  const [settings, cart, wishlist, session] = await Promise.all([
    getSettings(),
    readCart(),
    readMyWishlist(),
    getSession(),
  ]);
  return {
    settings,
    session,
    headerProps: {
      storeName: settings.storeName,
      storeLogo: settings.branding.logo,
      tagline: settings.tagline,
      cartCount: cartCount(cart),
      wishlistCount: wishlist.length,
      // ลูกค้าที่ login จากโปรไฟล์ไม่ใช่พนักงาน — ไม่เห็นเมนูการจัดการ
      isStaff: isStaffRole(session?.role),
      // ช่วงพัฒนา (พี่ต่อสั่ง): ยังไม่ login ก็เห็นเมนูครบ — ผูกกับ DEMO_MODE ร้านจริงจึงหายเอง · แสดงเมนูเท่านั้น เข้าหน้าหลังบ้านยังต้อง login
      previewAdmin: !session && isDemo(),
      // เมนูบัญชีรวม เงินเข้า-ออก · คำสั่งซื้อ · จัดส่ง · การชำระเงิน · ผู้ใช้ (พี่ต่อ 2026-12-11) → เห็นเมื่อเข้าได้สักหน้า · โหมดพัฒนา guest เห็นเมนูครบเหมือนการจัดการ
      showAccounting: session ? (['payment.manage', 'order.manage', 'user.manage'] as const).some((p) => roleCan(session.role, p)) : isDemo(),
      // กดบัญชี = แดชบอร์ดยอดขาย (พี่ต่อ 2026-12-14) · ไม่มีสิทธิ์ออเดอร์แต่มีสิทธิ์การเงิน → ภาพรวมเงิน · เหลือแค่ผู้ใช้ → หน้าผู้ใช้
      accountingHref: !session || roleCan(session.role, 'order.manage') ? '/admin/sales' : roleCan(session.role, 'payment.manage') ? '/admin/accounting' : '/admin/users',
      // ชื่อที่แสดง (เช่น ผู้ดูแลระบบ) ไม่ใช่ username · ไม่ได้ login = null → แถบสถานะโชว์ "เข้าสู่ระบบ" (พี่ต่อสั่ง 2026-09-15)
      userName: session?.user.name ?? null,
    },
  };
}
