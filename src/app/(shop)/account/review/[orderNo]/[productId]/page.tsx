import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findOrderByNo } from '@/lib/db/orders';
import { findReview } from '@/lib/db/reviews';
import { readGuestId } from '@/lib/guest';
import { ProductImage } from '@/components/product-image';
import { ReviewForm } from '@/components/shop/review-form';
import { BackButton } from '@/components/shop/back-button';

export const metadata = { title: 'รีวิวสินค้า' };

/**
 * รีวิวสินค้า (พี่ต่อ 2026-12-27) — เฉพาะออเดอร์ที่ได้รับแล้ว (done) บนเครื่องนี้ · 1 รีวิวต่อสินค้าต่อออเดอร์ ส่งซ้ำ = แก้
 * ให้ดาว · เขียน · แนบรูปได้ 5 รูป (ย่อขนาดแบบรูปหลังบ้าน) · ขึ้นหน้าร้านทันที ร้านซ่อนได้
 */
export default async function ReviewPage({ params }: PageProps<'/account/review/[orderNo]/[productId]'>) {
  const { orderNo, productId } = await params;
  const [order, guestId] = await Promise.all([findOrderByNo(orderNo), readGuestId()]);
  const line = order?.lines.find((l) => l.productId === productId && !l.isGift);
  if (!order || !line || !guestId || !order.guestIds.includes(guestId)) notFound();
  const review = order.status === 'done' ? await findReview(order.id, productId) : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 pb-8">
      <BackButton fallback="/account" />
      <h1 className="mt-3 text-2xl leading-10 font-bold">{review ? 'แก้รีวิว' : 'รีวิวสินค้า'}</h1>
      <div className="cap mt-4 rounded-card border border-line bg-surface">
        <div className="flex items-center gap-3 border-b border-line p-5">
          <ProductImage src={line.image} alt="" size="thumb" className="size-14 rounded-md" />
          <span className="min-w-0">
            <span className="block leading-6 font-medium">{line.name}</span>
            <span className="text-xs text-muted">คำสั่งซื้อ {order.orderNo}</span>
          </span>
        </div>
        <div className="p-5">
          {order.status === 'done' ? (
            <ReviewForm orderId={order.id} productId={productId} review={review ? { rating: review.rating, body: review.body, images: review.images } : null} />
          ) : (
            <p className="text-sm text-muted">
              รีวิวได้หลังได้รับสินค้าแล้ว —{' '}
              <Link href={`/order/${order.orderNo}`} className="text-aqua-deep hover:underline">
                ดูสถานะคำสั่งซื้อ
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
