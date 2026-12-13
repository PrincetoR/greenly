'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { ProductImage } from '@/components/product-image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { sizedImageUrl } from '@/lib/image-url';

async function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = src;
  await image.decode();
  return image;
}

export function AssistantImageDownload({ images, sku }: { images: string[]; sku: string }) {
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = images[index];

  async function download() {
    setPending(true);
    setFailed(false);
    try {
      const fallback = sizedImageUrl(source, 'card');
      const image = await loadImage(source).catch((error: unknown) => {
        // หาก Blob ตอบโดยไม่มี CORS ให้โหลดผ่านตัวปรับขนาดรูปของเว็บซึ่งอยู่บน origin เดียวกัน
        if (source.startsWith('/') || fallback === source) throw error;
        return loadImage(fallback);
      });
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
      if (!png) throw new Error('Image conversion failed');

      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${sku.replace(/[^\p{L}\p{N}_-]/gu, '-') || 'product'}-${index + 1}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  if (!source) return <p className="text-sm text-muted">สินค้านี้ยังไม่มีรูปให้ดาวน์โหลด</p>;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="เลือกรูปสินค้า" className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <button
              type="button"
              key={src}
              aria-label={`รูปสินค้า ${i + 1}`}
              aria-pressed={i === index}
              disabled={pending}
              onClick={() => { setIndex(i); setFailed(false); }}
              className={cn('rounded-lg border p-0.5', i === index ? 'border-brand' : 'border-line hover:border-brand/60')}
            >
              <ProductImage src={src} alt="" size="thumb" fit="contain" className="size-11 rounded-md" />
            </button>
          ))}
        </div>
        <Button onClick={download} disabled={pending} variant="secondary">
          <Download className="size-4" aria-hidden />
          {pending ? 'กำลังเตรียมรูป…' : 'ดาวน์โหลดรูปสินค้า'}
        </Button>
      </div>
      {failed && <p role="alert" className="text-sm text-danger-ink">ดาวน์โหลดรูปไม่สำเร็จ ลองใหม่หรือเลือกรูปอื่น</p>}
    </div>
  );
}
