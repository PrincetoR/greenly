import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sizedImageUrl } from './image-url';

describe('sizedImageUrl', () => {
  it('ไม่ระบุขนาด = รูปเดิม', () => {
    assert.equal(sizedImageUrl('/uploads/a.jpg', undefined), '/uploads/a.jpg');
  });
  it('รูปในเว็บและ Blob ผ่าน optimizer', () => {
    assert.equal(sizedImageUrl('/uploads/giffarine/a b.jpg', 'card'), '/_next/image?url=%2Fuploads%2Fgiffarine%2Fa%20b.jpg&w=640&q=75');
    assert.equal(
      sizedImageUrl('https://abc123.public.blob.vercel-storage.com/uploads/x.png', 'thumb'),
      '/_next/image?url=https%3A%2F%2Fabc123.public.blob.vercel-storage.com%2Fuploads%2Fx.png&w=256&q=75',
    );
  });
  it('SVG / blob: / โดเมนอื่น ใช้รูปเดิม', () => {
    assert.equal(sizedImageUrl('/seed/p-001.svg', 'card'), '/seed/p-001.svg');
    assert.equal(sizedImageUrl('blob:http://localhost/x', 'thumb'), 'blob:http://localhost/x');
    assert.equal(sizedImageUrl('https://example.com/a.jpg', 'card'), 'https://example.com/a.jpg');
    assert.equal(sizedImageUrl('//evil.com/a.jpg', 'card'), '//evil.com/a.jpg');
  });
});
