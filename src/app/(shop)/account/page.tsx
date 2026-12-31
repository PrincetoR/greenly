import Link from 'next/link';
import { Coins, Heart, LayoutDashboard, LogOut, Package, PenLine, ShoppingCart, Star } from 'lucide-react';
import type { Article, Review } from '@/lib/types';
import { customerKeysOf, purchasedItems } from '@/lib/customer';
import { creditSummary } from '@/lib/db/credits';
import { reviewsForOrders } from '@/lib/db/reviews';
import { listCustomerArticles, isVisible } from '@/lib/db/articles';
import { findProductsByIds } from '@/lib/db/products';
import { countArticleComments } from '@/lib/db/comments';
import { ProductImage } from '@/components/product-image';
import { Alert } from '@/components/ui/alert';
import { readGuestId } from '@/lib/guest';
import { getSession } from '@/lib/auth/session';
import { ROLE_LABEL, isStaffRole } from '@/lib/auth/roles';
import { logout } from '@/lib/actions/auth';
import { AccountPanel } from '@/components/shop/account-panel';
import { ArticlePost, ReviewPost, type PostProduct } from '@/components/shop/profile-post';
import { isDemo } from '@/lib/env';
import { listOrdersByGuest, listOrdersReferringAuthors } from '@/lib/db/orders';
import { readMyWishlist } from '@/lib/wishlist/storage';
import { readCart, cartCount } from '@/lib/cart/storage';
import { formatBaht } from '@/lib/money';
import { formatDate } from '@/lib/datetime';
import { Card, CardHeader } from '@/components/ui/card';
import { Button, buttonStyles } from '@/components/ui/button';
import { articleStats, purchaseStats } from '@/lib/customer-stats';
import { cn } from '@/lib/cn';

// จำหน้านี้ไว้ทั้งวัน (เท่ากับจนกว่าจะปิดแอป/รีเฟรช — พี่ต่อ 2026-12-11) กลับมาขึ้นทันที แล้ว BackgroundRefresh ขอข้อมูลล่าสุดเงียบ ๆ ด้านหลัง
// (action ที่ revalidatePath เช่นใส่ตะกร้าจะล้างให้เอง) — ตัวเลขต้องเขียนตรงในไฟล์ Next อ่านค่าแบบ static
export const unstable_dynamicStaleTime = 86400;

export const metadata = { title: 'โปรไฟล์' };

/**
 * หน้าโปรไฟล์แบบ Facebook (พี่ต่อ 2026-12-27): หัวปก + รูปโปรไฟล์ · การ์ดสรุป 4 ใบ · ซ้าย = ฟีดโพสต์ (รีวิวและบทความของตัวเอง ใหม่สุดก่อน
 * มีการ์ด "สินค้าที่รอรีวิว" บนสุดแทนช่องโพสต์) · ขวา = เกี่ยวกับ / สินค้าที่ซื้อบ่อย / ผู้รับล่าสุด / เปลี่ยนเครื่อง / ออกจากระบบ
 * (ลองแบบกราฟรายเดือน + ตัวเลข 8 ช่องแล้วพี่ต่อว่าวุ่นวาย — อย่าใส่กลับ)
 * เดิม: หน้าโปรไฟล์ — guest: สรุปสิ่งที่ระบบจำไว้ให้เครื่องนี้ + ปุ่มเข้าสู่ระบบ (เลื่อนไปฟอร์ม login ในหน้าเดียวกัน)
 * login แล้ว: ชื่อบัญชี + ปุ่มออกจากระบบล่างสุด (ทุก role) · พนักงานมีลิงก์ไปการจัดการเพิ่ม (hamburger หลังบ้านก็ยังมีออกจากระบบ)
 * ตะกร้า/รายการโปรด/ออเดอร์ยังผูกกับ guest id ของเครื่อง (บัญชีลูกค้ายังไม่รวมประวัติข้ามเครื่อง)
 */
