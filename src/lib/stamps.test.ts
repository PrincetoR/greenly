import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_GROUPS, groupKeys, needsGroupMembers, parseGroupKey, stampsForProduct, withGroup } from './stamps';
import { coversPromoChip, resolveStamps, stickerArt } from './sticker-art';
import type { Stamp } from './types';

const base: Stamp = { id: 's', name: 'ป้าย', image: '/seed/x.png', corner: 'top-left', size: 18, applyAll: false, active: true, sortOrder: 10, design: null, groups: EMPTY_GROUPS };
const product = { id: 'p1', stampIds: [], categoryId: 'c1', featured: false };
const members = { bestsellerRank: new Map([['p1', 3]]), newIds: new Set<string>() };

test('ผูกทั้งกลุ่ม: หมวด · แนะนำ · ขายดี · ใหม่ — ไม่ล็อกที่ตัวสินค้า', () => {
  const byCat = { ...base, id: 'a', groups: { categoryIds: ['c1'], collections: [] } };
  const byNew = { ...base, id: 'b', groups: { categoryIds: [], collections: ['new' as const] } };
  const byBest = { ...base, id: 'c', groups: { categoryIds: [], collections: ['bestsellers' as const] } };
  const byFeatured = { ...base, id: 'd', groups: { categoryIds: [], collections: ['featured' as const] } };
  const ids = stampsForProduct(product, [byCat, byNew, byBest, byFeatured], members).map((s) => s.id);
  assert.deepEqual(ids, ['a', 'c']);
  assert.deepEqual(stampsForProduct({ ...product, featured: true, categoryId: 'c2' }, [byCat, byFeatured]).map((s) => s.id), ['d']);
  // ปิดใช้งาน = ไม่ขึ้นแม้อยู่ในกลุ่ม
  assert.equal(stampsForProduct(product, [{ ...byCat, active: false }], members).length, 0);
});

test('คีย์กลุ่ม: แปลงไป-กลับ · ผูกซ้ำไม่ซ้ำ · ถอดได้', () => {
  assert.deepEqual(parseGroupKey('cat:c1'), { kind: 'cat', id: 'c1' });
  assert.deepEqual(parseGroupKey('c1'), { kind: 'cat', id: 'c1' });
  assert.deepEqual(parseGroupKey('col:new'), { kind: 'col', key: 'new' });
  assert.equal(parseGroupKey('col:all'), null);
  assert.equal(parseGroupKey(''), null);
  let g = withGroup(EMPTY_GROUPS, { kind: 'col', key: 'new' }, true);
  g = withGroup(g, { kind: 'col', key: 'featured' }, true);
  g = withGroup(g, { kind: 'cat', id: 'c1' }, true);
  g = withGroup(g, { kind: 'cat', id: 'c1' }, true);
  assert.deepEqual(groupKeys(g), ['col:featured', 'col:new', 'cat:c1']);
  assert.deepEqual(groupKeys(withGroup(g, { kind: 'col', key: 'new' }, false)), ['col:featured', 'cat:c1']);
});

test('ออกแบบในระบบ: {อันดับ} แทนด้วยอันดับ · สินค้าไม่ติดอันดับไม่แสดง', () => {
  const design = { style: 'hang-ribbon' as const, text: '{อันดับ}', tone: 'media-sakura' };
  assert.equal(stickerArt(design, {}, 3)?.blocks[0].text, '3');
  assert.equal(stickerArt(design, {}, 3)?.text, 'อันดับ 3');
  assert.equal(stickerArt(design, {}), null);
  const ribbon: Stamp = { ...base, image: '', corner: 'top-right', design, groups: { categoryIds: ['c1'], collections: [] } };
  assert.equal(resolveStamps(product, [ribbon], {}, members)[0].art?.blocks[0].text, '3');
  assert.equal(resolveStamps({ ...product, id: 'p2' }, [ribbon], {}, members).length, 0);
  assert.equal(coversPromoChip([ribbon]), true);
  assert.equal(coversPromoChip([base]), false);
});

test('ดึงอันดับขายดี/สินค้าใหม่เฉพาะเมื่อมีสติกเกอร์ที่ต้องใช้', () => {
  assert.deepEqual(needsGroupMembers([base]), { bestsellers: false, fresh: false });
  assert.deepEqual(needsGroupMembers([{ ...base, design: { style: 'seal', text: 'No.{อันดับ}', tone: 'media-aqua' } }]), { bestsellers: true, fresh: false });
  assert.deepEqual(needsGroupMembers([{ ...base, groups: { categoryIds: [], collections: ['new'] } }]), { bestsellers: false, fresh: true });
  assert.deepEqual(needsGroupMembers([{ ...base, active: false, groups: { categoryIds: [], collections: ['new'] } }]), { bestsellers: false, fresh: false });
});
