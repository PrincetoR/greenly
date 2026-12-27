import Link from 'next/link';
import { Coins, Heart, LayoutDashboard, LogOut, Package, PenLine, ShoppingCart, Star } from 'lucide-react';
import { customerKeysOf, purchasedItems } from '@/lib/customer';
import { creditSummary } from '@/lib/db/credits';
import { reviewsForOrders } from '@/lib/db/reviews';
import { listCustomerArticles, isVisible } from '@/lib/db/articles';
import { getSettings } from '@/lib/db/settings';
import { ProductImage } from '@/components/product-image';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { readGuestId } from '@/lib/guest';
import { getSession } from '@/lib/auth/session';
import { ROLE_LABEL, isStaffRole } from '@/lib/auth/roles';
import { logout } from '@/lib/actions/auth';
import { AccountPanel } from '@/components/shop/account-panel';
import { isDemo } from '@/lib/env';
import { listOrdersByGuest } from '@/lib/db/orders';
import { readMyWishlist } from '@/lib/wishlist/storage';
import { readCart, cartCount } from '@/lib/cart/storage';
import { formatBaht } from '@/lib/money';
import { formatDate } from '@/lib/datetime';
import { Card, CardHeader } from '@/components/ui/card';
import { Button, buttonStyles } from '@/components/ui/button';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export const metadata = { title: 'โปรไฟล์' };

/**
 * หน้าโปรไฟล์ — guest: สรุปสิ่งที่ระบบจำไว้ให้เครื่องนี้ + ปุ่มเข้าสู่ระบบ (เลื่อนไปฟอร์ม login ในหน้าเดียวกัน)
 * login แล้ว: ชื่อบัญชี + ปุ่มออกจากระบบล่างสุด (ทุก role) · พนักงานมีลิงก์ไปการจัดการเพิ่ม (hamburger หลังบ้านก็ยังมีออกจากระบบ)
 * ตะกร้า/รายการโปรด/ออเดอร์ยังผูกกับ guest id ของเครื่อง (บัญชีลูกค้ายังไม่รวมประวัติข้ามเครื่อง)
 */
