'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * แถวเลื่อนแนวนอน (หมวดหมู่บนมือถือ · โปรโมชันหน้าแรก) พร้อมสัญญาณว่าเลื่อนได้:
 *  · จุดบอกหน้าใต้แถว · ปุ่มซ้าย/ขวาบนจอที่มีเมาส์ (โผล่ตอนชี้) · ไม่มีขอบไล่จาง (พี่ต่อไม่เอา)
 *  · scroll-snap ทีละหน้า (snap-x mandatory) · ปัดนิ้ว/ทัชแพดได้ตามปกติ
 * ผู้เรียกจัด layout ของลูกเอง (grid/flex) — ตัวนี้แค่ครอบให้เลื่อน + วัดหน้า
 */
/** การ์ดในแถวที่ต้องมีขอบโค้งตอนจมใต้ header — การ์ดสินค้า/โปร (.card-cap-wrap) และการ์ดที่ใส่ data-cap เอง (หมวดหมู่) */
const CARD = '.card-cap-wrap, [data-cap]';

/**
 * ขอบโค้งของการ์ดในแถวเลื่อนข้าง (พี่ต่อ 2026-12-11: หน้าแรกการ์ดจมใต้ header แล้วขอบขาด ทุกจอ)
 * sticky ใช้ในกล่อง overflow-x ไม่ได้ (กล่องกลายเป็นตัวเลื่อน แถบไปติดขอบกล่องแทนจอ) → วาง "เงาการ์ด" ในชั้นนอกกล่องเลื่อน
 * ตำแหน่ง/ขนาดเท่าการ์ดจริง แต่ละเงามี `.card-cap` ของ globals.css — แนวตั้งยังเป็น sticky ของเบราว์เซอร์ล้วน (ไม่กระตุกตอนเลื่อนหน้า)
 * แนวนอนตั้ง left ตาม scrollLeft หลังปัดแถวเสร็จ (ระหว่างปัดซ่อนเงา) · ชั้นนี้ตัดขอบข้างด้วย overflow-x: clip (ไม่ใช่ตัวเลื่อน sticky จึงยังยึดจอ)
 * ย่อมุมช่วงท้าย: CardCapRadius ตั้งค่าที่เงาแล้วส่งต่อให้การ์ดจริงผ่าน `capTwin`
 */
