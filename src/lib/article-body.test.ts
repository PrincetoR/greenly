import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleBodyHtml, isRichArticle } from './article-body';
import { sanitizeRichText } from './rich-text';

test('บทความเก่า (ข้อความล้วน) แปลงเป็น HTML: ## หัวข้อ · - รายการ · ย่อหน้า', () => {
  const html = articleBodyHtml('ย่อหน้าแรก\nต่อบรรทัด\n\n## หัวข้อ\n- ข้อหนึ่ง\n- ข้อสอง');
  assert.equal(html, '<p>ย่อหน้าแรก ต่อบรรทัด</p><h2>หัวข้อ</h2><ul><li>ข้อหนึ่ง</li><li>ข้อสอง</li></ul>');
  // ผ่านตัวกรองแล้วไม่เสียโครง (h2 อยู่ใน allowlist)
  assert.equal(sanitizeRichText(html), html);
});

test('ข้อความล้วนที่มี < > & ถูก escape ไม่กลายเป็นแท็ก', () => {
  assert.equal(articleBodyHtml('ราคา < 100 & มากกว่า 5 > 3'), '<p>ราคา &lt; 100 &amp; มากกว่า 5 &gt; 3</p>');
  assert.equal(isRichArticle('a <script>x</script>'), false);
  assert.equal(sanitizeRichText(articleBodyHtml('<script>alert(1)</script>')), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
});

test('เนื้อหาที่เป็น HTML จากตัวแก้ไขแล้ว ไม่แปลงซ้ำ', () => {
  const html = '<p><b>หนา</b> <span style="color: #c2304e">แดง</span></p>';
  assert.equal(isRichArticle(html), true);
  assert.equal(articleBodyHtml(html), html);
});

test('รายการที่ Chrome ห่อใน <p> ถูกแยกออก ไม่เหลือ <p></p> ว่าง', () => {
  assert.equal(sanitizeRichText('<h2>หัว</h2><p>ย่อ</p><p><ul><li>หนึ่ง</li><li>สอง</li></ul></p>'), '<h2>หัว</h2><p>ย่อ</p><ul><li>หนึ่ง</li><li>สอง</li></ul>');
  assert.equal(sanitizeRichText('<p>ก่อน<ul><li>x</li></ul>หลัง</p>'), '<p>ก่อน</p><ul><li>x</li></ul>หลัง');
});
