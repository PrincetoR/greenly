import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { brandImage, DEFAULT_BRANDING } from './branding';
import { UPLOADED_IMAGE } from './validation/common';

describe('branding', () => {
  it('ว่าง/ไม่มีค่า = รูปเริ่มต้น · มีค่า = ใช้ค่านั้น', () => {
    assert.equal(brandImage(undefined, 'logo'), DEFAULT_BRANDING.logo);
    assert.equal(brandImage({ icon: '' }, 'icon'), DEFAULT_BRANDING.icon);
    assert.equal(brandImage({ favicon: '/uploads/a.png' }, 'favicon'), '/uploads/a.png');
  });
  it('รูปเริ่มต้นผ่านตัวตรวจรูปที่อัปโหลด (บันทึกตั้งค่าร้านซ้ำได้)', () => {
    for (const src of Object.values(DEFAULT_BRANDING)) assert.match(src, UPLOADED_IMAGE);
  });
});