function useGhostCaps(scroller: React.RefObject<HTMLDivElement | null>, box: React.RefObject<HTMLDivElement | null>, layer: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = scroller.current;
    const outer = box.current;
    const inner = layer.current;
    if (!el || !outer || !inner) return;
    const ghosts = new Map<HTMLElement, HTMLElement>();
    const waiting = new Set<HTMLElement>();
    let raf = 0;
    // เลื่อนเงาตามแถวด้วย left ห้ามใช้ transform/scroll-driven animation (พี่ต่อ 2026-12-30 iPhone: ขอบบนการ์ดโปรมา ๆ หาย ๆ ตอนเลื่อนหน้า
    // + ขอบบนการ์ดสินค้าในหมวดเดียวกันหนาผิดปกติ — Safari แยกชั้น transform ไปวาดเอง sticky ข้างในเลยเลื่อนไม่ตรงกับการ์ด)
    // ระหว่างปัดแถวซ่อนเงาไว้ (JS ตามนิ้วช้ากว่า 1 เฟรม เงาจะเหลื่อมขอบการ์ด) · เงามีไว้แค่ตอนการ์ดจมใต้ header ขอบของการ์ดเองยังอยู่
    // ซ่อนเฉพาะเมื่อแถวเลื่อนจริง — iPhone ลากขึ้นลงบนแถวแล้วมี scroll event ทั้งที่ scrollLeft ไม่เปลี่ยน เงาเลยหายวูบตอนเลื่อนหน้า (พี่ต่อ 2026-12-30)
    let settle = 0;
    let settled = el.scrollLeft;
    const slide = () => {
      inner.style.left = `${-el.scrollLeft}px`;
    };
    const show = () => {
      clearTimeout(settle);
      settled = el.scrollLeft;
      layout();
      inner.style.visibility = '';
    };
    const swipe = () => {
      if (Math.abs(el.scrollLeft - settled) < 1) return;
      inner.style.visibility = 'hidden';
      clearTimeout(settle);
      settle = window.setTimeout(show, 150);
    };
    const layout = () => {
      raf = 0;
      Object.assign(outer.style, { left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px` });
      const base = el.getBoundingClientRect();
      // ชั้นเงาไม่ตัดขอบ (ไม่มี overflow clip — ดูที่ capBox) เงาของการ์ดที่พ้นขอบแถวจึงต้องซ่อนเอง ไม่งั้นหน้ากว้างเกินจอ
      const inView = (r: DOMRect) => r.left >= base.left - 0.5 && r.right <= base.right + 0.5;
      const cards = new Set(el.querySelectorAll<HTMLElement>(CARD));
      for (const [card, ghost] of ghosts)
        if (!cards.has(card)) {
          ghost.remove();
          ghosts.delete(card);
        }
      for (const card of cards) {
        let ghost = ghosts.get(card);
        if (!ghost) {
          ghost = document.createElement('div');
          ghost.className = 'card-cap-wrap absolute';
          ghost.innerHTML = '<i class="card-cap"></i>';
          (ghost as HTMLElement & { capTwin?: HTMLElement }).capTwin = card;
          inner.append(ghost);
          ghosts.set(card, ghost);
          ro.observe(card);
        }
        // การ์ดกำลังทยอยขึ้น (reveal: เลื่อนขึ้น 10px + จาง) — ตำแหน่งยังไม่ใช่ที่จริง และการ์ดยังใสอยู่ เงาจะโผล่เป็นเส้นโค้งเกิน
        // ซ่อนเงาไว้ วัดใหม่ตอนจบ (พี่ต่อ 2026-12-11 เห็นเส้นโค้งเกินบนมือถือ/แท็บเล็ต)
        const moving = card.getAnimations();
        if (moving.length) {
          ghost.style.visibility = 'hidden';
          if (!waiting.has(card)) {
            waiting.add(card);
            Promise.allSettled(moving.map((a) => a.finished)).then(() => {
              waiting.delete(card);
              later();
            });
          }
          continue;
        }
        const r = card.getBoundingClientRect();
        // จางเท่าการ์ด (โปรที่ยังไม่เริ่ม opacity-80)
        Object.assign(ghost.style, { display: inView(r) ? '' : 'none', visibility: '', opacity: getComputedStyle(card).opacity, left: `${r.left - base.left + el.scrollLeft}px`, top: `${r.top - base.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      }
      slide();
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(layout);
    };
    const ro = new ResizeObserver(later);
    ro.observe(el);
    // การ์ดเปลี่ยน (โครง → ของจริง) ก็วางเงาใหม่
    const mo = new MutationObserver(later);
    mo.observe(el, { childList: true, subtree: true });
    // hover การ์ดจริง → เส้นขอบโค้งเปลี่ยนสีตาม (globals `.card-cap-wrap[data-hover]`)
    // นิ้วแตะไม่นับ: การ์ดไม่มีสถานะ hover บนจอสัมผัส (globals `@media (hover: hover)`) — เดิมเงาเปลี่ยนสีแวบแล้วไม่ตรงกับการ์ด
    const hover = (e: PointerEvent, on: boolean) => {
      if (e.pointerType === 'touch') return;
      const card = (e.target as HTMLElement).closest<HTMLElement>(CARD);
      const ghost = card && ghosts.get(card);
      if (ghost) ghost.toggleAttribute('data-hover', on);
    };
    const over = (e: PointerEvent) => hover(e, true);
    const out = (e: PointerEvent) => hover(e, false);
    el.addEventListener('scroll', swipe, { passive: true });
    el.addEventListener('scrollend', show);
    el.addEventListener('pointerover', over);
    el.addEventListener('pointerout', out);
    window.addEventListener('resize', later);
    later();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      clearTimeout(settle);
      el.removeEventListener('scroll', swipe);
      el.removeEventListener('scrollend', show);
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerout', out);
      window.removeEventListener('resize', later);
      for (const ghost of ghosts.values()) ghost.remove();
    };
  }, [scroller, box, layer]);
}

/** ระยะเลื่อนต่อหน้า = ความกว้างเนื้อหา (ไม่รวม padding) + gap — ช่องในกริดคิด % จากความกว้างเนื้อหา */
function pageStep(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  const step = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + (parseFloat(cs.columnGap) || 0);
  return step > 0 ? step : el.clientWidth || 1;
}

