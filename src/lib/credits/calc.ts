import type { Order, OrderReferral } from '@/lib/types';
import { normalizeCustomerKey } from '@/lib/pricing/usage';

/**
 * เครดิตจากบทความลูกค้า (พี่ต่อ 2026-12-27) — pure ใช้ทั้ง checkout และเทสต์
 * ลูกค้าอีกคนกดใส่ตะกร้าจากการ์ดสินค้าในบทความ → ตะกร้าจำว่ามาจากบทความไหน (carts.refs)
 * สั่งซื้อ → ผู้เขียนได้ % ของยอดสินค้านั้นหลังส่วนลด · ได้จริงเมื่อออเดอร์สำเร็จ (done) · ยกเลิก = ไม่ได้ · ซื้อเองไม่นับ
 */

/** ใส่ตะกร้าจากบทความแล้วนานเกินนี้ไม่นับให้ผู้เขียน */
export const REF_TTL_DAYS = 30;

export interface RefArticle {
  authorKey: string;
  productId: string;
}

export interface RefLine {
  productId: string;
  /** ยอดบรรทัดหลังส่วนลด (สตางค์) */
  total: number;
  isGift: boolean;
}

export function referralsFor(input: {
  lines: RefLine[];
  refs: Record<string, { articleId: string; at: string }>;
  articles: Map<string, RefArticle>;
  buyerKey: string | null;
  /** % */
  rate: number;
  now: Date;
}): OrderReferral[] {
  const { lines, refs, articles, buyerKey, rate, now } = input;
  if (!(rate > 0)) return [];
  const out = new Map<string, OrderReferral>();
  for (const l of lines) {
    if (l.isGift || l.total <= 0) continue;
    const ref = refs[l.productId];
    if (!ref) continue;
    const age = now.getTime() - new Date(ref.at).getTime();
    if (!(age >= 0 && age <= REF_TTL_DAYS * 86_400_000)) continue;
    const a = articles.get(ref.articleId);
    // บทความต้องเขียนถึงสินค้าตัวนี้ และผู้เขียนไม่ใช่คนซื้อเอง
    if (!a || a.productId !== l.productId || a.authorKey === buyerKey) continue;
    const amount = Math.floor((l.total * rate) / 100);
    if (amount <= 0) continue;
    const key = `${ref.articleId}:${l.productId}`;
    const cur = out.get(key);
    out.set(key, cur ? { ...cur, amount: cur.amount + amount } : { articleId: ref.articleId, authorKey: a.authorKey, productId: l.productId, amount });
  }
  return [...out.values()];
}

/** เครดิตที่ใช้ได้จริงในออเดอร์ — ไม่เกินยอดคงเหลือและไม่เกินยอดชำระ */
export function creditToUse(balance: number, total: number): number {
  return Math.max(0, Math.min(balance, total));
}

export interface CreditSummary {
  /** ใช้ได้ตอนนี้ */
  balance: number;
  /** รอออเดอร์ของผู้ซื้อสำเร็จ */
  pending: number;
  earned: number;
  spent: number;
}

/**
 * ยอดเครดิตของลูกค้าหนึ่งเบอร์ คิดจาก orders ทั้งหมด (แบบเดียวกับสิทธิ์โปร — ไม่มีตารางยอดแยกที่ต้องตามแก้)
 * ฉบับ SQL อยู่ที่ lib/db/credits.ts — แก้นิยามที่หนึ่งต้องแก้อีกที่ (เทสต์เทียบกันไม่ได้เพราะอีกตัวอยู่ใน DB จึงเขียนนิยามไว้ตรงนี้)
 */
export function creditFromOrders(orders: Pick<Order, 'status' | 'customer' | 'creditUsed' | 'referrals'>[], key: string): CreditSummary {
  let earned = 0;
  let pending = 0;
  let spent = 0;
  for (const o of orders) {
    for (const r of o.referrals ?? []) {
      if (r.authorKey !== key) continue;
      if (o.status === 'done') earned += r.amount;
      else if (o.status !== 'cancelled') pending += r.amount;
    }
    if (o.status !== 'cancelled' && (o.creditUsed ?? 0) > 0 && normalizeCustomerKey(o.customer.phone) === key) spent += o.creditUsed ?? 0;
  }
  return { balance: earned - spent, pending, earned, spent };
}
