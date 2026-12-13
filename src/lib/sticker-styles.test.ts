import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStickerPrompt, stickerSegments } from './assistant';
import { isFullStamp, STAMP_SIZES, stampStyle } from './stamps';
import { STICKER_STYLES, type StickerStyle } from './sticker-styles';

const styles = Object.keys(STICKER_STYLES) as StickerStyle[];

test('ค่าเริ่มต้นของทุกแบบใช้ได้จริง: ตำแหน่งอยู่ในรายการ · ขนาดมีในฟอร์มสติกเกอร์', () => {
  for (const s of styles) {
    const spec = STICKER_STYLES[s];
    assert.ok(spec.corners.includes(spec.corner), s);
    assert.ok(spec.sizes.includes(spec.size), s);
    for (const n of spec.sizes) assert.ok(STAMP_SIZES.some((z) => z.value === n), `${s} ขนาด ${n}`);
    // แถบใช้เฉพาะตำแหน่งเต็มแถว แบบอื่นห้ามมีตำแหน่งเต็มแถว
    assert.equal(spec.corners.every(isFullStamp), s === 'strip', s);
  }
});

test('วางชิดขอบรูปเสมอ — ระยะห่างมาจากขอบโปร่งใสในภาพ', () => {
  assert.deepEqual(stampStyle({ corner: 'top-left', size: 30 }), { width: '30%', top: 0, left: 0 });
  assert.deepEqual(stampStyle({ corner: 'bottom-center', size: 24 }), { width: '24%', bottom: 0, left: '50%', transform: 'translateX(-50%)' });
  // ป้ายที่เว้นขอบ: ขอบโปร่งใส 1/8 ของภาพ → ขนาดเริ่มต้น 24% ห่างขอบรูป 3% เท่าระบบเดิม
  for (const s of styles) {
    const { pad, width, size } = STICKER_STYLES[s];
    if (pad) assert.equal(pad / width, 1 / 8, s);
    if (pad && s !== 'brand') assert.equal((size * pad) / width, 3, s);
  }
});

test('จำนวนช่อง/บรรทัดตามแบบ', () => {
  assert.deepEqual(stickerSegments('ก / ข / ค / ง', 'strip'), ['ก', 'ข', 'ค']);
  assert.deepEqual(stickerSegments('ก / ข / ค', 'seal'), ['ก', 'ข']);
  assert.deepEqual(stickerSegments('ก / ข', 'corner-ribbon'), ['ก']);
});

test('คำสั่งริบบิ้น/ป้ายติดขอบหันตามตำแหน่งที่เลือก · ตำแหน่งที่แบบนั้นใช้ไม่ได้กลับไปค่าเริ่มต้น', () => {
  assert.match(buildStickerPrompt('corner-ribbon', 'ใหม่', {}, 'site', 'bottom-right'), /ชิดมุมขวาล่าง/);
  assert.match(buildStickerPrompt('corner-ribbon', 'ใหม่', {}, 'site', 'top-center'), /ชิดมุมซ้ายบน/);
  assert.match(buildStickerPrompt('edge-tag', 'ลด 50%', {}, 'site', 'top-right'), /ติดขอบขวา/);
  assert.match(buildStickerPrompt('hang-ribbon', 'ขายดี', {}, 'site', 'bottom-left'), /ตั้งขึ้นจากขอบล่าง/);
  const brand = buildStickerPrompt('brand', 'LOGO', {}, 'site');
  assert.match(brand, /ห้ามวาดโลโก้ขึ้นใหม่/);
  for (const s of styles) assert.match(buildStickerPrompt(s, 'ทดสอบ'), /ห้ามมี: เงา/, s);
});

test('คำสั่ง AI บอกขอบโปร่งใสตรงกับภาพตัวอย่าง', () => {
  assert.match(buildStickerPrompt('round', 'ใหม่'), /PNG 480 × 480 px[\s\S]*เว้นขอบโปร่งใส 60 px[\s\S]*กรอบกลาง 360 × 360 px/);
  assert.match(buildStickerPrompt('brand', 'LOGO'), /เว้นขอบโปร่งใส 80 px[\s\S]*กรอบกลาง 480 × 200 px/);
  assert.match(buildStickerPrompt('hang-ribbon', 'ขายดี'), /ไม่มีขอบโปร่งใสด้านที่ชนขอบภาพ/);
  assert.doesNotMatch(buildStickerPrompt('strip', 'ส่งฟรี'), /ขอบโปร่งใส \d+ px/);
});
