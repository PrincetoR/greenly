import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bySales, pickKeywords, rankByKeywords, titleKeywords } from './article-products';

test('titleKeywords ต่อท่อนคำทับศัพท์ที่ ICU ตัดแยก (มัท|ฉะ → มัทฉะ) และทิ้งคำทั่วไป/คำสั้น', () => {
  const kws = titleKeywords('ชงมัทฉะให้อร่อยแบบคาเฟ่ ที่บ้านก็ทำได้');
  assert.ok(kws.includes('มัทฉะ'));
  assert.ok(!kws.includes('ให้') && !kws.includes('ชง') && !kws.includes('บ้าน'));
  assert.ok(kws.every((k) => [...k].length >= 4));
  // ไม่ต่อข้ามช่องว่าง
  assert.ok(!kws.some((k) => k.includes(' ')));
});

test('pickKeywords ทิ้งคำที่ไม่มีสินค้า คำที่กว้างเกิน และท่อนที่เจอสินค้าชุดเดียวกับคำยาว', () => {
  const counts = { มัทฉะ: 4, มัทฉ: 4, กิฟฟารีน: 600, คาเฟ่: 0, ลาเต้: 5 };
  assert.deepEqual(pickKeywords(counts, 929).sort(), ['มัทฉะ', 'ลาเต้'].sort());
});

test('rankByKeywords: หมวดเดียวกันจับทุกคำ หมวดอื่นต้องคำยาว ≥ 6 และได้ครึ่งคะแนน', () => {
  const items = [
    { id: 'perfume', name: 'น้ำหอมชนิดแห้ง', categoryId: 'perfume' },
    { id: 'shampoo', name: 'แชมพูสำหรับผมแห้ง', categoryId: 'hair' },
    { id: 'herb-other', name: 'ยาสีฟันสมุนไพร', categoryId: 'oral' },
    { id: 'herb-same', name: 'ชาชงสมุนไพร', categoryId: 'hair' },
  ];
  const counts = { แห้ง: 7, สมุนไพร: 11 };
  const ids = rankByKeywords(items, ['แห้ง', 'สมุนไพร'], counts, 929, 'hair').map((p) => p.id);
  assert.deepEqual(ids, ['herb-same', 'shampoo', 'herb-other']);
  // บทความไม่ระบุหมวด: คำสั้นจับไม่ได้เลย
  assert.deepEqual(rankByKeywords(items, ['แห้ง'], counts, 929, null), []);
});

test('bySales: ขายมากก่อน · เสมอกัน/ไม่เคยขายคงลำดับคะแนนเดิม', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const sold = new Map([['c', 12], ['b', 3], ['d', 3]]);
  assert.deepEqual(bySales(items, sold).map((p) => p.id), ['c', 'b', 'd', 'a']);
});
