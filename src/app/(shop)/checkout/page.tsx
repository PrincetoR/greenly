import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loadCart } from '@/lib/cart/service';
import { getSettings } from '@/lib/db/settings';
import { formatBaht } from '@/lib/money';
import { ProductImage } from '@/components/product-image';
import { OrderSummary } from '@/components/shop/order-summary';
import { CheckoutForm } from '@/components/shop/checkout-form';
import { availableChannels } from '@/lib/payments/beam';
import { onlinePaymentAvailable } from '@/lib/payments/service';
import { customerKeysOf, myOrders } from '@/lib/customer';
import { creditSummary } from '@/lib/db/credits';
import { normalizeCustomerKey } from '@/lib/pricing/usage';

/** เครดิตบนเครื่องนี้: เบอร์ที่มียอดคงเหลือมากสุด (เครื่องเดียวอาจเคยสั่งหลายเบอร์) */
async function deviceCredit(): Promise<{ balance: number; phone: string } | null> {
  const orders = await myOrders();
  let best: { balance: number; phone: string } | null = null;
  for (const key of customerKeysOf(orders)) {
    const { balance } = await creditSummary(key);
    if (balance > 0 && (!best || balance > best.balance)) {
      best = { balance, phone: orders.find((o) => normalizeCustomerKey(o.customer.phone) === key)!.customer.phone };
    }
  }
  return best;
}

export const metadata = { title: 'ชำระเงิน' };

export default async function CheckoutPage() {
  const [cart, settings, credit] = await Promise.all([loadCart(), getSettings(), deviceCredit()]);
  if (cart.lines.length === 0) redirect('/cart');
  const { quote } = cart;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-8">
      <h1 className="text-2xl leading-10 font-bold">ชำระเงิน</h1>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
        <CheckoutForm
          total={quote.total}
          gifts={quote.lines.filter((l) => l.isGift).reduce((s, l) => s + l.qty, 0)}
          beam={onlinePaymentAvailable(settings) ? availableChannels(settings.payments, quote.total).map((c) => c.name) : null}
          cod={settings.payments.cod.enabled}
          credit={credit}
        />

        <aside className="cap rounded-card bg-surface border border-line lg:sticky lg:top-[calc(81px+var(--bar-h))]"><div className="p-5">
          <h2 className="font-semibold">รายการสินค้า</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {quote.lines.map((l) => (
              <li key={`${l.productId}-${l.isGift}`} className="flex items-center gap-3">
                <ProductImage src={l.image} alt="" size="thumb" className="size-12 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1">{l.name}</span>
                  <span className="text-xs text-muted">
                    {l.qty} ชิ้น{l.isGift && ' · ของแถม'}
                  </span>
                </span>
                <span className={l.discount > 0 ? 'text-accent' : ''}>{formatBaht(l.total)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line pt-4">
            <OrderSummary quote={quote} freeShippingMin={settings.freeShippingMin} />
          </div>
          <Link href="/cart" className="mt-3 block text-center text-sm text-muted hover:text-ink">
            แก้ไขตะกร้า
          </Link>
        </div></aside>
      </div>
    </div>
  );
}
