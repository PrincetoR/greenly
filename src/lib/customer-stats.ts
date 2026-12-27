import type { Article, Order } from '@/lib/types';

/**
 * สถิติของลูกค้าในหน้าโปรไฟล์ (พี่ต่อ 2026-12-27 "ให้ดูมีอะไรมากกว่านี้") — pure ใช้ได้ทั้งหน้าและเทสต์
 * นับเฉพาะออเดอร์ที่ไม่ยกเลิก (นิยามเดียวกับยอดขายหลังบ้าน `liveOrders`)
 */

/** ยอดบรรทัดหลังส่วนลด (สตางค์) */
const lineNet = (l: Order['lines'][number]) => Math.max(0, l.unitPrice * l.qty - l.discount);

export interface TopProduct {
  productId: string;
  name: string;
  image: string | null;
  qty: number;
  /** จ่ายไปกับสินค้านี้หลังส่วนลด (สตางค์) */
  spent: number;
}

export interface PurchaseStats {
  orders: number;
  /** ชิ้นที่ซื้อ ไม่นับของแถม */
  units: number;
  /** สินค้าไม่ซ้ำ (ไม่นับของแถม) */
  products: number;
  gifts: number;
  /** ยอดจ่ายจริงรวมค่าส่ง หลังส่วนลดและเครดิต */
  spent: number;
  /** ราคาเต็มก่อนส่วนลด */
  subtotal: number;
  discount: number;
  creditUsed: number;
  /** ส่วนลด + เครดิต */
  saved: number;
  avgOrder: number;
  avgSaved: number;
  /** ประหยัดได้กี่ % ของราคาเต็ม · 0–100 */
  savedPct: number;
  freeShipping: number;
  firstAt: string | null;
  lastAt: string | null;
  topProducts: TopProduct[];
}

export function purchaseStats(orders: Order[], top = 5): PurchaseStats {
  const live = orders.filter((o) => o.status !== 'cancelled');
  const products = new Map<string, TopProduct>();
  let units = 0;
  let gifts = 0;
  for (const o of live) {
    for (const l of o.lines) {
      if (l.isGift) {
        gifts += l.qty;
        continue;
      }
      units += l.qty;
      const cur = products.get(l.productId) ?? { productId: l.productId, name: l.name, image: l.image, qty: 0, spent: 0 };
      cur.qty += l.qty;
      cur.spent += lineNet(l);
      products.set(l.productId, cur);
    }
  }
  const sum = (f: (o: Order) => number) => live.reduce((s, o) => s + f(o), 0);
  const spent = sum((o) => o.total);
  const subtotal = sum((o) => o.subtotal);
  const discount = sum((o) => o.discountTotal);
  const creditUsed = sum((o) => o.creditUsed ?? 0);
  const saved = discount + creditUsed;
  const n = live.length;
  const dates = live.map((o) => o.createdAt).sort();
  return {
    orders: n,
    units,
    products: products.size,
    gifts,
    spent,
    subtotal,
    discount,
    creditUsed,
    saved,
    avgOrder: n ? Math.round(spent / n) : 0,
    avgSaved: n ? Math.round(saved / n) : 0,
    savedPct: subtotal > 0 ? Math.round((saved / subtotal) * 1000) / 10 : 0,
    freeShipping: live.filter((o) => o.shippingFee === 0).length,
    firstAt: dates[0] ?? null,
    lastAt: dates[dates.length - 1] ?? null,
    topProducts: [...products.values()].sort((a, b) => b.qty - a.qty || b.spent - a.spent || a.name.localeCompare(b.name, 'th')).slice(0, top),
  };
}

export interface ArticleStat {
  articleId: string;
  views: number;
  /** ออเดอร์ของคนอื่นที่ซื้อผ่านบทความนี้ (ไม่นับที่ยกเลิก) */
  orders: number;
  units: number;
  /** ยอดสินค้าที่ขายได้ผ่านบทความ หลังส่วนลด */
  sales: number;
  /** เครดิตที่ได้แล้ว (ออเดอร์สำเร็จ) */
  earned: number;
  /** เครดิตที่รอออเดอร์สำเร็จ */
  pending: number;
}

/** ผลของบทความแต่ละบทความ — `orders` = ออเดอร์ที่มี referral ชี้ผู้เขียนเหล่านี้ (ไม่บอกตัวผู้ซื้อ แสดงแค่ยอดรวม) */
export function articleStats(articles: Pick<Article, 'id' | 'views'>[], orders: Order[], keys: string[]): ArticleStat[] {
  const mine = new Set(keys);
  const out = new Map(articles.map((a) => [a.id, { articleId: a.id, views: a.views, orders: 0, units: 0, sales: 0, earned: 0, pending: 0 }]));
  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const counted = new Set<string>();
    for (const r of o.referrals ?? []) {
      const s = out.get(r.articleId);
      if (!s || !mine.has(r.authorKey)) continue;
      if (!counted.has(r.articleId)) {
        s.orders += 1;
        counted.add(r.articleId);
      }
      for (const l of o.lines) {
        if (l.productId !== r.productId || l.isGift) continue;
        s.units += l.qty;
        s.sales += lineNet(l);
      }
      if (o.status === 'done') s.earned += r.amount;
      else s.pending += r.amount;
    }
  }
  return [...out.values()];
}
