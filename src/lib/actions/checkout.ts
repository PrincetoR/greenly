'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { readCartRefs, writeCart, writeCoupon } from '@/lib/cart/storage';
import { customerKeysOf, myOrders } from '@/lib/customer';
import { creditSummary } from '@/lib/db/credits';
import { findArticlesByIds, isVisible } from '@/lib/db/articles';
import { creditToUse, referralsFor, type RefArticle } from '@/lib/credits/calc';
import { loadCart } from '@/lib/cart/service';
import { ensureGuestId } from '@/lib/guest';
import { createOrderWithStock } from '@/lib/db/orders';
import { onlinePaymentAvailable, startBeamPayment } from '@/lib/payments/service';
import { getSettings } from '@/lib/db/settings';
import { findProductsByIds } from '@/lib/db/products';
import { formatBaht } from '@/lib/money';
import { normalizeCustomerKey } from '@/lib/pricing/usage';
import { checkoutSchema } from '@/lib/validation/order';
import { fieldErrors, formValues } from '@/lib/validation/common';
import type { OrderLine } from '@/lib/types';

export interface CheckoutState {
  errors?: Record<string, string>;
  values?: Record<string, string>;
  message?: string;
  /** ยอด/ของแถมใหม่หลังคิดสิทธิ์ต่อลูกค้าจากเบอร์โทร — ให้ลูกค้าเห็นแล้วกดยืนยันอีกครั้ง */
  newTotal?: number;
  newGifts?: number;
  /** เครดิตที่ใช้ได้จริงเปลี่ยนจากที่หน้าเห็น (เช่นใช้ไปในอีกแท็บ) — ให้ลูกค้าเห็นแล้วยืนยันอีกครั้ง */
  newCredit?: number;
  warnings?: string[];
}

