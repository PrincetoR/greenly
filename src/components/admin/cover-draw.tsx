'use client';

import { useEffect, useRef, useState } from 'react';
import { drawBackdropSwatch, renderAd, type AdPalette } from '@/components/admin/ad-canvas';
import type { AdBackground } from '@/lib/ad-designs';

/**
 * ภาพปกบทความ — ใช้ร่วมกันระหว่างลูกค้า (ArticleWriter) กับหลังบ้าน (ArticleForm) · พี่ต่อ 2026-12-27
 * วาดด้วยตัววาดภาพโฆษณา สไลด์ 2:1 ข้อความซ้าย สินค้าขวา (กรอบปลอดภัยรองรับครอป 16:9 ของการ์ดบทความ)
 * dirty = ผู้ใช้แตะค่าแล้ว → วาดใหม่ (หน่วงตอนพิมพ์) · ยังไม่แตะ = คงรูปเดิม
 */
export function useCoverImage(input: { dirty: boolean; background: AdBackground; headline: string; sub: string; palette: AdPalette; images: string[] }, initial: string | null) {
  const [cover, setCover] = useState<string | null>(initial);
  const [drawing, setDrawing] = useState(false);
  const seq = useRef(0);
  const { dirty, background, headline, sub, palette } = input;
  const images = input.images.join('\n');

  useEffect(() => {
    if (!dirty) return;
    const my = ++seq.current;
    const t = setTimeout(() => {
      setDrawing(true);
      renderAd({ kind: 'slide', shape: 'rect', layout: 'left', background, text: { headline, sub, chip: '', badge: '' }, palette, images: images ? images.split('\n') : [] })
        .then((url) => {
          if (my === seq.current) setCover(url);
        })
        .catch(() => undefined)
        .finally(() => {
          if (my === seq.current) setDrawing(false);
        });
    }, 300);
    return () => clearTimeout(t);
  }, [dirty, background, headline, sub, palette, images]);

  return { cover, drawing };
}

/** ภาพตัวอย่างลายพื้นหลังในตัวเลือก (ฝั่งสินค้าของภาพปก 11:8) */
export function BackdropSwatch({ bg, palette }: { bg: AdBackground; palette: AdPalette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawBackdropSwatch(ref.current, bg, palette);
  }, [bg, palette]);
  return <canvas ref={ref} width={132} height={96} className="h-8 w-11 rounded-sm border border-line" />;
}
