import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Order } from './types';
import { articleStats, purchaseStats } from './customer-stats';

const line = (productId: string, unitPrice: number, qty: number, discount = 0, isGift = false) => ({ productId, name: productId, image: null, unitPrice, qty, discount, promotionId: null, isGift });
const order = (o: Partial<Order>): Order =>
  ({ status: 'done', lines: [], subtotal: 0, discountTotal: 0, shippingFee: 0, total: 0, creditUsed: 0, referrals: [], createdAt: '2026-12-01T00:00:00.000Z', ...o }) as Order;

test('purchaseStats ไม่นับออเดอร์ยกเลิก · ประหยัด = ส่วนลด + เครดิต · ของแถมไม่นับเป็นชิ้นที่ซื้อ', () => {
  const s = purchaseStats([
    order({ lines: [line('a', 100_00, 2, 20_00), line('g', 0, 1, 0, true)], subtotal: 200_00, discountTotal: 20_00, shippingFee: 0, total: 170_00, creditUsed: 10_00, createdAt: '2026-11-01T00:00:00.000Z' }),
    order({ lines: [line('b', 50_00, 1)], subtotal: 50_00, shippingFee: 40_00, total: 90_00, createdAt: '2026-12-02T00:00:00.000Z' }),
    order({ status: 'cancelled', lines: [line('b', 50_00, 9)], subtotal: 450_00, total: 450_00 }),
  ]);
  assert.equal(s.orders, 2);
  assert.equal(s.units, 3);
  assert.equal(s.gifts, 1);
  assert.equal(s.products, 2);
  assert.equal(s.spent, 260_00);
  assert.equal(s.saved, 30_00);
  assert.equal(s.avgSaved, 15_00);
  assert.equal(s.savedPct, 12);
  assert.equal(s.freeShipping, 1);
  assert.equal(s.firstAt, '2026-11-01T00:00:00.000Z');
  assert.deepEqual(s.topProducts.map((p) => [p.productId, p.qty, p.spent]), [['a', 2, 180_00], ['b', 1, 50_00]]);
});

test('purchaseStats ไม่มีออเดอร์ = ศูนย์ ไม่หารศูนย์', () => {
  const s = purchaseStats([]);
  assert.equal(s.avgOrder, 0);
  assert.equal(s.savedPct, 0);
  assert.equal(s.firstAt, null);
});

test('articleStats นับเฉพาะ referral ของผู้เขียน · สำเร็จ = ได้แล้ว · ยังไม่สำเร็จ = รอ · ยกเลิกไม่นับ', () => {
  const ref = (articleId: string, productId: string, amount: number, authorKey = '0811111111') => ({ articleId, authorKey, productId, amount });
  const stats = articleStats(
    [{ id: 'A', views: 12 }, { id: 'B', views: 0 }],
    [
      order({ lines: [line('p', 100_00, 2, 10_00)], referrals: [ref('A', 'p', 9_50)] }),
      order({ status: 'shipped', lines: [line('p', 100_00, 1)], referrals: [ref('A', 'p', 5_00)] }),
      order({ status: 'cancelled', lines: [line('p', 100_00, 5)], referrals: [ref('A', 'p', 25_00)] }),
      order({ lines: [line('p', 100_00, 1)], referrals: [ref('A', 'p', 5_00, '0899999999')] }),
    ],
    ['0811111111'],
  );
  assert.deepEqual(stats.find((s) => s.articleId === 'A'), { articleId: 'A', views: 12, orders: 2, units: 3, sales: 290_00, earned: 9_50, pending: 5_00 });
  assert.deepEqual(stats.find((s) => s.articleId === 'B'), { articleId: 'B', views: 0, orders: 0, units: 0, sales: 0, earned: 0, pending: 0 });
});
