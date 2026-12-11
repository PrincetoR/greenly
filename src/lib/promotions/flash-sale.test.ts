import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Product, Promotion } from '@/lib/types';
import { flashEndsAt, pickFlashSale } from './flash-sale';

const NOW = new Date('2026-12-11T10:00:00Z');
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000).toISOString();

const product = (id: string, over: Partial<Product> = {}): Product => ({
  id,
  sku: id,
  slug: id,
  name: `สินค้า ${id}`,
  description: '',
  details: '',
  howToUse: '',
  categoryId: 'c1',
  price: 100_00,
  stock: 50,
  images: [],
  stampIds: [],
  active: true,
  featured: false,
  createdAt: day(-1),
  updatedAt: day(-1),
  ...over,
});

const promo = (id: string, over: Partial<Promotion> = {}): Promotion => ({
  id,
  name: id,
  type: 'discount',
  active: true,
  startsAt: day(-1),
  endsAt: day(1),
  scope: { kind: 'all', ids: [] },
  discount: { mode: 'percent', value: 20 },
  coupon: null,
  bogo: null,
  limits: { totalUses: null, perProductQty: null, perCustomer: null },
  createdAt: day(-1),
  updatedAt: day(-1),
  ...over,
});

describe('pickFlashSale', () => {
  it('เรียงตาม % ที่ลดมากสุดก่อน (ลดบาทเท่ากันแต่ราคาถูกกว่า = % มากกว่า)', () => {
    const items = pickFlashSale(
      [product('a', { price: 1000_00 }), product('b', { price: 100_00 }), product('c', { price: 300_00 })],
      [promo('fixed', { discount: { mode: 'fixed', value: 50_00 } })],
      {},
      NOW,
    );
    assert.deepEqual(items.map((i) => [i.product.id, i.percent]), [['b', 50], ['c', 17], ['a', 5]]);
  });

  it('เอาเฉพาะโปรลดราคาที่ใช้งานอยู่ — ไม่เอาคูปอง ซื้อแถม โปรหมดเวลา ของหมด และสินค้าปิดขาย', () => {
    const items = pickFlashSale(
      [product('ok'), product('empty', { stock: 0 }), product('off', { active: false })],
      [
        promo('coupon', { type: 'coupon', coupon: { code: 'X', minSubtotal: null, freeShipping: false }, discount: { mode: 'percent', value: 90 } }),
        promo('old', { endsAt: day(-0.5), discount: { mode: 'percent', value: 80 } }),
        promo('live', { discount: { mode: 'percent', value: 10 } }),
      ],
      {},
      NOW,
    );
    assert.deepEqual(items.map((i) => [i.product.id, i.promotion.id]), [['ok', 'live']]);
  });

  it('จำกัดชิ้นต่อสินค้า → เหลือ = เพดาน − ขายแล้ว (ไม่เกินสต็อก)', () => {
    const p = promo('cap', { limits: { totalUses: null, perProductQty: 5, perCustomer: null } });
    const [a, b] = pickFlashSale([product('a', { stock: 2 }), product('b', { price: 99_00 })], [p], { cap: { totalUses: 1, perProduct: { b: 3 }, byCustomer: 0 } }, NOW);
    assert.equal(a.left, 2);
    assert.equal(b.left, 2);
    assert.equal(b.sold, 3);
  });

  it('flashEndsAt = โปรที่จบเร็วสุด', () => {
    const items = pickFlashSale([product('a'), product('b', { categoryId: 'c2' })], [promo('late', { endsAt: day(3), scope: { kind: 'categories', ids: ['c1'] } }), promo('soon', { endsAt: day(1), scope: { kind: 'categories', ids: ['c2'] } })], {}, NOW);
    assert.equal(flashEndsAt(items), day(1));
    assert.equal(flashEndsAt([]), null);
  });
});
