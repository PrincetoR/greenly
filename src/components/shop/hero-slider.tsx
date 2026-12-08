'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { HeroSlide } from '@/lib/types';

/**
 * สไลด์แบนเนอร์หน้าแรก — เลื่อนเอง (autoplaySeconds · 0 = ไม่เลื่อน) หยุดตอนชี้เมาส์/โฟกัส · ปุ่มซ้าย-ขวา · จุดบอกตำแหน่ง · ปุ่มลูกศรคีย์บอร์ด
 * แต่ละสไลด์คลิกได้ทั้งภาพถ้ามี href (ไม่มีปุ่ม — พี่ต่อสั่ง) · ข้อความซ้อนบนรูปพร้อมไล่เฉดให้อ่านออก
 * เลื่อนแบบ translateX ทั้งแถว (ไม่ใช่ fade) ให้รู้สึกเป็น "สไลด์" จริง
 */
export function HeroSlider({ slides, side, autoplaySeconds }: { slides: HeroSlide[]; side: HeroSlide[]; autoplaySeconds: number }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);

  useEffect(() => {
    if (count < 2 || autoplaySeconds <= 0 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), autoplaySeconds * 1000);
    return () => clearInterval(t);
  }, [count, autoplaySeconds, paused]);

  if (count === 0) return null;
  const sides = side.slice(0, 2);

  /*
   * โครงแบบ Shopee: แถบพื้นขาวสุดจอ (ต่อจากเส้นขอบล่างของ header — ไม่มีเส้นบนของตัวเอง) มีเส้นขอบล่าง · ไม่เว้นบน (รูปชิดเส้น header) เว้นล่าง 24 (พี่ต่อ: 32 มากไป 6 น้อยไป 2026-09-15)
   * ข้างในจัดตามคอนเทนเนอร์ [สไลด์ใหญ่ 2 ส่วน | ภาพเล็ก 2 ช่องซ้อนแนวตั้ง 1 ส่วน]
   * ความสูงแถวมาจากภาพเล็ก (aspect 2:1 พอดีรูป ไม่โดนครอปหัว/ท้าย — พี่ต่อเห็นหัวรูปจม 2px) · สไลด์ยืดเท่าแถวแล้วครอปข้างแทน
   * มือถือ: สไลด์เต็มแถว ภาพเล็กเรียง 2 คอลัมน์ข้างล่าง
   */
  // will-change: opacity ให้ compositor แยกเลเยอร์ — จางตามการเลื่อนได้ลื่นโดยไม่วาดรูปใหม่ทุกเฟรม
  return (
    <div data-hero-content className={cn('mx-auto grid max-w-6xl gap-3 px-4 pb-6 will-change-[opacity]', sides.length > 0 && 'md:grid-cols-[2fr_1fr]')}>
      <section
        className={cn('group relative aspect-[16/9] overflow-hidden rounded-lg bg-brand-soft md:aspect-auto', sides.length === 0 ? 'md:aspect-[8/3]' : 'md:h-full')}
        aria-roledescription="carousel"
        aria-label="แบนเนอร์"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(index - 1);
        if (e.key === 'ArrowRight') go(index + 1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="flex h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(-${index * 100}%)` }} aria-live="polite">
        {slides.map((s, i) => {
          const body = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt={s.title || ''} className="absolute inset-0 size-full object-cover" loading={i === 0 ? 'eager' : 'lazy'} draggable={false} />
              {/* ข้อความอยู่มุมล่างซ้าย ไล่เฉดจากล่างขึ้นให้อ่านออก (พี่ต่อไม่เอากลาง) */}
              {(s.title || s.subtitle) && (
                <div className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-surface/95 via-surface/70 via-50% to-transparent mask-[linear-gradient(to_right,black_66%,transparent)]" aria-hidden />
              )}
              <div className="relative flex h-full flex-col justify-end gap-2 p-5 pb-9 text-ink sm:p-7 sm:pb-10">
                {s.title && <p className="max-w-xl text-2xl font-bold leading-tight sm:text-3xl">{s.title}</p>}
                {s.subtitle && <p className="max-w-lg text-sm text-ink sm:text-base">{s.subtitle}</p>}
              </div>
            </>
          );
          const cls = 'relative block h-full w-full shrink-0';
          return (
            <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`} aria-hidden={i !== index} className="h-full w-full shrink-0">
              {s.href ? (
                s.href.startsWith('/') ? (
                  <Link href={s.href} className={cls} tabIndex={i === index ? 0 : -1}>
                    {body}
                  </Link>
                ) : (
                  <a href={s.href} target="_blank" rel="noreferrer" className={cls} tabIndex={i === index ? 0 : -1}>
                    {body}
                  </a>
                )
              ) : (
                <div className={cls}>{body}</div>
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="สไลด์ก่อนหน้า" className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink opacity-0 transition-opacity hover:bg-white group-hover:opacity-100 focus-visible:opacity-100">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="สไลด์ถัดไป" className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink opacity-0 transition-opacity hover:bg-white group-hover:opacity-100 focus-visible:opacity-100">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          {/* จุดบอกตำแหน่งกึ่งกลางด้านล่าง (พี่ต่อสั่ง) — ข้อความอยู่ล่างซ้าย เว้นที่ไว้แล้ว (pb-9/pb-10) */}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" role="tablist" aria-label="เลือกสไลด์">
            {slides.map((s, i) => (
              <button key={s.id} type="button" role="tab" aria-selected={i === index} aria-label={`สไลด์ ${i + 1}`} onClick={() => go(i)} className={cn('h-2 rounded-full transition-all', i === index ? 'w-6 bg-aqua' : 'w-2 bg-aqua/50 hover:bg-aqua/80')} />
            ))}
          </div>
        </>
      )}
      </section>

      {sides.length > 0 && (
        <div className={cn('grid gap-3', sides.length === 2 ? 'grid-cols-2 md:grid-cols-1' : 'grid-cols-1')} aria-label="แบนเนอร์เล็ก">
          {sides.map((b) => (
            <SideBanner key={b.id} banner={b} />
          ))}
        </div>
      )}
    </div>
  );
}

/** ภาพเล็กด้านขวา — นิ่ง คลิกได้ทั้งภาพ ข้อความ (ถ้ามี) ซ้อนมุมล่างซ้ายเหมือนสไลด์ */
function SideBanner({ banner: b }: { banner: HeroSlide }) {
  const body = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.image} alt={b.title || ''} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover/side:scale-105" loading="lazy" draggable={false} />
      {(b.title || b.subtitle) && (
        <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/82 via-43% to-transparent mask-[linear-gradient(to_right,black_65%,transparent)]" aria-hidden />
      )}
      <div className="relative flex h-full flex-col justify-end gap-0.5 p-3 text-ink sm:p-4">
        {b.title && <p className="text-base font-bold leading-tight sm:text-lg">{b.title}</p>}
        {b.subtitle && <p className="text-xs text-muted sm:text-sm">{b.subtitle}</p>}
      </div>
    </>
  );
  const cls = 'group/side relative block aspect-[2/1] overflow-hidden rounded-lg bg-brand-soft';
  if (!b.href) return <div className={cls}>{body}</div>;
  return b.href.startsWith('/') ? (
    <Link href={b.href} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={b.href} target="_blank" rel="noreferrer" className={cls}>
      {body}
    </a>
  );
}