export function HScroller({ children, className, gridClassName, ariaLabel, activeDot = 'bg-sea', pages: hint }: { children: React.ReactNode; className?: string; /** จำนวนหน้าต่อจอที่ server รู้อยู่แล้ว (`pageCounts`) — จุดบอกหน้าขึ้นตั้งแต่ HTML แรก ไม่โผล่ทีหลังแล้วดันเนื้อหาลง */ pages?: { m: number; s: number; l: number }; /** สีจุดหน้าปัจจุบัน — การ์ดที่มีสีของตัวเอง (Flash Sale) ส่งมาเอง */ activeDot?: string; /** class ของกริดข้างใน — ตัว scroll container เป็น grid เอง (ให้ % ของคอลัมน์อิงความกว้างช่อง และ Chrome นับ padding ท้ายให้เลื่อนสุดหน้าได้) */ gridClassName: string; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const capBox = useRef<HTMLDivElement>(null);
  const capLayer = useRef<HTMLDivElement>(null);
  useGhostCaps(ref, capBox, capLayer);
  const [pages, setPages] = useState(1);
  // ก่อน JS วัดครั้งแรก ใช้จำนวนหน้าจาก server (CSS เลือกตามจอ) · วัดแล้วใช้ค่าจริง
  const [measured, setMeasured] = useState(false);
  const [page, setPage] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const w = el.clientWidth || 1;
      const total = el.scrollWidth;
      const step = pageStep(el);
      // นับจากความกว้างเนื้อหา + gap ต่อหน้า (เดิมหารด้วย clientWidth ที่รวม padding — ขาดไป 4px ได้หน้าเกินมา 1 จุด พี่ต่อ 2026-12-14)
      // มีของล้นแม้ไม่ถึงหน้าเต็มก็นับเป็นอีกหน้า (4 ใบที่ 3 ใบ/หน้า = 2 หน้า)
      // ของเต็ม P หน้า: scrollWidth = (P − 1) × step + clientWidth
      const n = Math.max(1, Math.ceil((total - w - 1) / step) + 1);
      setPages(n);
      setMeasured(true);
      // หน้าปัจจุบัน: เลื่อนสุดขวาแล้วถือเป็นหน้าสุดท้าย (หน้าท้ายมักไม่เต็มความกว้าง)
      setPage(el.scrollLeft + w >= total - 1 ? n - 1 : Math.min(n - 1, Math.round(el.scrollLeft / step)));
      setAtStart(el.scrollLeft <= 1);
      setAtEnd(el.scrollLeft + w >= total - 1);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    schedule();
    el.addEventListener('scroll', schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', schedule);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * pageStep(el), behavior: 'smooth' });
  };
  const scrollable = pages > 1;
  const dotClass = (active: boolean) => cn('h-1.5 rounded-full transition-all', active ? cn('w-5', activeDot) : 'w-1.5 bg-line hover:bg-muted');
  // ซ่อนตามจอที่มีหน้าไม่ถึง (จุดเกินจำนวนหน้า / ทั้งแถวเมื่อหน้าเดียว)
  const hideFrom = (h: { m: number; s: number; l: number }, need: number) => cn(h.m < need && 'max-sm:hidden', h.s < need && 'sm:max-lg:hidden', h.l < need && 'lg:hidden');

  return (
    <div className={cn('group/hs relative', className)}>
      {/* scroll-padding = padding เดียวกัน ไม่งั้น snap ดึงการ์ดแรกไปซ่อนใต้ padding ซ้าย */}
      {/* overflow-y-hidden: เนื้อหาสูงเกินกล่องเศษพิกเซล (ปัดความสูงการ์ด) แล้ว overflow-x-auto ทำให้เลื่อนแนวตั้งในแถวได้ 1px (พี่ต่อเจอใน Flash Sale 2026-12-11) — แถวนี้เลื่อนข้างอย่างเดียว */}
      <div ref={ref} className={cn('scrollbar-none overscroll-x-none -mx-4 snap-x snap-mandatory scroll-pl-4 overflow-x-auto overflow-y-hidden px-4 sm:-mx-1 sm:scroll-pl-1 sm:px-1', gridClassName)} role="region" aria-label={ariaLabel}>
        {children}
      </div>
      {/* เงาการ์ดสำหรับขอบโค้งตอนจมใต้ header (useGhostCaps) — ไม่รับคลิก
          ห้ามใส่ overflow (clip/hidden) ที่ชั้นนี้หรือชั้นใน: Safari บน iPhone ย้าย sticky ที่มีกล่องตัดขอบคั่นกับจอบน main thread
          ตอนเลื่อนเส้นขอบบนจึงกระตุก/กะพริบ (พี่ต่อ 2026-12-30 — การ์ดหน้ารายการสินค้าไม่มีกล่องตัดขอบคั่น เลยนิ่ง) */}
      <div ref={capBox} aria-hidden className="pointer-events-none absolute z-[3]">
        <div ref={capLayer} className="relative h-full" />
      </div>
      {/* จุดจาก server ก่อนวัด — ปุ่มลูกศรยังรอ JS (ลอยทับ ไม่กินที่) */}
      {!measured && hint && Math.max(hint.m, hint.s, hint.l) > 1 && (
        <div className={cn('mt-3 flex justify-center gap-1.5', hideFrom(hint, 2))} aria-hidden>
          {Array.from({ length: Math.max(hint.m, hint.s, hint.l) }, (_, i) => (
            <span key={i} className={cn(dotClass(i === 0), hideFrom(hint, i + 1))} />
          ))}
        </div>
      )}
      {/* ไม่มีขอบไล่จาง — พี่ต่อ: จุดด้านล่างก็บอกอยู่แล้วว่าเลื่อนได้ ขอบให้แสดงปกติ */}
      {measured && scrollable && (
        <>
          <button type="button" onClick={() => go(-1)} disabled={atStart} aria-label="เลื่อนไปซ้าย" className="absolute top-1/2 -left-3 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink opacity-0 shadow border border-line transition-opacity group-hover/hs:opacity-100 disabled:opacity-0! sm:flex">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)} disabled={atEnd} aria-label="เลื่อนไปขวา" className="absolute top-1/2 -right-3 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink opacity-0 shadow border border-line transition-opacity group-hover/hs:opacity-100 disabled:opacity-0! sm:flex">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label={`${ariaLabel} หน้า`}>
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === page}
                aria-label={`หน้า ${i + 1}`}
                onClick={() => ref.current?.scrollTo({ left: i * pageStep(ref.current), behavior: 'smooth' })}
                className={dotClass(i === page)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
