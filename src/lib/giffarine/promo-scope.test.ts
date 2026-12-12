import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categoryFromOldName } from './categories';
import { remapScope } from './promo-scope';

test('ชื่อหมวด mockup เดิม → หมวด Giffarine (ไม่เดาถ้าไม่รู้)', () => {
  assert.equal(categoryFromOldName('เครื่องดื่มสุขภาพ'), 'drink');
  assert.equal(categoryFromOldName('ขนมเพื่อสุขภาพ'), 'food');
  assert.equal(categoryFromOldName('อาหารเสริม'), 'supplement');
  assert.equal(categoryFromOldName('ชาและกาแฟ'), 'coffee');
  assert.equal(categoryFromOldName('เครื่องดื่มและกาแฟ'), 'drink');
  assert.equal(categoryFromOldName('ธัญพืชและถั่ว'), null);
  assert.equal(categoryFromOldName('ความงามและผิว'), null);
});

const live = { categories: new Set(['c-new-drink', 'c-food']), products: new Set(['p-real']) };
const replace = { categories: new Map([['c-drinks', 'c-new-drink'], ['c-snacks', 'c-food']]), products: new Map([['p-002', 'p-real']]) };

test('ทั้งร้านไม่แตะ', () => {
  const r = remapScope({ kind: 'all', ids: [] }, live, replace);
  assert.deepEqual(r, { scope: { kind: 'all', ids: [] }, changed: false, empty: false });
});

test('หมวดที่หาย → หมวดใหม่ · ตัวที่ยังอยู่คงไว้ · ซ้ำรวมเป็นตัวเดียว', () => {
  const r = remapScope({ kind: 'categories', ids: ['c-food', 'c-drinks', 'c-snacks'] }, live, replace);
  assert.deepEqual(r.scope.ids, ['c-food', 'c-new-drink']);
  assert.equal(r.changed, true);
  assert.equal(r.empty, false);
});

test('สินค้าที่หาย → สินค้าจริง', () => {
  const r = remapScope({ kind: 'products', ids: ['p-002'] }, live, replace);
  assert.deepEqual(r.scope.ids, ['p-real']);
});

test('ผูกไม่ได้เลย = empty · ของที่ถูกอยู่แล้ว = ไม่ changed', () => {
  assert.equal(remapScope({ kind: 'categories', ids: ['c-grains'] }, live, replace).empty, true);
  assert.equal(remapScope({ kind: 'products', ids: ['p-real'] }, live, replace).changed, false);
});
