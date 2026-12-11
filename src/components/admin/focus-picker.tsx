'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Move } from 'lucide-react';
import type { FocusPoint } from '@/lib/types';
import { cn } from '@/lib/cn';

type Field = 'focus' | 'focusMobile';
interface Frame {
  label: string;
  /** กว้าง ÷ สูง ของช่องจริงบนหน้าเว็บ */
  ratio: number;
  ratioText: string;
  field: Field;
}

/*
 * สัดส่วนช่องจริง (คอนเทนเนอร์ 1200 · gap 12): สไลด์ 2 ส่วน : ภาพขวา 1 ส่วน · ภาพขวา 2:1 สองช่องซ้อน = ความสูงแถว
 * จอ 1280: สไลด์ ≈ 771×397 (1.94:1) · ภาพขวาภาพเดียว ≈ 385×397 (0.97:1) — แก้ layout ใน hero-slider ต้องแก้ตรงนี้ด้วย
 */
export type FocusSlot = 'main' | 'side' | 'default';

const FRAMES: Record<FocusSlot, Frame[]> = {
  main: [
    { label: 'คอม · มีภาพขวา', ratio: 1.94, ratioText: '≈1.9:1', field: 'focus' },
    { label: 'คอม · ไม่มีภาพขวา', ratio: 8 / 3, ratioText: '8:3', field: 'focus' },
    { label: 'มือถือ', ratio: 16 / 9, ratioText: '16:9', field: 'focusMobile' },
  ],
  side: [
    { label: 'คอม · 2 ภาพขึ้นไป', ratio: 2, ratioText: '2:1', field: 'focus' },
    { label: 'คอม · ภาพเดียว', ratio: 0.97, ratioText: '≈1:1', field: 'focus' },
    { label: 'มือถือ', ratio: 2, ratioText: '2:1', field: 'focus' },
  ],
  // ค่าตั้งต้นแสดงเต็มแถวเสมอ (ไม่มีภาพขวา)
  default: [
    { label: 'คอม · เต็มแถว', ratio: 8 / 3, ratioText: '8:3', field: 'focus' },
    { label: 'มือถือ', ratio: 16 / 9, ratioText: '16:9', field: 'focusMobile' },
  ],
};

export const SLIDE_SIZE_GUIDE: Record<FocusSlot, string> = {
  main: 'แนะนำ 1600×800 (2:1) · คอมมีภาพขวาแสดง ≈1.9:1 (ตัดซ้ายขวานิดเดียว) · คอมไม่มีภาพขวา 8:3 (เหลือ 1600×600 ตัดบนล่าง) · มือถือ 16:9 (เหลือ 1422×800 ตัดซ้ายขวา) — ของสำคัญไว้ในกรอบกลาง 1422×600 จะเห็นครบทุกจอ',
  default: 'แนะนำ 1600×800 (2:1) · แสดงเต็มแถวเสมอ: คอม 8:3 (เหลือ 1600×600 ตัดบนล่าง) · มือถือ 16:9 (เหลือ 1422×800 ตัดซ้ายขวา) — ของสำคัญไว้ในกรอบกลาง 1422×600',
  side: 'แนะนำ 800×400 (2:1) · 2 ภาพแสดงเต็มภาพ (เกิน 2 ภาพเลื่อนขึ้นวน) · ภาพเดียวบนคอมแสดง ≈1:1 (เหลือกลาง ≈390×400) · มือถือ 2:1',
};

const CENTER: FocusPoint = { x: 50, y: 50 };
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;

/**
 * เลือกส่วนของรูปที่ให้เห็นตอนถูกครอป (พี่ต่อ 2026-12-11) — ทุกช่องที่รูปนี้ไปแสดง: รูปเต็มใบ + กรอบที่ลากได้พร้อมเส้นไกด์
 * เก็บเป็น object-position % (ช่องที่ครอปซ้ายขวาใช้ x · ครอปบนล่างใช้ y) · สไลด์ใหญ่มือถือแยกจุดเพราะครอปข้างมากกว่า
 * ส่งค่าผ่านช่องซ่อน focusX/focusY/focusMobileX/focusMobileY ในฟอร์มเดียวกัน
 */
