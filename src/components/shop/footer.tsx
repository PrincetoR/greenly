import Link from 'next/link';
import { StoreLogo } from '@/components/shop/store-logo';
import type { Settings } from '@/lib/types';

export function ShopFooter({ settings }: { settings: Settings }) {
  const { storeName, tagline, contact, branding } = settings;
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      {/* มือถือ: เมนูกับติดต่อเราอยู่แถวเดียวกัน (พี่ต่อสั่ง 2026-12-08) ชื่อร้านเต็มแถวบน */}
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 sm:grid-cols-3 sm:gap-x-8">
        <div className="col-span-2 sm:col-span-1">
          {/* โลโก้เดียวกับ header ไม่มีไอคอน (เดิมมีใบไม้ ซึ่งพี่ต่อเอาออกจากโลโก้แล้ว) */}
          <p className="flex text-2xl font-bold text-brand">
            <StoreLogo name={storeName} logo={branding.logo} className="h-7" />
          </p>
          <p className="mt-1 text-sm text-muted">{tagline}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">เมนู</p>
          <ul className="mt-2 space-y-1 text-muted">
            <li><Link href="/products" className="hover:text-aqua-deep">สินค้าทั้งหมด</Link></li>
            <li><Link href="/promotions" className="hover:text-aqua-deep">โปรโมชัน</Link></li>
            <li><Link href="/articles" className="hover:text-aqua-deep">บทความ</Link></li>
            <li><Link href="/cart" className="hover:text-aqua-deep">ตะกร้าสินค้า</Link></li>
            <li><Link href="/account" className="hover:text-aqua-deep">โปรไฟล์</Link></li>
            <li><Link href="/wishlist" className="hover:text-aqua-deep">รายการโปรด</Link></li>
            <li><Link href="/orders" className="hover:text-aqua-deep">ประวัติการสั่งซื้อ</Link></li>
          </ul>
        </div>
        {/* อีเมลยาวต้องตัดบรรทัดได้ ไม่งั้นดันคอลัมน์ล้นจอแคบ */}
        <div className="min-w-0 text-sm wrap-anywhere">
          <p className="font-semibold">ติดต่อเรา</p>
          <ul className="mt-2 space-y-1 text-muted">
            {contact.phone && <li>โทร {contact.phone}</li>}
            {contact.email && <li>{contact.email}</li>}
            {contact.line && <li>LINE {contact.line}</li>}
          </ul>
        </div>
      </div>
    </footer>
  );
}
