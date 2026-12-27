import { notFound, redirect } from 'next/navigation';
import { findOrder } from '@/lib/db/orders';
import { findProduct } from '@/lib/db/products';
import { listCustomerArticles } from '@/lib/db/articles';
import { readGuestId } from '@/lib/guest';
import { normalizeCustomerKey } from '@/lib/pricing/usage';
import { writerProps } from '@/lib/customer-article-page';
import { ArticleWriter } from '@/components/shop/article-writer';
import { BackButton } from '@/components/shop/back-button';

export const metadata = { title: 'เขียนบทความ' };

/** เขียนบทความเกี่ยวกับสินค้าที่ได้รับแล้ว (?order=&product=) — สินค้าละ 1 บทความต่อเบอร์ มีแล้วพาไปแก้ */
export default async function NewCustomerArticlePage({ searchParams }: PageProps<'/account/articles/new'>) {
  const sp = await searchParams;
  const orderId = typeof sp.order === 'string' ? sp.order : '';
  const productId = typeof sp.product === 'string' ? sp.product : '';
  const [order, guestId, product] = await Promise.all([orderId ? findOrder(orderId) : undefined, readGuestId(), productId ? findProduct(productId) : undefined]);
  const owned = order && guestId && order.guestIds.includes(guestId) && order.status === 'done' && order.lines.some((l) => l.productId === productId && !l.isGift);
  if (!owned || !product) notFound();
  const key = normalizeCustomerKey(order.customer.phone);
  const dup = key ? (await listCustomerArticles([key])).find((a) => a.productId === productId) : undefined;
  if (dup) redirect(`/account/articles/${dup.id}`);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
      <BackButton fallback="/account" />
      <h1 className="mt-3 text-2xl leading-10 font-bold">เขียนบทความ</h1>
      <div className="cap mt-4 rounded-card border border-line bg-surface">
        <div className="p-5 sm:p-8">
          <ArticleWriter orderId={order.id} {...await writerProps(product)} />
        </div>
      </div>
    </div>
  );
}
