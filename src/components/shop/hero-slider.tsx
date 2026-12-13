'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { HeroSlide } from '@/lib/types';
import { focusPosition } from '@/lib/focus';
import { bannerImage } from '@/lib/image-url';

/**
 * สไลด์แบนเนอร์หน้าแรก — เลื่อนเอง (autoplaySeconds · 0 = ไม่เลื่อน) หยุดตอนชี้เมาส์/โฟกัส · ปุ่มซ้าย-ขวา · ปุ่มลูกศรคีย์บอร์ด (ไม่มีจุดบอกตำแหน่ง)
 * แต่ละสไลด์คลิกได้ทั้งภาพถ้ามี href (ไม่มีปุ่ม — พี่ต่อสั่ง) · ไม่มีข้อความซ้อน (อยู่ในรูปแล้ว)
 * เลื่อนแบบ translateX ทั้งแถว (ไม่ใช่ fade) ให้รู้สึกเป็น "สไลด์" จริง
 */
export function HeroSlider({ slides, side, autoplaySeconds }: { slides: HeroSlide[]; side: HeroSlide[]; autoplaySeconds: number }) {
  /*
   * วนต่อเนื่องไปทางเดียว (พี่ต่อ 2026-12-13: หมดแถวแล้วห้ามวิ่งย้อนกลับ) — แถวมีสำเนาใบท้ายไว้หน้าสุด และสำเนาใบแรกไว้ท้ายสุด
   * pos = ตำแหน่งในแถวที่มีสำเนา (ใบจริงอยู่ 1..count) · เลื่อนถึงสำเนาแล้วกระโดดไปใบจริงที่หน้าตาเหมือนกันโดยไม่มี transition
   */
  const [track, setTrack] = useState({ pos: 1, animate: true });
  const [sideStep, setSideStep] = useState({ k: 0, animate: true });
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  // จังหวะถัดไปเป็นของภาพขวาหรือสไลด์ใหญ่ — เก็บข้ามการหยุด ให้กลับมาเล่นต่อลำดับเดิม
  const sideNext = useRef(true);
  const count = slides.length;
  const sides = side;
  const n = sides.length;
  const loop = count > 1;
  const index = loop ? (((track.pos - 1) % count) + count) % count : 0;
  // อยู่บนสำเนาอยู่แล้ว (transitionend ไม่มา เช่นแท็บถูกซ่อน) = กระโดดกลับใบจริงก่อน รอบนี้ยังไม่เลื่อน — กันเลื่อนเลยสำเนาไปที่ว่าง
  const step = (d: 1 | -1) =>
    setTrack(({ pos }) => {
      if (pos > count) return { pos: 1, animate: false };
      if (pos < 1) return { pos: count, animate: false };
      return { pos: pos + d, animate: true };
    });

  /*
   * นาฬิกาเดียวของทั้งแถบ: ทุกครึ่งจังหวะสลับกันขยับ ภาพขวา → สไลด์ใหญ่ → ภาพขวา … (ไม่ขยับพร้อมกัน)
   * ชี้เมาส์/โฟกัสที่ไหนก็หยุดทั้งแถบ แล้วเล่นต่อจากลำดับเดิม — สไลด์กับภาพขวาจึงจับคู่กันเหมือนเดิมทุกรอบ
   * (ลำดับสีของภาพจัดให้ 3 ช่องที่เห็นพร้อมกันไม่ซ้ำกันโดยอาศัยคู่นี้ — พี่ต่อ 2026-12-11)
   */
  useEffect(() => {
    if (autoplaySeconds <= 0 || paused) return;
    const ticker = n > 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setInterval(() => {
      const turnSide = sideNext.current;
      sideNext.current = !turnSide;
      if (turnSide) {
        // ปกติ transitionend พากลับต้นแถวเอง · กันค้าง (แท็บถูกซ่อนตอน transition จบ) ถ้ายังอยู่ท้ายก็กระโดดกลับตรงนี้
        if (ticker) setSideStep((s) => (s.k >= n ? { k: 0, animate: false } : { k: s.k + 1, animate: true }));
      } else if (count > 1) {
        step(1);
      }
    }, (autoplaySeconds * 1000) / 2);
    return () => clearInterval(t);
    // step ใช้แค่ count (อยู่ใน deps แล้ว)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, n, autoplaySeconds, paused]);

  if (count === 0) return null;

  /*
   * โครงแบบ Shopee: แถบพื้นขาวสุดจอ (ต่อจากเส้นขอบล่างของ header — ไม่มีเส้นบนของตัวเอง) มีเส้นขอบล่าง · ไม่เว้นบน (รูปชิดเส้น header) เว้นล่าง 24 (พี่ต่อ: 32 มากไป 6 น้อยไป 2026-09-15)
   * ข้างในจัดตามคอนเทนเนอร์ [สไลด์ใหญ่ 2 ส่วน | คอลัมน์ภาพขวา 1 ส่วน]
   * ความสูงแถว = ภาพขวา 2:1 สองช่องซ้อนกัน (กว้างคอลัมน์ + 12) · สไลด์ยืดเท่าแถวแล้วครอปตามจุดที่ตั้งไว้ (≈1.9:1)
   * ไม่มีภาพขวา = สไลด์เต็มแถว 8:3 · มือถือ: สไลด์ 16:9 เต็มแถว ภาพขวาอยู่ข้างล่าง
   */
  // will-change: opacity ให้ compositor แยกเลเยอร์ — จางตามการเลื่อนได้ลื่นโดยไม่วาดรูปใหม่ทุกเฟรม
  return (
    <div
      data-hero-content
      className={cn('mx-auto grid max-w-6xl gap-3 px-4 pb-6 will-change-[opacity]', sides.length > 0 && 'md:grid-cols-[2fr_1fr]')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <section
        className={cn('group relative aspect-[16/9] overflow-hidden rounded-lg bg-brand-soft', sides.length === 0 ? 'md:aspect-[8/3]' : 'md:aspect-auto md:h-full')}
        aria-roledescription="carousel"
        aria-label="แบนเนอร์"
      onKeyDown={(e) => {
        if (!loop) return;
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (loop && Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div
        className={cn('flex h-full', track.animate && 'transition-transform duration-700 ease-out')}
        style={{ transform: `translateX(-${(loop ? track.pos : 0) * 100}%)` }}
        aria-live="polite"
        onTransitionEnd={(e) => {
          if (e.target !== e.currentTarget) return;
          if (track.pos > count) setTrack({ pos: 1, animate: false });
          else if (track.pos < 1) setTrack({ pos: count, animate: false });
        }}
      >
        {(loop ? [{ s: slides[count - 1], i: count - 1, clone: true }, ...slides.map((s, i) => ({ s, i, clone: false })), { s: slides[0], i: 0, clone: true }] : slides.map((s, i) => ({ s, i, clone: false }))).map(({ s, i, clone }, k) => {
          // ข้อความ/กราฟิกอยู่ในรูปแล้ว (พี่ต่อ 2026-12-11) — ไม่วาดหัวข้อทับ · จุดครอปมือถือ/คอมแยกกัน (ตั้งในหลังบ้าน)
          const pos = { '--fp': focusPosition(s.focus), '--fpm': focusPosition(s.focusMobile ?? s.focus) } as CSSProperties;
          const body = (
            // ใบแรกคือภาพใหญ่สุดของหน้า (LCP) → ขอโหลดก่อน · webp 2 ขนาดตามจอ (bannerImage — พี่ต่อ 2026-12-13 ไล่ performance)
            // eslint-disable-next-line @next/next/no-img-element
            <img {...bannerImage(s.image, 'slide')} alt={s.title || `โฆษณา ${i + 1}`} style={pos} className="img-bone absolute inset-0 size-full object-cover [object-position:var(--fpm)] md:[object-position:var(--fp)]" loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 && !clone ? 'high' : undefined} draggable={false} />
          );
          const cls = 'relative block h-full w-full shrink-0';
          return (
            // สำเนา = ภาพอย่างเดียวสำหรับช่วงเลื่อนผ่าน ไม่นับเป็นสไลด์ (ไม่มี roledescription · inert กดไม่ได้)
            <div
              key={clone ? `clone-${k}` : s.id}
              role={clone ? undefined : 'group'}
              aria-roledescription={clone ? undefined : 'slide'}
              aria-label={clone ? undefined : `${i + 1} / ${count}`}
              aria-hidden={clone || i !== index}
              inert={clone || undefined}
              className="h-full w-full shrink-0"
            >
              {s.href ? (
                s.href.startsWith('/') ? (
                  <Link href={s.href} className={cls} tabIndex={!clone && i === index ? 0 : -1}>
                    {body}
                  </Link>
                ) : (
                  <a href={s.href} target="_blank" rel="noreferrer" className={cls} tabIndex={!clone && i === index ? 0 : -1}>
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
          <button type="button" onClick={() => step(-1)} aria-label="สไลด์ก่อนหน้า" className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink opacity-0 transition-opacity hover:bg-white group-hover:opacity-100 focus-visible:opacity-100">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="สไลด์ถัดไป" className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink opacity-0 transition-opacity hover:bg-white group-hover:opacity-100 focus-visible:opacity-100">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          {/* ไม่มีจุดบอกตำแหน่ง — บังภาพ (พี่ต่อ 2026-12-13) · เปลี่ยนใบด้วยลูกศร/ปัด/คีย์บอร์ด */}
        </>
      )}
      </section>

      {sides.length > 0 && <SideColumn banners={sides} step={sideStep} setStep={setSideStep} />}
    </div>
  );
}

/**
 * คอลัมน์ภาพขวา (พี่ต่อ 2026-12-11)
 * 1 ภาพ = เต็มคอลัมน์ ครอปตามจุดที่ตั้ง (คอม ≈1:1 · มือถือ 2:1 เต็มแถว) · 2 ภาพ = นิ่ง 2 ช่อง · เกิน 2 = เลื่อนขึ้นทีละช่องวนไปเรื่อย ๆ
 * ความสูงคิดจากความกว้างคอลัมน์ (cqw) — ช่อง 2:1 สูง 50cqw · สองช่อง + gap = 100cqw + 12px เท่ากันทุกกรณี สไลด์ซ้ายจึงสูงเท่าเดิม
 * มือถือ 2 คอลัมน์ = 2 เลน (เลนขวาเริ่มที่ภาพถัดไป) เลื่อนพร้อมกัน · คอมเลนเดียวเห็น 2 ช่อง
 */
type Step = { k: number; animate: boolean };

function SideColumn({ banners, step, setStep }: { banners: HeroSlide[]; step: Step; setStep: React.Dispatch<React.SetStateAction<Step>> }) {
  if (banners.length === 1) {
    return (
      <div className="@container" aria-label="แบนเนอร์เล็ก">
        <SideBanner banner={banners[0]} className="aspect-[2/1] md:aspect-auto md:h-[calc(100cqw+12px)]" />
      </div>
    );
  }
  if (banners.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1" aria-label="แบนเนอร์เล็ก">
        {banners.map((b) => (
          <SideBanner key={b.id} banner={b} className="aspect-[2/1]" />
        ))}
      </div>
    );
  }
  return <SideTicker banners={banners} step={step} setStep={setStep} />;
}

/**
 * เกิน 2 ภาพ: เลื่อนขึ้นทีละช่อง · ต่อท้ายด้วยสำเนา 2 ภาพแรก ถึงท้ายแล้วกระโดดกลับต้นแบบไม่มี transition (ภาพเหมือนกันจึงไม่เห็นรอยต่อ)
 * จังหวะ (step) มาจาก HeroSlider — นาฬิกาเดียวกับสไลด์ใหญ่ หยุดพร้อมกัน · ลดการเคลื่อนไหว = นิ่ง
 */
function SideTicker({ banners, step, setStep }: { banners: HeroSlide[]; step: Step; setStep: React.Dispatch<React.SetStateAction<Step>> }) {
  const n = banners.length;

  useEffect(() => {
    if (step.animate) return;
    // กระโดดกลับแล้ว เปิด transition คืนในเฟรมถัดไป
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setStep((s) => ({ ...s, animate: true }))));
    return () => cancelAnimationFrame(r);
  }, [step.animate, setStep]);

  const lane = (offset: number) => {
    const list = [...banners.slice(offset), ...banners.slice(0, offset)];
    return [...list, list[0], list[1]];
  };
  const track = (offset: number) => (
    <div
      className={cn('flex flex-col gap-3', step.animate && 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]')}
      style={{ transform: `translateY(calc(${step.k} * (-50cqw - 12px)))` }}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && step.k >= n) setStep({ k: 0, animate: false });
      }}
    >
      {lane(offset).map((b, i) => (
        <SideBanner key={`${b.id}-${i}`} banner={b} className="aspect-[2/1] shrink-0" hidden={!isShown(i, step.k, offset)} />
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-1" aria-label="แบนเนอร์เล็ก">
      <div className="@container">
        <div className="h-[50cqw] overflow-hidden rounded-lg md:h-[calc(100cqw+12px)]">{track(0)}</div>
      </div>
      <div className="@container md:hidden">
        <div className="h-[50cqw] overflow-hidden rounded-lg">{track(1)}</div>
      </div>
    </div>
  );
}

/** ช่องที่อยู่ในกรอบตอนนี้ (เลนคอมเห็น 2 ช่อง เลนมือถือเห็น 1) — ที่เหลือออกจาก tab order/ตัวอ่านหน้าจอ */
function isShown(i: number, k: number, offset: number) {
  return offset === 0 ? i === k || i === k + 1 : i === k;
}

/** ภาพขวา 1 ช่อง — คลิกได้ทั้งภาพ ครอปตามจุดที่ตั้งในหลังบ้าน */
function SideBanner({ banner: b, className, hidden }: { banner: HeroSlide; className?: string; hidden?: boolean }) {
  const body = (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...bannerImage(b.image, 'side')} alt={b.title || 'โฆษณา'} style={{ objectPosition: focusPosition(b.focus) }} className="img-bone absolute inset-0 size-full object-cover transition-transform duration-500 group-hover/side:scale-105" draggable={false} />
  );
  const cls = cn('group/side relative block overflow-hidden rounded-lg bg-brand-soft', className);
  const a11y = hidden ? { 'aria-hidden': true, tabIndex: -1 } : {};
  if (!b.href) return <div className={cls} {...a11y}>{body}</div>;
  return b.href.startsWith('/') ? (
    <Link href={b.href} className={cls} {...a11y}>
      {body}
    </Link>
  ) : (
    <a href={b.href} target="_blank" rel="noreferrer" className={cls} {...a11y}>
      {body}
    </a>
  );
}