/**
 * สั่งซื้อ — คิดราคาใหม่ฝั่ง server ด้วยเบอร์โทร (perCustomer มีผลตรงนี้)
 * ถ้ายอดต่างจากที่ลูกค้าเห็นบนหน้า checkout จะไม่สร้าง order ทันที แต่ส่งยอดใหม่กลับไปให้ยืนยันก่อน
 */
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? '',
    address: formData.get('address'),
    paymentMethod: formData.get('paymentMethod'),
    note: formData.get('note') ?? '',
  });
  const values = formValues(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values, message: 'กรุณาตรวจสอบข้อมูลที่กรอก' };
  const customer = parsed.data;
  // ฟอร์มซ่อนตัวเลือกนี้อยู่แล้ว แต่ POST ตรง ๆ ได้ → ตรวจซ้ำฝั่ง server
  if (customer.paymentMethod === 'beam' && !onlinePaymentAvailable(await getSettings())) {
    return { errors: { paymentMethod: 'ยังไม่เปิดรับชำระออนไลน์ — กรุณาเลือกเก็บเงินปลายทาง' }, values, message: 'กรุณาตรวจสอบข้อมูลที่กรอก' };
  }
  const expectedTotal = Number(formData.get('expectedTotal'));
  const expectedGifts = Number(formData.get('expectedGifts'));
  const buyerKey = normalizeCustomerKey(customer.phone);

  const cart = await loadCart(buyerKey);
  if (cart.lines.length === 0) return { message: 'ตะกร้าว่างเปล่า' };
  const { quote } = cart;

  if (quote.coupon && quote.coupon.status !== 'applied') {
    return { values, message: `คูปอง ${quote.coupon.code} ใช้ไม่ได้: ${quote.coupon.message} — นำคูปองออกที่หน้าตะกร้าก่อน` };
  }
  // ของแถมฟรีอยู่แล้ว ยอดจึงไม่เปลี่ยนแม้ถูกตัดสิทธิ์ → ต้องเทียบจำนวนของแถมแยกต่างหาก
  const gifts = quote.lines.filter((l) => l.isGift).reduce((s, l) => s + l.qty, 0);
  const totalChanged = Number.isFinite(expectedTotal) && expectedTotal !== quote.total;
  const giftsChanged = Number.isFinite(expectedGifts) && expectedGifts !== gifts;
  if (totalChanged || giftsChanged) {
    const what = [
      totalChanged ? `ยอดรวมเปลี่ยนเป็น ${formatBaht(quote.total)}` : null,
      giftsChanged ? `ของแถมเปลี่ยนเป็น ${gifts} ชิ้น` : null,
    ]
      .filter(Boolean)
      .join(' และ ');
    return {
      values,
      message: `${what} หลังตรวจสอบสิทธิ์ของเบอร์ ${customer.phone} (สิทธิ์ต่อลูกค้าถูกใช้ไปแล้ว) — กรุณาตรวจสอบแล้วกดยืนยันอีกครั้ง`,
      newTotal: quote.total,
      newGifts: gifts,
      warnings: quote.warnings,
    };
  }

  // เครดิต (พี่ต่อ 2026-12-27): ใช้ได้เมื่อเบอร์ที่กรอกเป็นของเครื่องนี้ (เคยสั่ง/ดึงออเดอร์ด้วยเลขที่+เบอร์) — รู้แค่เบอร์คนอื่นใช้เครดิตเขาไม่ได้
  // หักหลังคิดราคาทั้งหมด (ไม่ใช่โปร ไม่เข้า quote) · ไม่เกินยอดชำระ · ยอดจริงตรวจซ้ำใน transaction สร้างออเดอร์
  let creditUsed = 0;
  if (formData.get('useCredit') === '1') {
    const keys = customerKeysOf(await myOrders());
    if (!buyerKey || !keys.includes(buyerKey)) {
      return { values, errors: { phone: 'เครดิตใช้ได้กับเบอร์ที่เคยสั่งซื้อจากเครื่องนี้เท่านั้น' }, message: 'เบอร์นี้ใช้เครดิตไม่ได้ — กรอกเบอร์ที่มีเครดิต หรือไม่ใช้เครดิต' };
    }
    creditUsed = creditToUse((await creditSummary(buyerKey)).balance, quote.total);
    const expectedCredit = Number(formData.get('expectedCredit'));
    if (Number.isFinite(expectedCredit) && expectedCredit !== creditUsed) {
      return { values, message: `เครดิตที่ใช้ได้เปลี่ยนเป็น ${formatBaht(creditUsed)} — กรุณาตรวจสอบแล้วกดยืนยันอีกครั้ง`, newCredit: creditUsed };
    }
  }
  const total = quote.total - creditUsed;

  // ใส่ตะกร้าจากบทความลูกค้า → ผู้เขียนได้เครดิต % ของยอดสินค้านั้น (ได้จริงเมื่อออเดอร์นี้สำเร็จ)
  const refs = await readCartRefs();
  const refArticles = new Map<string, RefArticle>();
  for (const a of await findArticlesByIds([...new Set(Object.values(refs).map((r) => r.articleId))])) {
    if (a.authorKey && a.productId && isVisible(a)) refArticles.set(a.id, { authorKey: a.authorKey, productId: a.productId });
  }
  const referrals = referralsFor({ lines: quote.lines, refs, articles: refArticles, buyerKey, rate: (await getSettings()).credit.articleRate, now: new Date() });
  // เครดิตจ่ายครบยอด = ไม่มีอะไรต้องชำระออนไลน์ → ปิดเป็นปลายทาง ฿0
  const paymentMethod = total === 0 ? 'cod' : customer.paymentMethod;

  // ตัด stock รวมของแถมด้วย — ของแถมก็ออกจากคลังเหมือนกัน (ตัดใน transaction เดียวกับสร้างออเดอร์ด้านล่าง)
  const need = new Map<string, number>();
  for (const l of quote.lines) need.set(l.productId, (need.get(l.productId) ?? 0) + l.qty);

  const lines: OrderLine[] = quote.lines.map((l) => ({
    productId: l.productId,
    name: l.name,
    image: l.image,
    unitPrice: l.unitPrice,
    qty: l.qty,
    discount: l.discount,
    promotionId: l.promotionId,
    isGift: l.isGift,
  }));

  // ผูก order กับเบราว์เซอร์นี้ → กลับมาดูได้ที่ "คำสั่งซื้อของฉัน" โดยไม่ต้อง login
  const guestId = await ensureGuestId();
  const placed = await createOrderWithStock({
    status: 'pending',
    guestIds: [guestId],
    customer: { name: customer.name, phone: customer.phone, email: customer.email, address: customer.address },
    lines,
    subtotal: quote.subtotal,
    discountTotal: quote.discountTotal,
    shippingFee: quote.shippingFee,
    total,
    couponCode: quote.coupon?.status === 'applied' ? quote.coupon.code : null,
    promotionUsages: quote.usages,
    paymentMethod,
    // COD: รอร้านยืนยัน เก็บเงินตอนส่งถึง · Beam: สร้างรายการชำระด้านล่างแล้วพาไปหน้า Beam
    payment: paymentMethod === 'cod' ? { provider: 'cod', channel: 'cod', paymentId: null, status: 'pending', amount: total, fee: 0, paidAt: null, refundedAmount: 0 } : null,
    shipment: null,
    history: [
      {
        at: new Date().toISOString(),
        type: 'pending',
        by: 'customer',
        note: `ลูกค้าสั่งซื้อ · ${paymentMethod === 'cod' ? 'เก็บเงินปลายทาง' : 'ชำระออนไลน์ผ่าน Beam'}${creditUsed > 0 ? ` · ใช้เครดิต ${formatBaht(creditUsed)}` : ''}`,
      },
    ],
    note: customer.note,
    creditUsed,
    referrals,
  }, [...need].map(([productId, qty]) => ({ productId, qty })));
  if (placed.creditShortage !== undefined) {
    return { values, message: `เครดิตคงเหลือไม่พอ (เหลือ ${formatBaht(placed.creditShortage)}) — กรุณาตรวจสอบแล้วกดยืนยันอีกครั้ง`, newCredit: creditToUse(placed.creditShortage, quote.total) };
  }
  if (placed.shortage) {
    const names = (await findProductsByIds(placed.shortage)).map((p) => p.name).join(', ');
    return { values, message: `สินค้าไม่พอ: ${names} — กรุณาปรับจำนวนในตะกร้า` };
  }
  const { order } = placed;

  await writeCart([]);
  await writeCoupon(null);
  revalidatePath('/', 'layout');
  if (paymentMethod === 'beam') {
    const payment = await startBeamPayment(order);
    redirect(`/pay/${payment.id}`);
  }
  redirect(`/order/${order.orderNo}?new=1`);
}