export default async function AccountPage({ searchParams }: PageProps<'/account'>) {
  const [guestId, session, sp] = await Promise.all([readGuestId(), getSession(), searchParams]);
  const [orders, wishlist, cart] = await Promise.all([guestId ? listOrdersByGuest(guestId) : [], readMyWishlist(), readCart()]);
  const latest = orders[0];
  // รีวิว/บทความ/เครดิต (พี่ต่อ 2026-12-27) — สินค้าจากออเดอร์ที่ได้รับแล้วบนเครื่องนี้ · สินค้าซ้ำหลายออเดอร์เหลือแถวล่าสุด
  const keys = customerKeysOf(orders);
  const items = purchasedItems(orders).filter((it, i, all) => all.findIndex((x) => x.productId === it.productId) === i);
  const [myReviews, myArticles, credits, settings] = await Promise.all([
    reviewsForOrders([...new Set(items.map((i) => i.orderId))]),
    listCustomerArticles(keys),
    Promise.all(keys.map(creditSummary)),
    getSettings(),
  ]);
  const credit = credits.reduce((a, c) => ({ balance: a.balance + c.balance, pending: a.pending + c.pending }), { balance: 0, pending: 0 });
  const staff = isStaffRole(session?.role);
  const name = session ? session.user.name : latest ? latest.customer.name : 'ลูกค้าทั่วไป';
  const sub = session
    ? `${ROLE_LABEL[session.role]} · ${session.user.username}`
    : `${latest ? latest.customer.phone : 'ยังไม่เคยสั่งซื้อจากเครื่องนี้'} · ระบบจำเครื่องนี้ไว้ให้โดยไม่ต้องสมัครสมาชิก`;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
      {/* ?login=1 (จากแถบสถานะ "เข้าสู่ระบบ") = เปิดบาน login ทันที */}
      <AccountPanel name={name} sub={sub} guest={!session} demo={isDemo()} initialOpen={sp.login === '1'}>
      {sp.article === 'sent' && <Alert tone="ok" className="mt-4">ส่งบทความแล้ว — ร้านจะตรวจและเผยแพร่ให้เร็ว ๆ นี้</Alert>}
      <div className={keys.length ? 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4' : 'mt-4 grid gap-3 sm:grid-cols-3'}>
        <Stat href="/orders" Icon={Package} label="ประวัติการสั่งซื้อ" value={`${orders.length} รายการ`} />
        <Stat href="/wishlist" Icon={Heart} label="รายการโปรด" value={`${wishlist.length} รายการ`} />
        <Stat href="/cart" Icon={ShoppingCart} label="ตะกร้า" value={`${cartCount(cart)} ชิ้น`} />
        {keys.length > 0 && <Stat href="/account/credits" Icon={Coins} label="เครดิต" value={formatBaht(credit.balance)} sub={credit.pending > 0 ? `รอรับ ${formatBaht(credit.pending)}` : undefined} />}
      </div>

      {items.length > 0 && (
        <Card className="mt-3">
          <CardHeader
            title="รีวิวและบทความ"
            description={`สินค้าที่ได้รับแล้ว — ให้ดาวและรีวิว หรือเขียนบทความเล่าประสบการณ์${settings.credit.articleRate > 0 ? ` · มีคนซื้อผ่านบทความของคุณ รับเครดิต ${settings.credit.articleRate}% ไว้ลดครั้งถัดไป` : ''}`}
          />
          <ul className="divide-y divide-line px-5 pb-2">
            {items.map((it) => {
              const review = myReviews.find((r) => r.orderId === it.orderId && r.productId === it.productId);
              const article = myArticles.find((a) => a.productId === it.productId);
              return (
                <li key={`${it.orderId}-${it.productId}`} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <ProductImage src={it.image} alt="" size="thumb" className="size-12 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate leading-6" title={it.name}>{it.name}</span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {review ? `รีวิวแล้ว ${review.rating} ดาว` : `ได้รับเมื่อ ${formatDate(it.doneAt)}`}
                      {article && <Badge tone={isVisible(article) ? 'ok' : 'warn'}>{isVisible(article) ? 'บทความเผยแพร่แล้ว' : 'บทความรออนุมัติ'}</Badge>}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <Link href={`/account/review/${it.orderNo}/${it.productId}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                      <Star className="size-3.5" aria-hidden />
                      {review ? 'แก้รีวิว' : 'รีวิว'}
                    </Link>
                    <Link href={article ? `/account/articles/${article.id}` : `/account/articles/new?order=${it.orderId}&product=${it.productId}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                      <PenLine className="size-3.5" aria-hidden />
                      {article ? 'แก้บทความ' : 'เขียนบทความ'}
                    </Link>
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {latest && (
        <Card className="mt-3">
          <CardHeader title="ข้อมูลผู้รับล่าสุด" description={`จากคำสั่งซื้อ ${latest.orderNo} · ${formatDate(latest.createdAt)}`} />
          <dl className="grid gap-3 p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">ชื่อ-นามสกุล</dt>
              <dd className="font-medium">{latest.customer.name}</dd>
            </div>
            <div>
              <dt className="text-muted">เบอร์โทร</dt>
              <dd className="font-medium">{latest.customer.phone}</dd>
            </div>
            {latest.customer.email && (
              <div>
                <dt className="text-muted">อีเมล</dt>
                <dd className="font-medium">{latest.customer.email}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-muted">ที่อยู่จัดส่ง</dt>
              <dd className="font-medium whitespace-pre-line">{latest.customer.address}</dd>
            </div>
          </dl>
        </Card>
      )}

      <Card className="mt-3">
        <CardHeader title="เปลี่ยนเครื่อง?" description="ประวัติผูกกับเบราว์เซอร์นี้ — เครื่องอื่นดึงออเดอร์ได้ด้วยเลขที่คำสั่งซื้อและเบอร์โทร" />
        <div className="p-5">
          <Link href="/orders" className={buttonStyles({ variant: 'secondary' })}>
            ค้นหาคำสั่งซื้อจากเครื่องอื่น
          </Link>
        </div>
      </Card>

      {staff && (
        <Link href="/admin" className={buttonStyles({ variant: 'secondary', className: 'mt-3 w-full' })}>
          <LayoutDashboard className="size-4" aria-hidden />
          ไปหน้าการจัดการ
        </Link>
      )}
      {/* login แล้ว (ทุก role): ออกจากระบบล่างสุดของโปรไฟล์ (พี่ต่อสั่ง 2026-09-15 — เดิมเฉพาะลูกค้า) */}
      {session && (
        <form action={logout} className={'mt-3'}>
          <Button type="submit" variant="secondary" className="w-full text-danger-ink">
            <LogOut className="size-4" aria-hidden />
            ออกจากระบบ
          </Button>
        </form>
      )}
      </AccountPanel>
    </div>
  );
}

function Stat({ href, Icon, label, value, sub }: { href: string; Icon: typeof Package; label: string; value: string; sub?: string }) {
  return (
    <Link href={href} className="cap group card-hover block rounded-card bg-surface border border-line">
      <span className="flex items-center gap-3 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-muted" aria-hidden>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block font-semibold">{value}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
      </span>
    </Link>
  );
}
