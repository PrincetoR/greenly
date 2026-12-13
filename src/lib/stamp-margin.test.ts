import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paddedSize, planStampMargin } from './stamp-margin';

test('ขนาดใหม่ให้โลโก้เท่าเดิม ปัดเข้าขนาดในฟอร์ม', () => {
  assert.deepEqual([10, 14, 18, 24, 30, 40].map(paddedSize), [14, 18, 24, 30, 40, 40]);
});

test('เปลี่ยนเฉพาะโลโก้ Giffarine ไฟล์เดิมที่ไม่ใช่แถบเต็ม · รันซ้ำไม่เปลี่ยนอีก', () => {
  const plan = planStampMargin({ image: '/seed/stamp-giffarine-blue.png', corner: 'bottom-right', size: 24 });
  assert.deepEqual(plan, { image: '/seed/stamp-giffarine-blue-2.png', size: 30 });
  assert.equal(planStampMargin({ image: plan!.image, corner: 'bottom-right', size: plan!.size }), null);
  assert.equal(planStampMargin({ image: '/seed/stamp-giffarine-blue.png', corner: 'bottom-full', size: 24 }), null);
  assert.equal(planStampMargin({ image: '/seed/stamp-promo-1212.png', corner: 'top-left', size: 24 }), null);
});
