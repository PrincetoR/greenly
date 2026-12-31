import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { frameWidths, trimFrame } from './trim-frame';

const white = (n: number) => new Array<number>(n).fill(255);
const withEdge = (line: number[], head: number[]) => [...head, ...line.slice(head.length)];

/** รูปพื้นขาว + กล่องสีกลางภาพ + เส้นกรอบ `frame` px สีเทาเข้มรอบรูป (0 = ไม่มีกรอบ) */
async function framed(size: number, frame: number) {
  const inner = size - frame * 2;
  const layers = [];
  if (frame > 0) {
    layers.push({ input: await sharp({ create: { width: size, height: size, channels: 3, background: '#555555' } }).png().toBuffer(), left: 0, top: 0 });
    layers.push({ input: await sharp({ create: { width: size - frame * 2, height: size - frame * 2, channels: 3, background: '#ffffff' } }).png().toBuffer(), left: frame, top: frame });
  }
  layers.push({ input: await sharp({ create: { width: Math.round(inner / 2), height: Math.round(inner / 2), channels: 3, background: '#e0a020' } }).png().toBuffer(), left: Math.round(size / 4), top: Math.round(size / 4) });
  return new Uint8Array(await sharp({ create: { width: size, height: size, channels: 3, background: "#ffffff" } }).composite(layers).jpeg({ quality: 95 }).toBuffer());
}

describe('frameWidths', () => {
  it('เส้นบางชิดขอบ = นับเป็นกรอบ', () => {
    const line = withEdge(white(1000), [10, 60, 200]);
    assert.deepEqual(frameWidths(line, line), [3, 0, 3, 0]);
  });
  it('มีขาว 1–2 px ก่อนเส้นก็ยังนับ (วัดถึงด้านในของเส้น)', () => {
    const line = withEdge(white(1000), [255, 252, 76, 88]);
    assert.equal(frameWidths(line, white(1000))[0], 4);
  });
  it('สีเต็มถึงขอบ (มืดลึกเกิน 0.5% ของด้าน) = ไม่ใช่กรอบ', () => {
    const line = withEdge(white(2000), new Array(40).fill(30));
    assert.deepEqual(frameWidths(line, line), [0, 0, 0, 0]);
  });
  it('ถัดจากเส้นต้องเป็นพื้นสว่าง — ภาพที่มืดต่อเข้าไปเป็นช่วง ๆ ไม่นับ', () => {
    const line = withEdge(white(1000), [20, 20, 255, 255, 30, 30, 30, 30, 30]);
    assert.equal(frameWidths(line, white(1000))[0], 0);
  });
  it('รูปพื้นขาวล้วน = ไม่มีกรอบ', () => {
    assert.deepEqual(frameWidths(white(500), white(500)), [0, 0, 0, 0]);
  });
});

describe('trimFrame', () => {
  it('ตัดเส้นกรอบออกเท่ากันทุกด้าน รูปยังจัตุรัส ขอบเป็นขาว', async () => {
    const r = await trimFrame(await framed(1000, 3), 'image/jpeg');
    assert.equal(r.contentType, 'image/png');
    const meta = await sharp(r.bytes).metadata();
    assert.equal(meta.width, 1000 - (3 + 2) * 2);
    assert.equal(meta.height, meta.width);
    const { data } = await sharp(r.bytes).greyscale().raw().toBuffer({ resolveWithObject: true });
    assert.ok(Math.min(...data.subarray(0, meta.width!)) > 240, 'แถวบนสุดต้องไม่เหลือเส้น');
  });
  it('ไม่มีกรอบ = คืนไฟล์เดิมทั้งไบต์', async () => {
    const src = await framed(1000, 0);
    const r = await trimFrame(src, 'image/jpeg');
    assert.equal(r.contentType, 'image/jpeg');
    assert.equal(r.bytes, src);
  });
  it('ภาพสีเต็มกรอบไม่โดนตัด', async () => {
    const src = new Uint8Array(await sharp({ create: { width: 800, height: 800, channels: 3, background: '#203040' } }).jpeg().toBuffer());
    const r = await trimFrame(src, 'image/jpeg');
    assert.equal(r.bytes, src);
  });
});
