import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AD_BACKGROUNDS, AD_BADGE_STYLES, AD_KINDS, AD_MAX_PRODUCTS, adSize, badgeParts, buildAdPrompt, couponParts, parseHeadline, type AdBackground } from './ad-designs';
import { adTone } from './theme';

test('parseHeadline: คั่นบรรทัดด้วย / สูงสุด 2 บรรทัด · *คำ* = เน้นสี', () => {
  assert.deepEqual(parseHeadline('ส่งฟรี / ครบ *฿1,000* ทันที / เกิน'), [
    [{ text: 'ส่งฟรี', hi: false }],
    [{ text: 'ครบ ', hi: false }, { text: '฿1,000', hi: true }, { text: ' ทันที', hi: false }],
  ]);
});

test('parseHeadline: ไม่มี * เลย = บรรทัดสองเป็นคำเน้น', () => {
  assert.deepEqual(parseHeadline('เครื่องดื่ม/สุขภาพ'), [[{ text: 'เครื่องดื่ม', hi: false }], [{ text: 'สุขภาพ', hi: true }]]);
  assert.deepEqual(parseHeadline('  '), []);
});

test('badgeParts: บรรทัดเล็ก / ตัวใหญ่ · ว่าง = ไม่มีป้าย', () => {
  assert.deepEqual(badgeParts('ลดทันที / 20%'), { top: 'ลดทันที', big: '20%' });
  assert.deepEqual(badgeParts('ใหม่'), { top: '', big: 'ใหม่' });
  assert.equal(badgeParts(' / '), null);
});

test('adSize: ป๊อปอัปอิสระใช้ผืนสูงกว่าให้สินค้าล้นการ์ด', () => {
  assert.deepEqual(adSize('popup'), { width: AD_KINDS.popup.width, height: AD_KINDS.popup.height });
  assert.notDeepEqual(adSize('popup', 'free'), adSize('popup'));
  assert.deepEqual(adSize('side', 'free'), { width: 800, height: 400 });
});

test('adTone: โทนฟ้าอควาใกล้ภาพโฆษณาชุดเดิม (คำเน้น #4AAEB3)', () => {
  const t = adTone('#85CFD1');
  assert.equal(t.ring.toLowerCase(), '#85cfd1');
  const diff = (a: string, b: string) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));
  assert.ok(diff(t.accent, '#4aaeb3') <= 8, t.accent);
});

const base = { shape: 'rect', layout: 'left', half: 'text', tone: 'media-aqua', text: { headline: '*ส่งฟรี* / ครบ ฿1,000', sub: 'ทุกออเดอร์', chip: '', badge: '' } } as const;

test('buildAdPrompt: ภาพเล็กขวา = 50:50 + ครึ่งที่ภาพเดียวแสดง + ลิงก์รูปสินค้า', () => {
  const p = buildAdPrompt({ ...base, kind: 'side', half: 'products', products: [{ name: 'กาแฟ', url: 'https://x.test/a.webp' }] });
  assert.match(p, /800 × 400/);
  assert.match(p, /50:50/);
  assert.match(p, /แสดงเฉพาะครึ่งสินค้า/);
  assert.match(p, /1\. กาแฟ — https:\/\/x\.test\/a\.webp/);
  assert.match(p, /เน้นสีคำ "ส่งฟรี"/);
  assert.doesNotMatch(p, /ชิป/);
});

test('buildAdPrompt: สไลด์บอกกรอบปลอดภัย · ป๊อปอัปอิสระเป็น PNG โปร่งใส', () => {
  const s = AD_KINDS.slide.safe;
  assert.match(buildAdPrompt({ ...base, kind: 'slide', products: [] }), new RegExp(`x ${s.x0}–${s.x1}`));
  const free = buildAdPrompt({ ...base, kind: 'popup', shape: 'free', products: [] });
  assert.match(free, /PNG พื้นหลังโปร่งใส/);
  assert.match(free, /ยังไม่ได้เลือกสินค้า/);
});

test('buildAdPrompt: พื้นหลังแต่ละแบบบรรยายต่างกัน · ไม่ระบุ = น้ำทะเลแบบชุดเดิม', () => {
  const one = (background?: AdBackground) => buildAdPrompt({ ...base, kind: 'slide', background, products: [] });
  assert.equal(one(), one('sea'));
  assert.match(one('sea'), /คลื่นโค้งสองชั้น/);
  assert.match(one('arch'), /ซุ้มโค้ง/);
  assert.match(one('split'), /เส้นเฉียง/);
  assert.match(one('dots'), /ลายจุด/);
  assert.match(one('plain'), /พื้นเรียบ/);
  // ทุกลายบรรยายไม่ซ้ำกัน (ลายใหม่ลืมเพิ่มคำบรรยาย = ตกไปใช้ของน้ำทะเล)
  assert.equal(new Set(AD_BACKGROUNDS.map((b) => one(b.value))).size, AD_BACKGROUNDS.length);
});

test('ทุกชนิดใช้สินค้าได้สูงสุด 5 ชิ้น เท่าที่เลือกได้ (ไม่มีตัวสำรอง)', () => {
  assert.equal(AD_MAX_PRODUCTS, 5);
  for (const spec of Object.values(AD_KINDS)) assert.equal(spec.products, AD_MAX_PRODUCTS);
});

test('ป้ายเลือกรูปทรงได้ — คำสั่ง AI บอกรูปทรงที่เลือก · ว่าง = ไม่มีป้าย', () => {
  const base = { kind: 'slide' as const, shape: 'rect' as const, layout: 'left' as const, half: 'text' as const, tone: 'media-aqua' as const, products: [] };
  const text = { ...AD_KINDS.slide.text, badge: 'ลด / 50%' };
  for (const [style, spec] of Object.entries(AD_BADGE_STYLES)) {
    const p = buildAdPrompt({ ...base, text, badgeStyle: style as keyof typeof AD_BADGE_STYLES });
    assert.ok(p.includes(spec.prompt) && p.includes('"50%" ตัวใหญ่'), style);
  }
  assert.ok(!buildAdPrompt({ ...base, text: { ...text, badge: '' }, badgeStyle: 'coupon' }).includes(AD_BADGE_STYLES.coupon.prompt));
  // คูปองแสดงทั้งสองฝั่ง: ก่อน / ฝั่งสี · หลัง / ฝั่งขาว (พี่ต่อ 2026-12-14)
  const coupon = buildAdPrompt({ ...base, text, badgeStyle: 'coupon' });
  assert.ok(coupon.includes('ฝั่งซ้าย "ลด"') && coupon.includes('ฝั่งขวา "50%"'));
  assert.deepEqual(couponParts('ลด / 50%'), { left: 'ลด', right: '50%' });
  assert.deepEqual(couponParts('ลด 50%'), { left: 'ลด 50%', right: '' });
});
