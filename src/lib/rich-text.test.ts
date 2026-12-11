import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { richTextIsEmpty, sanitizeRichText, textToRichText } from './rich-text';

describe('sanitizeRichText', () => {
  it('เก็บตัวหนา/เอียง/ขีดเส้นใต้/ย่อหน้า', () => {
    assert.equal(sanitizeRichText('<p><b>หนา</b> <i>เอียง</i> <u>เส้นใต้</u></p>'), '<p><b>หนา</b> <i>เอียง</i> <u>เส้นใต้</u></p>');
  });
  it('สี: span style color และ font color → span style color อย่างเดียว', () => {
    assert.equal(sanitizeRichText('<span style="color: rgb(255, 0, 0); font-size: 40px">แดง</span>'), '<span style="color: rgb(255, 0, 0)">แดง</span>');
    assert.equal(sanitizeRichText('<font color="#0d747c">เขียว</font>'), '<span style="color: #0d747c">เขียว</span>');
  });
  it('ตัวหนา/เอียง/ขีดเส้นใต้แบบ style → b/i/u (ปิดครบตามลำดับ)', () => {
    assert.equal(
      sanitizeRichText('<span style="font-weight: bold; color: rgb(194, 48, 78); text-decoration-line: underline; font-style: italic">x</span>y'),
      '<b><i><u><span style="color: rgb(194, 48, 78)">x</span></u></i></b>y',
    );
    assert.equal(sanitizeRichText('<span style="font-weight: 400">ปกติ</span>'), 'ปกติ');
    assert.equal(sanitizeRichText('<b style="color: rgb(194, 48, 78);"><u>x</u></b>'), '<b><span style="color: rgb(194, 48, 78)"><u>x</u></span></b>');
  });
  it('สีที่ไม่ใช่ hex/rgb ถูกทิ้ง เหลือข้อความ', () => {
    assert.equal(sanitizeRichText('<span style="color: url(javascript:alert(1))">x</span>'), 'x');
  });
  it('ทิ้ง script/style พร้อมเนื้อหา และ attribute อันตราย', () => {
    assert.equal(sanitizeRichText('a<script>alert(1)</script>b<style>p{}</style>c'), 'abc');
    assert.equal(sanitizeRichText('<b onclick="x()">t</b>'), '<b>t</b>');
    assert.equal(sanitizeRichText('<a href="javascript:x">ลิงก์</a>'), 'ลิงก์');
  });
  it('รูปรับเฉพาะที่ระบบเก็บเอง', () => {
    assert.equal(sanitizeRichText('<img src="/uploads/a-1.webp" onerror="x">'), '<img src="/uploads/a-1.webp" alt="">');
    assert.equal(sanitizeRichText('<img src="https://evil.example/x.png">'), '');
    assert.equal(sanitizeRichText('<img src="javascript:alert(1)">'), '');
  });
  it('escape ข้อความ และปิดแท็กที่ค้าง', () => {
    assert.equal(sanitizeRichText('1 < 2 & 3 > 2'), '1 &lt; 2 &amp; 3 &gt; 2');
    assert.equal(sanitizeRichText('<b><i>ค้าง'), '<b><i>ค้าง</i></b>');
    assert.equal(sanitizeRichText('</b>เกิน</u>'), 'เกิน');
  });
  it('span ไม่มีสีซ้อนใน span มีสี — ปิดถูกตัว', () => {
    assert.equal(sanitizeRichText('<span style="color:#f00">a<span>b</span>c</span>d'), '<span style="color: #f00">abc</span>d');
  });
});

describe('richTextIsEmpty / textToRichText', () => {
  it('ว่างเมื่อเหลือแต่ br/div · ไม่ว่างเมื่อมีรูป', () => {
    assert.equal(richTextIsEmpty('<div><br></div>'), true);
    assert.equal(richTextIsEmpty('<img src="/uploads/a.webp" alt="">'), false);
  });
  it('ข้อความหลายบรรทัด → ย่อหน้า + br และ escape', () => {
    assert.equal(textToRichText(['บรรทัด 1\n - ข้อ <2>', '']), '<p>บรรทัด 1<br>- ข้อ &lt;2&gt;</p>');
  });
});