export function FocusPicker({ image, slot, focus: f0, focusMobile: m0 }: { image: string | null; slot: FocusSlot; focus?: FocusPoint; focusMobile?: FocusPoint }) {
  const [focus, setFocus] = useState<Record<Field, FocusPoint>>({ focus: f0 ?? CENTER, focusMobile: m0 ?? f0 ?? CENTER });
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!image) return;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = image;
    return () => {
      alive = false;
    };
  }, [image]);

  const frames = FRAMES[slot];
  return (
    <div className="grid gap-2">
      <input type="hidden" name="focusX" value={focus.focus.x} />
      <input type="hidden" name="focusY" value={focus.focus.y} />
      {slot !== 'side' && (
        <>
          <input type="hidden" name="focusMobileX" value={focus.focusMobile.x} />
          <input type="hidden" name="focusMobileY" value={focus.focusMobile.y} />
        </>
      )}
      {!image ? (
        <p className="rounded-md border border-dashed border-line px-4 py-6 text-center text-sm text-muted">อัปโหลดรูปแล้วเลือกส่วนที่แสดงในแต่ละจอได้ที่นี่</p>
      ) : (
        <div className={cn('grid items-start gap-3', frames.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
          {frames.map((fr) => (
            <FocusFrame
              key={fr.label}
              frame={fr}
              image={image}
              natural={natural && natural.w > 0 && natural.h > 0 && image ? natural : null}
              value={focus[fr.field]}
              onChange={(p) => setFocus((s) => ({ ...s, [fr.field]: p }))}
            />
          ))}
        </div>
      )}
      {image && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <Move className="size-3.5" aria-hidden />
            ลากกรอบสีขาวเพื่อเลือกส่วนที่แสดง (ส่วนมืด = ถูกตัด){slot === 'main' ? ' · จอคอมสองแบบใช้จุดเดียวกัน มือถือเลือกแยก' : slot === 'default' ? ' · คอมกับมือถือเลือกแยกกัน' : ' · ทุกจอใช้จุดเดียวกัน'}
          </span>
          <button type="button" className="text-aqua-deep hover:underline" onClick={() => setFocus({ focus: CENTER, focusMobile: CENTER })}>
            กลับกลางภาพ
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * กรอบเดียว = รูปทั้งใบ (ส่วนที่ถูกตัดจางลง) + กรอบส่วนที่แสดงพร้อมเส้นไกด์แบ่ง 3 ส่วน (พี่ต่อ 2026-12-11 ขอเส้นไกด์)
 * ลากกรอบไปบนรูป (หรือลูกศรคีย์บอร์ดทีละ 5%) · ช่องที่สัดส่วนเท่ารูป = กรอบเต็มใบ ไม่ต้องเลื่อน
 */
function FocusFrame({ frame, image, natural, value, onChange }: { frame: Frame; image: string; natural: { w: number; h: number } | null; value: FocusPoint; onChange: (p: FocusPoint) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; start: FocusPoint } | null>(null);

  const r = natural ? natural.w / natural.h : frame.ratio;
  // ขนาดกรอบเทียบรูป (0–1) · รูปกว้างกว่าช่อง = ตัดซ้ายขวา · สูงกว่า = ตัดบนล่าง
  const win = r > frame.ratio ? { w: frame.ratio / r, h: 1 } : { w: 1, h: r / frame.ratio };
  const axis = win.w < 0.995 ? 'x' : win.h < 0.995 ? 'y' : null;
  // object-position p% = ขอบกรอบอยู่ที่ p% ของส่วนที่เหลือ
  const left = (1 - win.w) * (value.x / 100);
  const top = (1 - win.h) * (value.y / 100);

  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = box.current;
    if (!d || !el) return;
    const spanX = el.clientWidth * (1 - win.w);
    const spanY = el.clientHeight * (1 - win.h);
    // ลากกรอบไปขวา = เห็นทางขวามากขึ้น = x เพิ่ม
    onChange({ x: spanX > 0.5 ? clamp(d.start.x + ((e.clientX - d.x) / spanX) * 100) : d.start.x, y: spanY > 0.5 ? clamp(d.start.y + ((e.clientY - d.y) / spanY) * 100) : d.start.y });
  };
  const pct = (n: number) => `${n * 100}%`;

  return (
    <figure className="min-w-0">
      <div
        ref={box}
        role="slider"
        tabIndex={axis ? 0 : -1}
        aria-label={`ส่วนที่แสดง ${frame.label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={axis === 'y' ? value.y : value.x}
        style={{ aspectRatio: r }}
        className="relative touch-none overflow-hidden rounded-md border border-line bg-surface-alt select-none focus-visible:outline-2 focus-visible:outline-aqua"
        onPointerDown={(e) => {
          if (!axis) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, start: value };
        }}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          const k = { ArrowLeft: { x: -5, y: 0 }, ArrowRight: { x: 5, y: 0 }, ArrowUp: { x: 0, y: -5 }, ArrowDown: { x: 0, y: 5 } }[e.key];
          if (!k) return;
          e.preventDefault();
          onChange({ x: clamp(value.x + k.x), y: clamp(value.y + k.y) });
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" />
        {/* กรอบส่วนที่แสดง: เงานอกกรอบทำให้ส่วนที่ถูกตัดมืดลง · เส้นไกด์แบ่ง 3 ส่วน + เส้นกึ่งกลาง */}
        <div
          className={cn('absolute rounded-[3px] border-2 border-white shadow-[0_0_0_999px_rgb(29_59_65/0.55)]', axis && 'cursor-grab active:cursor-grabbing')}
          style={{ left: pct(left), top: pct(top), width: pct(win.w), height: pct(win.h) }}
        >
          <i aria-hidden className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-dashed border-white/80" />
          <i aria-hidden className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-dashed border-white/80" />
          <i aria-hidden className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-white/80" />
          <i aria-hidden className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-white/80" />
          <i aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 size-3 -translate-1/2 rounded-full border-2 border-white" />
        </div>
      </div>
      <figcaption className="mt-1 flex justify-between gap-2 text-xs">
        <span className="truncate font-medium">{frame.label}</span>
        <span className="shrink-0 text-muted">
          {frame.ratioText}
          {natural && (axis === 'x' ? ' · ลากซ้าย-ขวา' : axis === 'y' ? ' · ลากขึ้น-ลง' : ' · เห็นเต็มภาพ')}
        </span>
      </figcaption>
    </figure>
  );
}
