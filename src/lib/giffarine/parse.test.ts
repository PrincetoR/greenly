import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { factsHowToUse, factsToDescription, normalizeGiffarineCode, parseGiffarineProduct } from './parse';

// โครงย่อจากหน้า giffarine.com/product/<รหัส> (ตรวจ 2026-12-10) — ข้อความสมมติ
const PAGE = `
<meta property="og:image" content="https://www.giffarine.com/image/goods/12345-N1_01.jpg" />
<ul><li><img src="/image/goods/12345-N1_01.jpg"></li><li><img src="/image/goods/12345-N1_02.jpg"></li></ul>
<h1 itemprop="name" class="mt-3 h3">สินค้าทดสอบ &amp; เพื่อน</h1>
<div class="sku text-secondary"><b>รหัส 12345</b></div>
<span class="ml-auto"><b itemprop="price"
    content="250.00">250.00</b></span>
<div class="mb-3 product-detail" itemprop="description">
  <h2 class="h6 mb-2">รายละเอียด</h2>
  <div class="text-secondary">
    <span class="description">
        บรรทัดแรก
- ข้อดี 1
    </span>
    <span class="description">	ย่อหน้าสอง</span>
  </div>
  <div class="mb-2"><h2 class="h6 mb-0">เลขที่ อย. / จดแจ้ง: </h2><div class="text-secondary">13-1-6300033165</div></div>
  <div class="mb-2"><h2 class="h6 mb-0">ปริมาณบรรจุ: </h2><div class="text-secondary">30.00
        ซอง</div></div>
  <div class="mb-2"><h2 class="h6 mb-0">น้ำหนักรวม: </h2><div class="text-secondary">132.50 กรัม</div></div>
  <hr>
  <h2 class="h6 mb-2">วิธีใช้</h2>
  <div class="text-secondary"><span class="description">
      ชงกับน้ำร้อน
  </span></div>
</div>
<div class="mb-3 product-tags"></div>
<div class="related"><b itemprop="price" content="999.00">999.00</b><img src="/image/goods/99999-N1_01.jpg"></div>
`;

describe('normalizeGiffarineCode', () => {
  it('เติมชนิด N1 และรับขีดล่าง/ขีดกลาง', () => {
    assert.equal(normalizeGiffarineCode(' 41218 '), '41218_N1');
    assert.equal(normalizeGiffarineCode('41218-n2'), '41218_N2');
    assert.equal(normalizeGiffarineCode('41218_N1'), '41218_N1');
  });
  it('รูปแบบอื่นคืน null (กันยิง URL แปลก ๆ)', () => {
    assert.equal(normalizeGiffarineCode('SKU-001'), null);
    assert.equal(normalizeGiffarineCode('../admin'), null);
  });
});

describe('parseGiffarineProduct', () => {
  const r = parseGiffarineProduct(PAGE, '12345_N1');
  it('ชื่อ ราคาตัวแรก รูปของรหัสนี้เท่านั้น', () => {
    assert.equal(r.name, 'สินค้าทดสอบ & เพื่อน');
    assert.equal(r.price, 250);
    assert.deepEqual(r.images, ['https://www.giffarine.com/image/goods/12345-N1_01.jpg', 'https://www.giffarine.com/image/goods/12345-N1_02.jpg']);
  });
  it('รายละเอียดแยกย่อหน้า ตัดช่องว่าง/แท็บ', () => {
    assert.deepEqual(r.details, ['บรรทัดแรก\n- ข้อดี 1', 'ย่อหน้าสอง']);
  });
  it('หัวข้อตัวหนา → คำอธิบาย (ตัด .00 · ไม่รวมวิธีใช้)', () => {
    assert.equal(factsToDescription(r.facts), 'เลขที่จดแจ้ง: 13-1-63000-3-3165\nปริมาณบรรจุ: 30 ซอง\nน้ำหนักรวม: 132.50 กรัม');
  });
  it('วิธีใช้แยกออกมาช่องของตัวเอง', () => {
    assert.equal(factsHowToUse(r.facts), 'ชงกับน้ำร้อน');
    assert.equal(factsHowToUse([]), '');
  });
  it('ราคาหลักพันมีจุลภาค และ content ขึ้นบรรทัดใหม่', () => {
    const html = '<h1 itemprop="name">ปุ๋ย</h1><b itemprop="price"\n          content="6,550.00">6,550.00</b>';
    assert.equal(parseGiffarineProduct(html, '52004_N1').price, 6550);
  });
  it('หน้าที่ไม่ใช่หน้าสินค้า → ช่องว่าง ไม่ throw', () => {
    assert.deepEqual(parseGiffarineProduct('<html>404</html>', '1_N1'), { code: '1_N1', name: '', price: null, images: [], facts: [], details: [] });
  });
});