export default async function AccountPage({ searchParams }: PageProps<'/account'>) {
  const [guestId, session, sp] = await Promise.all([readGuestId(), getSession(), searchParams]);
  const [orders, wishlist, cart] = await Promise.all([guestId ? listOrdersByGuest(guestId) : [], readMyWishlist(), readCart()]);
  const latest = orders[0];
  // รีวิว/บทความ/เครดิต (พี่ต่อ 2026-12-27) — สินค้าจากออเดอร์ที่ได้รับแล้วบนเครื่องนี้
  const keys = customerKeysOf(orders);
  const bought = purchasedItems(orders);
  const [myReviews, myArticles, credits, referred] = await Promise.all([
    reviewsForOrders([...new Set(bought.map((i) => i.orderId))]),
    listCustomerArticles(keys),
    Promise.all(keys.map(creditSummary)),
    listOrdersReferringAuthors(keys),
  ]);
  const [products, commentCounts] = await Promise.all([
    findProductsByIds([...new Set([...myReviews.map((r) => r.productId), ...myArticles.flatMap((a) => (a.productId ? [a.productId] : []))])]),
    countArticleComments(myArticles.map((a) => a.id)),
  ]);
  const credit = credits.reduce((a, c) => ({ balance: a.balance + c.balance, pending: a.pending + c.pending, earned: a.earned + c.earned }), { balance: 0, pending: 0, earned: 0 });
  const staff = isStaffRole(session?.role);
  const name = session ? session.user.name : latest ? latest.customer.name : 'ลูกค้าทั่วไป';
  const sub = session
    ? `${ROLE_LABEL[session.role]} · ${session.user.username}`
    : `${latest ? latest.customer.phone : 'ยังไม่เคยสั่งซื้อจากเครื่องนี้'} · ระบบจำเครื่องนี้ไว้ให้โดยไม่ต้องสมัครสมาชิก`;

  // สินค้าที่แนบท้ายโพสต์ — ใช้ชื่อ/รูปจากออเดอร์ถ้าสินค้าถูกลบไปแล้ว · ปิดขาย = ไม่มีลิงก์
  const productOf = (id: string): PostProduct => {
    const p = products.find((x) => x.id === id);
    const b = bought.find((x) => x.productId === id);
    return { id, name: p?.name ?? b?.name ?? 'สินค้า', image: p?.images[0] ?? b?.image ?? null, href: p?.active ? `/product/${p.slug}` : null };
  };
  const perArticle = articleStats(myArticles, referred, keys);
  type Post = { at: string; review?: Review; article?: Article };
  const posts: Post[] = [
    ...myReviews.map((r) => ({ at: r.createdAt, review: r })),
    ...myArticles.map((a) => ({ at: isVisible(a) ? a.publishedAt : a.updatedAt, article: a })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // การ์ดบนสุดของฟีด: สินค้าที่ได้รับแล้วแต่ยังไม่รีวิว (ออเดอร์นั้น) หรือยังไม่มีบทความ — สินค้าซ้ำเหลือออเดอร์ล่าสุด
  const todo = bought
    .filter((it, i, all) => all.findIndex((x) => x.productId === it.productId) === i)
    .map((it) => ({ it, reviewed: myReviews.some((r) => r.orderId === it.orderId && r.productId === it.productId), article: myArticles.find((a) => a.productId === it.productId) }))
    .filter((x) => !x.reviewed || !x.article);

  const stats = purchaseStats(orders);
  const published = myArticles.filter((a) => isVisible(a)).length;
  const avgRating = myReviews.length ? myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length : 0;
  const views = perArticle.reduce((s, a) => s + a.views, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-8">
      {/* ?login=1 (จากแถบสถานะ "เข้าสู่ระบบ") = เปิดบาน login ทันที */}
      <AccountPanel name={name} sub={sub} guest={!session} demo={isDemo()} initialOpen={sp.login === '1'}>
      {sp.article === 'sent' && <Alert tone="ok" className="mt-3">ส่งบทความแล้ว — ร้านจะตรวจและเผยแพร่ให้เร็ว ๆ นี้</Alert>}
      <div className={keys.length ? 'mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4' : 'mt-3 grid gap-3 sm:grid-cols-3'}>
        <Stat href="/orders" Icon={Package} label="ประวัติการสั่งซื้อ" value={`${orders.length} รายการ`} />
        <Stat href="/wishlist" Icon={Heart} label="รายการโปรด" value={`${wishlist.length} รายการ`} />
        <Stat href="/cart" Icon={ShoppingCart} label="ตะกร้า" value={`${cartCount(cart)} ชิ้น`} />
        {keys.length > 0 && <Stat href="/account/credits" Icon={Coins} label="เครดิต" value={formatBaht(credit.balance)} sub={credit.pending > 0 ? `รอรับ ${formatBaht(credit.pending)}` : undefined} />}
      </div>

      <div className="mt-3 grid gap-x-4 gap-y-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3" aria-label="โพสต์">
          {todo.length > 0 && (
            <Card>
              <CardHeader title="เล่าประสบการณ์สินค้าที่ได้รับ" description="รีวิวและบทความจะขึ้นเป็นโพสต์บนโปรไฟล์ของคุณ" />
              <ul className="divide-y divide-line px-5 pb-1">
                {todo.map(({ it, reviewed, article }) => (
                  <li key={`${it.orderId}-${it.productId}`} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <ProductImage src={it.image} alt="" size="thumb" className="size-12 rounded-md" />
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block truncate leading-6" title={it.name}>{it.name}</span>
                      <span className="block text-xs text-muted">ได้รับเมื่อ {formatDate(it.doneAt)}</span>
                    </span>
                    <span className="flex gap-2">
                      {!reviewed && (
                        <Link href={`/account/review/${it.orderNo}/${it.productId}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                          <Star className="size-3.5" aria-hidden />
                          รีวิว
                        </Link>
                      )}
                      {!article && (
                        <Link href={`/account/articles/new?order=${it.orderId}&product=${it.productId}`} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                          <PenLine className="size-3.5" aria-hidden />
                          เขียนบทความ
                        </Link>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {posts.map((post) =>
            post.review ? (
              <ReviewPost
                key={post.review.id}
                review={post.review}
                product={productOf(post.review.productId)}
                author={name}
                editHref={`/account/review/${orders.find((o) => o.id === post.review!.orderId)?.orderNo ?? ''}/${post.review.productId}`}
              />
            ) : (
              <ArticlePost
                key={post.article!.id}
                article={post.article!}
                stat={perArticle.find((s) => s.articleId === post.article!.id)!}
                product={post.article!.productId ? productOf(post.article!.productId) : null}
                author={name}
                live={isVisible(post.article!)}
                comments={commentCounts.get(post.article!.id) ?? 0}
              />
            ),
          )}

          {!posts.length && !todo.length && (
            <Card>
              <CardHeader
                title="ยังไม่มีโพสต์"
                description={orders.length ? 'ได้รับสินค้าแล้ว รีวิวหรือเขียนบทความเล่าประสบการณ์ได้ที่นี่' : 'สั่งซื้อและได้รับสินค้าแล้ว รีวิวหรือเขียนบทความเล่าประสบการณ์ได้ที่นี่'}
              />
              <div className="p-5">
                <Link href="/products" className={buttonStyles({ variant: 'secondary' })}>
                  เลือกซื้อสินค้า
                </Link>
              </div>
            </Card>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <Card>
            <CardHeader title="เกี่ยวกับ" />
            <dl className="divide-y divide-line px-5 text-sm">
              <Row label="ลูกค้าตั้งแต่" value={stats.firstAt ? formatDate(stats.firstAt) : '—'} />
              <Row label="ยอดซื้อรวม" value={stats.orders ? `${formatBaht(stats.spent)} · ${stats.orders} ครั้ง` : '—'} />
              <Row label="ประหยัดไปแล้ว" value={formatBaht(stats.saved)} accent={stats.saved > 0} />
              <Row label="รีวิว" value={myReviews.length ? `${myReviews.length} รีวิว · เฉลี่ย ${avgRating.toLocaleString('th-TH', { maximumFractionDigits: 1 })} ดาว` : 'ยังไม่มี'} />
              <Row label="บทความ" value={myArticles.length ? `${published} เผยแพร่ · ยอดดู ${views.toLocaleString('th-TH')}` : 'ยังไม่มี'} />
              {keys.length > 0 && <Row label="เครดิตที่ได้รับ" value={formatBaht(credit.earned)} />}
            </dl>
          </Card>

          {stats.topProducts.length > 0 && (
            <Card>
              <CardHeader title="สินค้าที่ซื้อบ่อย" />
              <ol className="divide-y divide-line px-5 pb-1 text-sm">
                {stats.topProducts.map((p) => (
                  <li key={p.productId} className="flex items-center gap-3 py-3">
                    <ProductImage src={p.image} alt="" size="thumb" className="size-10 rounded-md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate leading-6" title={p.name}>{p.name}</span>
                      <span className="block text-xs text-muted">ซื้อ {p.qty} ชิ้น</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {latest && (
            <Card>
              <CardHeader title="ข้อมูลผู้รับล่าสุด" description={`จากคำสั่งซื้อ ${latest.orderNo} · ${formatDate(latest.createdAt)}`} />
              <dl className="grid gap-3 p-5 text-sm">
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
                    <dd className="font-medium break-all">{latest.customer.email}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">ที่อยู่จัดส่ง</dt>
                  <dd className="font-medium whitespace-pre-line">{latest.customer.address}</dd>
                </div>
              </dl>
            </Card>
          )}

          <Card>
            <CardHeader title="เปลี่ยนเครื่อง?" description="ประวัติผูกกับเบราว์เซอร์นี้ — เครื่องอื่นดึงออเดอร์ได้ด้วยเลขที่คำสั่งซื้อและเบอร์โทร" />
            <div className="p-5">
              <Link href="/orders" className={buttonStyles({ variant: 'secondary' })}>
                ค้นหาคำสั่งซื้อจากเครื่องอื่น
              </Link>
            </div>
          </Card>

          {staff && (
            <Link href="/admin" className={buttonStyles({ variant: 'secondary', className: 'w-full' })}>
              <LayoutDashboard className="size-4" aria-hidden />
              ไปหน้าการจัดการ
            </Link>
          )}
          {/* login แล้ว (ทุก role): ออกจากระบบล่างสุดของโปรไฟล์ (พี่ต่อสั่ง 2026-09-15 — เดิมเฉพาะลูกค้า) */}
          {session && (
            <form action={logout}>
              <Button type="submit" variant="secondary" className="w-full text-danger-ink">
                <LogOut className="size-4" aria-hidden />
                ออกจากระบบ
              </Button>
            </form>
          )}
        </div>
      </div>
      </AccountPanel>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className={cn('min-w-0 text-right font-medium', accent && 'text-accent')}>{value}</dd>
    </div>
  );
}

/** การ์ดสรุปบนสุด — สูงกว่าเดิม (พี่ต่อ 2026-12-27 "4 card บนเพิ่มความสูงหน่อย")
 *  การ์ดแคบกว่า 13rem (มือถือ 2 คอลัมน์) ไอคอนขึ้นไปอยู่บนข้อความ — วางข้างกันแล้วข้อความเหลือ ~70px ตัดเป็น "ประวัติการ/สั่งซื้อ" "1/รายการ" (พี่ต่อ 2026-12-30 Galaxy A55) */
function Stat({ href, Icon, label, value, sub }: { href: string; Icon: typeof Package; label: string; value: string; sub?: string }) {
  return (
    <Link href={href} className="cap group card-hover @container block rounded-card bg-surface border border-line">
      <span className="flex flex-col items-start gap-3 px-4 py-5 @[13rem]:flex-row @[13rem]:items-center @[13rem]:gap-4 @[13rem]:px-5 @[13rem]:py-6">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-muted" aria-hidden>
          <Icon className="size-6" />
        </span>
        <span className="w-full min-w-0">
          <span className="block truncate text-sm leading-6 text-muted">{label}</span>
          <span className="block truncate text-xl leading-8 font-semibold">{value}</span>
          {sub && <span className="block text-xs text-muted">{sub}</span>}
        </span>
      </span>
    </Link>
  );
}
