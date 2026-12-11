import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planRelink, type RelinkCandidate } from './relink';

const c = (id: string, price: number, category: RelinkCandidate['category']): RelinkCandidate => ({ id, name: id, image: null, price, category });

test('planRelink: หมวดตามชื่อเดิม ราคาใกล้สุด และไม่ใช้สินค้าซ้ำ', () => {
  const plan = planRelink(
    [
      { productId: 'p-001', name: 'กาแฟดริปคั่วกลาง', unitPrice: 20000 },
      { productId: 'p-002', name: 'กาแฟสำเร็จรูป', unitPrice: 20000 },
      { productId: 'p-003', name: 'วิตามินซี 60 เม็ด', unitPrice: 39000 },
    ],
    [c('drink-a', 19000, 'coffee'), c('drink-b', 30000, 'coffee'), c('face-a', 20000, 'face'), c('sup-a', 40000, 'supplement')],
  );
  assert.equal(plan.get('p-001')?.id, 'drink-a');
  assert.equal(plan.get('p-002')?.id, 'drink-b'); // drink-a ถูกใช้แล้ว ยังอยู่หมวดเดิม ไม่ข้ามไปผิวหน้าที่ราคาตรงกว่า
  assert.equal(plan.get('p-003')?.id, 'sup-a');
});

test('planRelink: หมวดนั้นหมดแล้วใช้ตัวที่เหลือ · รันซ้ำได้ผลเดิม', () => {
  const orphans = [
    { productId: 'p-2', name: 'ยาสีฟันสมุนไพร', unitPrice: 10000 },
    { productId: 'p-1', name: 'ยาสีฟัน', unitPrice: 10000 },
  ];
  const cands = [c('oral-a', 9000, 'oral'), c('home-a', 12000, 'home')];
  const a = planRelink(orphans, cands);
  assert.equal(a.get('p-1')?.id, 'oral-a');
  assert.equal(a.get('p-2')?.id, 'home-a');
  assert.deepEqual([...planRelink([...orphans].reverse(), cands)], [...a]);
});
