import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStickerPrompt, stickerBlocks, stickerSegments } from './assistant';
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
    if (pad && s !== 'plain') assert.equal((size * pad) / width, 3, s);
  }
});

test('จำนวนช่อง/บรรทัดตามแบบ', () => {
  assert.deepEqual(stickerSegments('ก / ข / ค / ง', 'strip'), ['ก', 'ข', 'ค']);
  assert.deepEqual(stickerSegments('ก / ข / ค', 'seal'), ['ก', 'ข']);
  assert.deepEqual(stickerSegments('ก / ข', 'corner-ribbon'), ['ก']);
});

test('คำสั่งริบบิ้น/ป้ายราคา/คูปองหันตามตำแหน่งที่เลือก · ตำแหน่งที่แบบนั้นใช้ไม่ได้กลับไปค่าเริ่มต้น', () => {
  assert.match(buildStickerPrompt('corner-ribbon', 'ใหม่', {}, 'media-sakura', 'bottom-right'), /ชิดมุมขวาล่าง/);
  assert.match(buildStickerPrompt('corner-ribbon', 'ใหม่', {}, 'media-sakura', 'top-center'), /ชิดมุมซ้ายบน/);
  assert.match(buildStickerPrompt('price-tag', 'ลด 50%', {}, 'media-sakura', 'top-right'), /ติดขอบขวา[\s\S]*ด้านซ้ายเป็นปลายแหลม[\s\S]*รูร้อยเชือก/);
  assert.match(buildStickerPrompt('coupon', 'ลด / 50%', {}, 'media-sakura', 'bottom-left'), /ติดขอบซ้าย[\s\S]*ด้านขวาเป็นขอบหยัก[\s\S]*ช่องซ้าย "ลด" · ช่องขวา "50%"/);
  assert.match(buildStickerPrompt('hang-ribbon', 'ขายดี', {}, 'media-sakura', 'bottom-left'), /ตั้งขึ้นจากขอบล่าง/);
  assert.match(buildStickerPrompt('plain', 'ส่งฟรี', {}, 'media-sakura', 'top-left'), /ตัวหนังสือล้วน[\s\S]*ชิดมุมซ้ายบน/);
  for (const s of styles) assert.match(buildStickerPrompt(s, 'ทดสอบ'), /ห้ามมี: เงา/, s);
});

test('คำสั่ง AI บอกขอบโปร่งใสตรงกับภาพตัวอย่าง', () => {
  assert.match(buildStickerPrompt('rosette', 'อันดับ / 1'), /PNG 480 × 570 px[\s\S]*เว้นขอบโปร่งใส 60 px[\s\S]*กรอบกลาง 360 × 450 px[\s\S]*ริบบิ้น 2 แฉก/);
  assert.match(buildStickerPrompt('plain', 'ส่งฟรี'), /เว้นขอบโปร่งใส 80 px[\s\S]*กรอบกลาง 480 × 300 px/);
  assert.match(buildStickerPrompt('hang-ribbon', 'ขายดี'), /ไม่มีขอบโปร่งใสด้านที่ชนขอบภาพ/);
  assert.doesNotMatch(buildStickerPrompt('strip', 'ส่งฟรี'), /ขอบโปร่งใส \d+ px/);
});

test('ข้อความตัวอย่างของทุกแบบไม่เกินจำนวนช่อง/บรรทัดของแบบนั้น', () => {
  for (const s of styles) {
    const { text, lines } = STICKER_STYLES[s];
    assert.ok(text.trim(), s);
    assert.equal(stickerSegments(text, s).length, text.split('/').length, s);
    assert.ok(text.split('/').length <= lines, s);
  }
});

test('โทนสีหลัก: ช่องแรกฟ้าของเว็บ ช่องกลางเปลี่ยนเป็นชมพู (ไม่ฟ้าติดกัน)', () => {
  const [a, b, c] = stickerBlocks({}, 'media-aqua', ['12.12', 'ส่งฟรี', 'ส่วนลด']);
  assert.equal(a.bg, '#85cfd1');
  assert.equal(b.bg, '#ff8399');
  assert.notEqual(c.bg, a.bg);
});
