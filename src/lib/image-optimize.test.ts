import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { optimizeImage } from './image-optimize';

const jpeg = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#85CFD1' } }).jpeg({ quality: 95 }).toBuffer().then((b) => new Uint8Array(b));

describe('optimizeImage', () => {
  it('รูปใหญ่ย่อด้านยาวเหลือ 1600 เป็น webp', async () => {
    const r = await optimizeImage(await jpeg(4000, 3000), 'image/jpeg');
    assert.equal(r.contentType, 'image/webp');
    const m = await sharp(r.bytes).metadata();
    assert.deepEqual([m.width, m.height], [1600, 1200]);
  });
  it('สติกเกอร์ 1200 และคงพื้นโปร่ง', async () => {
    const png = new Uint8Array(await sharp({ create: { width: 2400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer());
    const r = await optimizeImage(png, 'image/png', 'stamp');
    const m = await sharp(r.bytes).metadata();
    assert.deepEqual([m.width, m.height, m.hasAlpha], [1200, 300, true]);
  });
  it('รูปเล็กไม่ขยาย', async () => {
    const r = await optimizeImage(await jpeg(300, 200), 'image/jpeg');
    const m = await sharp(r.bytes).metadata();
    assert.deepEqual([m.width, m.height], [300, 200]);
  });
  it('GIF เก็บตามเดิม · ไฟล์เสีย throw', async () => {
    const gif = new Uint8Array([71, 73, 70]);
    assert.equal((await optimizeImage(gif, 'image/gif')).bytes, gif);
    await assert.rejects(optimizeImage(new Uint8Array([1, 2, 3]), 'image/jpeg'));
  });
});
