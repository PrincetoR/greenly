import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanTheme, contrast, DEFAULT_THEME, MEDIA_COLOR_TOKENS, mediaTone, normalizeHex, THEME_TOKENS, themeCss } from './theme';

test('ค่าเริ่มต้นตรงกับ :root ใน globals.css', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
  for (const t of THEME_TOKENS) {
    const m = root.match(new RegExp(`--${t.key}:\\s*(#[0-9a-f]{6});`, 'i'));
    assert.ok(m, `ไม่พบ --${t.key} ใน globals.css`);
    assert.equal(m[1].toLowerCase(), t.value, `--${t.key}`);
  }
});

test('รับเฉพาะ hex — กันข้อความอื่นหลุดลง <style>', () => {
  assert.equal(normalizeHex('#ABC'), '#aabbcc');
  assert.equal(normalizeHex('85CFD1'), '#85cfd1');
  assert.equal(normalizeHex('red'), null);
  assert.equal(normalizeHex('#000;}body{display:none'), null);
  assert.equal(normalizeHex(42), null);
});

test('เก็บเฉพาะสีที่เปลี่ยน · ไม่เปลี่ยนเลย = ไม่มี <style>', () => {
  assert.deepEqual(cleanTheme({ ...DEFAULT_THEME, danger: '#FF0000', bogus: '#123456', ink: 'x' }), { danger: '#ff0000' });
  assert.equal(themeCss({}), '');
  assert.equal(themeCss({ ...DEFAULT_THEME }), '');
  const css = themeCss({ 'aqua-splash': '#123456' });
  assert.match(css, /^html:root\{--aqua-splash:#123456;/);
  assert.match(css, /--brand-soft:color-mix/);
});

test('สีสื่อโฆษณา: ตัวอักษรเข้มอ่านบนพื้นอ่อนได้ · พื้นอ่อนสว่างกว่าพื้นทึบ · เฉดเดียวกัน', () => {
  for (const hex of [...MEDIA_COLOR_TOKENS.map((t) => t.value), DEFAULT_THEME.danger, DEFAULT_THEME['aqua-splash']]) {
    const t = mediaTone(hex);
    assert.equal(t.solid, hex);
    assert.ok(contrast(t.ink, t.soft) >= 4.5, `${hex} ink ${t.ink} บน ${t.soft}`);
    assert.ok(contrast(t.soft, '#ffffff') < contrast(t.solid, '#ffffff'), `${hex} soft`);
  }
  assert.equal(mediaTone('#eccf75').onSolid, mediaTone('#eccf75').ink, 'เหลืองสว่าง ตัวอักษรขาวจม ใช้สีเข้ม');
  assert.equal(mediaTone('#ff8399').onSolid, '#ffffff');
});

test('contrast ตาม WCAG', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
});
