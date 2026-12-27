import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creditFromOrders, creditToUse, referralsFor } from './calc';

const now = new Date('2026-12-27T10:00:00Z');
const articles = new Map([
  ['a1', { authorKey: '0811111111', productId: 'p1' }],
  ['a2', { authorKey: '0822222222', productId: 'p2' }],
]);

test('referralsFor: % ของยอดหลังส่วนลด ปัดลง · เฉพาะสินค้าที่บทความเขียนถึง', () => {
  const r = referralsFor({
    lines: [
      { productId: 'p1', total: 35_050, isGift: false },
      { productId: 'p2', total: 10_000, isGift: false },
      { productId: 'p3', total: 9_000, isGift: false },
    ],
    // p2 มาจาก a1 ซึ่งเขียนถึง p1 → ไม่นับ
    refs: { p1: { articleId: 'a1', at: '2026-12-26T00:00:00Z' }, p2: { articleId: 'a1', at: '2026-12-26T00:00:00Z' } },
    articles,
    buyerKey: '0899999999',
    rate: 5,
    now,
  });
  assert.deepEqual(r, [{ articleId: 'a1', authorKey: '0811111111', productId: 'p1', amount: 1752 }]);
});

test('referralsFor: ซื้อเอง / ของแถม / เกิน 30 วัน / ปิดเครดิต = ไม่ได้', () => {
  const base = { articles, now, rate: 5, refs: { p1: { articleId: 'a1', at: '2026-12-20T00:00:00Z' } } };
  assert.deepEqual(referralsFor({ ...base, lines: [{ productId: 'p1', total: 10_000, isGift: false }], buyerKey: '0811111111' }), []);
  assert.deepEqual(referralsFor({ ...base, lines: [{ productId: 'p1', total: 0, isGift: true }], buyerKey: null }), []);
  assert.deepEqual(referralsFor({ ...base, lines: [{ productId: 'p1', total: 10_000, isGift: false }], buyerKey: null, rate: 0 }), []);
  assert.deepEqual(
    referralsFor({ ...base, lines: [{ productId: 'p1', total: 10_000, isGift: false }], buyerKey: null, refs: { p1: { articleId: 'a1', at: '2026-11-20T00:00:00Z' } } }),
    [],
  );
});

test('creditFromOrders: ได้เมื่อ done · รอเมื่อยังไม่จบ · ยกเลิกคืนเครดิตที่ใช้', () => {
  const ref = (amount: number) => [{ articleId: 'a1', authorKey: '0811111111', productId: 'p1', amount }];
  const me = { name: 'ก', phone: '081-111-1111', email: '', address: '' };
  const other = { name: 'ข', phone: '0899999999', email: '', address: '' };
  const s = creditFromOrders(
    [
      { status: 'done', customer: other, referrals: ref(500) },
      { status: 'shipped', customer: other, referrals: ref(300) },
      { status: 'cancelled', customer: other, referrals: ref(900) },
      { status: 'paid', customer: me, creditUsed: 200 },
      { status: 'cancelled', customer: me, creditUsed: 100 },
    ],
    '0811111111',
  );
  assert.deepEqual(s, { balance: 300, pending: 300, earned: 500, spent: 200 });
});

test('creditToUse ไม่เกินยอดคงเหลือและยอดชำระ', () => {
  assert.equal(creditToUse(500, 10_000), 500);
  assert.equal(creditToUse(50_000, 10_000), 10_000);
  assert.equal(creditToUse(-10, 10_000), 0);
});
