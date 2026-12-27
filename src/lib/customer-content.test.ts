import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverToneFor, customerArticleBody, displayName, excerptFrom, withoutProductMarkers } from './customer-content';
import { splitArticleBlocks } from './article-blocks';
import { sanitizeRichText } from './rich-text';

test('customerArticleBody ทิ้งสินค้าที่ลูกค้าแอบใส่ แล้ววางสินค้าที่ซื้อเป็นบรรทัดแรก', () => {
  const sent = sanitizeRichText('<p>ก่อน</p><div data-product="evil-1" data-name="อื่น"></div><p>หลัง</p>');
  const body = customerArticleBody(sent, { id: 'p-1', name: 'มัทฉะ "ผง"' });
  assert.equal(body, '<div data-product="p-1" data-name="มัทฉะ &quot;ผง&quot;"></div><p>ก่อน</p><p>หลัง</p>');
  // ผ่านตัวกรองซ้ำแล้วยังเหมือนเดิม และบล็อกแรกเป็นสินค้า (หน้าร้านลอยระดับหัวข้อ)
  assert.equal(sanitizeRichText(body), body);
  assert.deepEqual(splitArticleBlocks(body)[0], { kind: 'product', id: 'p-1' });
  assert.equal(withoutProductMarkers(body), '<p>ก่อน</p><p>หลัง</p>');
});

test('excerptFrom ตัดแท็ก/entity และย่อ', () => {
  assert.equal(excerptFrom('<h2>หัว</h2><p>ชง&amp;ดื่ม <b>ง่าย</b></p><ul><li>ก</li><li>ข</li></ul>'), 'หัว ชง&ดื่ม ง่าย ก ข');
  assert.equal(excerptFrom('<p>' + 'ก'.repeat(200) + '</p>', 10), 'ก'.repeat(9) + '…');
});

test('displayName ชื่อ + อักษรแรกของนามสกุล', () => {
  assert.equal(displayName('สมชาย  ใจดี'), 'สมชาย จ.');
  assert.equal(displayName('สมหญิง รักดี'), 'สมหญิง ร.');
  assert.equal(displayName('มานี เจริญสุข'), 'มานี จ.');
  assert.equal(displayName('Anna'), 'Anna');
  assert.equal(displayName('  '), 'ลูกค้า');
});

test('coverToneFor เลือกโทนตามหมวด', () => {
  assert.equal(coverToneFor('กาแฟ'), 'media-latte');
  assert.equal(coverToneFor('สมุนไพร'), 'media-matcha');
  assert.equal(coverToneFor('เครื่องดื่ม'), 'media-aqua');
  assert.equal(coverToneFor('ไม่มีหมวดนี้'), 'media-aqua');
  assert.equal(coverToneFor(null), 'media-aqua');
});
