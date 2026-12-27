import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleProductIds, splitArticleBlocks } from './article-blocks';
import { sanitizeRichText } from './rich-text';

test('sanitizeRichText เก็บตัวอ้างอิงสินค้าแค่ id + ชื่อ ทิ้งของข้างใน และปิด p ก่อน', () => {
  const html = sanitizeRichText('<p>ก่อน<div data-product="abc-1" data-name="มัทฉะ &quot;ผง&quot;" contenteditable="false" onclick="x()"><b>ชื่อ</b><div>ซ้อน</div></div>หลัง</p>');
  assert.equal(html, '<p>ก่อน</p><div data-product="abc-1" data-name="มัทฉะ &quot;ผง&quot;"></div>หลัง');
  // กรองซ้ำไม่งอก entity
  assert.equal(sanitizeRichText(html), html);
  // id แปลก = ทิ้งทั้งกล่อง
  assert.equal(sanitizeRichText('<div data-product="a b" data-name="x">ใน</div><p>ต่อ</p>'), '<p>ต่อ</p>');
});

test('splitArticleBlocks แตกบล็อกระดับบนสุด + ตัวอ้างอิงสินค้า', () => {
  const html = '<h2>หัวข้อ</h2><div data-product="p1" data-name="A"></div><p>เนื้อหา <b>หนา</b></p><ul><li>ข้อ</li></ul><img src="/seed/x.svg" alt="">ข้อความลอย<br>';
  assert.deepEqual(splitArticleBlocks(html), [
    { kind: 'html', tag: 'h2', inner: 'หัวข้อ' },
    { kind: 'product', id: 'p1' },
    { kind: 'html', tag: 'p', inner: 'เนื้อหา <b>หนา</b>' },
    { kind: 'html', tag: 'ul', inner: '<li>ข้อ</li>' },
    { kind: 'raw', html: '<img src="/seed/x.svg" alt="">' },
    { kind: 'html', tag: 'div', inner: 'ข้อความลอย<br>' },
  ]);
});

test('splitArticleBlocks: div ซ้อน div นับชั้นถูก · ตัวอ้างอิงที่ถูกห่อด้วย div ถูกดึงออกมา', () => {
  assert.deepEqual(splitArticleBlocks('<div>a<div>b</div>c</div><p>d</p>'), [
    { kind: 'html', tag: 'div', inner: 'a<div>b</div>c' },
    { kind: 'html', tag: 'p', inner: 'd' },
  ]);
  assert.deepEqual(splitArticleBlocks('<div><p>a</p><div data-product="p2" data-name=""></div></div>'), [
    { kind: 'html', tag: 'p', inner: 'a' },
    { kind: 'product', id: 'p2' },
  ]);
});

test('articleProductIds ตามลำดับ ไม่ซ้ำ', () => {
  assert.deepEqual(articleProductIds('<div data-product="b"></div><p>x</p><div data-product="a"></div><div data-product="b"></div>'), ['b', 'a']);
});
