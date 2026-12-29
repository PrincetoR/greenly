'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { sizedImageUrl } from '@/lib/image-url';
import { ProductImage } from '@/components/product-image';
import { StampOverlay } from './stamp-overlay';
import type { ShownStamp } from '@/lib/sticker-art';

/**
 * แกลเลอรีสินค้าแบบ Shopee (พี่ต่อสั่ง 2026-09-15): รูปหลักเป็นแถวเลื่อนข้าง snap ทีละรูป ปัดดูได้ทั้งมือถือ/จอใหญ่
 * มือถือ = เต็มความกว้างจอ ไม่มีขอบ/มุมมน + ตัวนับ "1/3" มุมล่างขวา · จอใหญ่ = การ์ดมีขอบ + รูปย่อด้านล่าง + ปุ่มซ้ายขวาตอน hover
 */
export function Gallery({ images, alt, stamps = [] }: { images: string[]; alt: string; /** สติกเกอร์ — ชั้นเดียวทับแกลเลอรี อยู่กับที่ตอนปัดรูป */ stamps?: ShownStamp[] }) {
  const list = images.length ? images : [null];
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const overlay = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const [lift, setLift] = useState(0);

  // ตัวนับ "1/3" หลบสติกเกอร์ที่ทับมุมขวาล่าง (แถบ 12.12 เต็มความกว้าง · ป้ายขวาล่าง) — ยกขึ้นไปเหนือตัวที่สูงสุด 8px (พี่ต่อ 2026-12-30)
  // วัดจากของจริงเพราะสูงตามสัดส่วนรูปสติกเกอร์ (รูปอัปโหลดรู้ขนาดตอนโหลดเสร็จ) · ResizeObserver จับตอนรูปสติกเกอร์โหลด/จอเปลี่ยนขนาด
  useLayoutEffect(() => {
    const o = overlay.current;
    const c = counter.current;
    if (!o || !c) return;
    const measure = () => {
      const ob = o.getBoundingClientRect();
      const box = { left: ob.right - 12 - c.offsetWidth, right: ob.right - 12, top: ob.bottom - 12 - c.offsetHeight, bottom: ob.bottom - 12 };
      let top = Infinity;
      for (const el of o.children) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) top = Math.min(top, r.top);
      }
      setLift(top === Infinity ? 0 : Math.ceil(ob.bottom - top));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    for (const el of o.children) ro.observe(el);
    return () => ro.disconnect();
  }, [stamps]);

  const onScroll = () => {
    const el = ref.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const n = (i + list.length) % list.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="group relative">
      {/* ขอบบนโค้งตอนจมใต้ header (จอใหญ่ที่เป็นการ์ด) — ตัวเลื่อนเป็น overflow-x จึงวางไว้ข้างนอก */}
      <div className="card-cap-wrap relative">
      <i aria-hidden className="card-cap max-md:hidden!" />
      <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none md:rounded-card md:border md:border-line" aria-roledescription="carousel" aria-label="รูปสินค้า">
        {list.map((src, i) => (
          // img-wrap + wrap-img: ตราซ่อนจนรูปขึ้น (ไม่ลอยบนพื้น skeleton ตอนเน็ตช้า — พี่ต่อ 2026-12-11)
          // รูปแรกรองด้วยรูปขนาดการ์ด (มาจากหน้ารายการ อยู่ในแคชแล้ว) — ไฟล์เต็มยังไม่มาก็ไม่เห็นกรอบว่าง (พี่ต่อ 2026-12-14 เข้าหน้าสินค้าแล้ววาบ)
          <div
            key={src ?? i}
            className={cn('img-wrap relative w-full shrink-0 snap-start', i === 0 && src && 'img-ph')}
            style={i === 0 && src ? { backgroundImage: `url("${sizedImageUrl(src, 'card')}")` } : undefined}
            role="group"
            aria-label={`รูปที่ ${i + 1} จาก ${list.length}`}
          >
            <ProductImage src={src} alt={i === 0 ? alt : `${alt} (${i + 1})`} priority={i === 0} className="wrap-img w-full" />
          </div>
        ))}
      </div>
      {/* สติกเกอร์ชั้นเดียวทับแถวรูป อยู่กับที่ตอนปัดรูป (พี่ต่อ 2026-12-30 — เดิมติดทุกรูป เลื่อนตามรูป)
          กรอบเท่ารูป: จอใหญ่หักเส้นขอบ 1px และตัดมุมโค้งด้านใน · รูปแรกมีรูปขนาดการ์ดรองอยู่ (.img-ph) จึงไม่ต้องรอรูปโหลดก่อนแสดงสติกเกอร์ */}
      {stamps.length > 0 && (
        <div ref={overlay} className="pointer-events-none absolute inset-0 overflow-hidden md:inset-px md:rounded-[calc(var(--radius)-1px)]">
          <StampOverlay stamps={stamps} />
        </div>
      )}
      </div>

      {list.length > 1 && (
        <>
          {/* ตัวนับมุมล่างขวา (มือถือ) */}
          <span ref={counter} className="absolute right-3 bottom-3 rounded-full bg-ink/60 px-2.5 py-0.5 text-xs font-medium text-white tabular-nums md:hidden" style={lift ? { bottom: lift + 8 } : undefined} aria-live="polite">
            {index + 1}/{list.length}
          </span>
          {/* ปุ่มเลื่อน (จอมีเมาส์) */}
          <button type="button" onClick={() => go(index - 1)} aria-label="รูปก่อนหน้า" className="absolute top-1/2 left-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 md:flex">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="รูปถัดไป" className="absolute top-1/2 right-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 md:flex">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          {/* รูปย่อ (จอใหญ่) */}
          <ul className="-mx-1 mt-2 hidden gap-2 overflow-x-auto p-1 scrollbar-none md:flex">
            {list.map((src, i) => (
              <li key={src ?? i} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`รูปที่ ${i + 1}`}
                  aria-current={i === index}
                  className={cn('block size-16 overflow-hidden rounded-lg ring-2 transition-colors', i === index ? 'ring-aqua' : 'ring-line hover:ring-muted')}
                >
                  <ProductImage src={src} alt="" size="thumb" className="size-16" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
