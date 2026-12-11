'use client';

import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { GripVertical } from 'lucide-react';

/**
 * ลากจัดลำดับ (หมวดหมู่ · สติกเกอร์ · สไลด์หน้าแรก) — แทนช่องกรอกเลขลำดับ (พี่ต่อสั่ง 2026-12-09)
 * แถวมาจาก server เป็น node พร้อม `data-sort-row` · จับลากได้เฉพาะที่ด้าม `DragHandle` (ด้ามเท่านั้นที่ touch-action: none
 * ส่วนอื่นของแถวเลื่อนจอได้ตามปกติ — ห้ามแย่งการเลื่อนแนวตั้ง) · ปล่อยแล้วบันทึกทันทีผ่าน server action · คีย์บอร์ด ↑↓ บนด้ามก็ได้
 */
type Ctx = { indexOf: (id: string) => number; startDrag: (id: string, e: React.PointerEvent<HTMLElement>) => void; step: (id: string, delta: number) => void };
const SortCtx = createContext<Ctx | null>(null);

type Tag = 'tbody' | 'ul' | 'div';

export function Sortable({
  items,
  onReorder,
  as = 'div',
  className,
  header,
  footer,
}: {
  items: { id: string; node: ReactNode }[];
  /** server action รับ id ตามลำดับใหม่ (เฉพาะที่แสดงอยู่) */
  onReorder: (ids: string[]) => Promise<void>;
  as?: Tag;
  className?: string;
  /** แถวต่อท้ายที่ลากไม่ได้ (เช่น ป๊อปอัปในรายการหน้าแรก) */
  /** แถวคงที่ก่อนรายการที่ลากได้ (เช่น ค่าตั้งต้นลำดับ 0) — อยู่ในกล่องเดียวกัน เส้นคั่นแถวจึงต่อกัน */
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const key = items.map((i) => i.id).join('|');
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  // server ส่งรายการใหม่มา (บันทึกเสร็จ/เพิ่ม/ลบ) → ใช้ตามนั้น (ปรับ state ตอน render ตามแบบที่ React แนะนำ ไม่ใช้ effect)
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setOrder(key ? key.split('|') : []);
  }
  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);
  const nodes = new Map(items.map((i) => [i.id, i.node]));
  const boxRef = useRef<HTMLElement>(null);
  const [, start] = useTransition();

  // FLIP: แถวที่ถูกเบียดเลื่อนไปที่ใหม่แบบนุ่ม ๆ แทนการกระโดด
  const before = useRef<Map<string, number> | null>(null);
  const rows = () => Array.from(boxRef.current?.querySelectorAll<HTMLElement>('[data-sort-row]') ?? []);
  const snapshot = () => {
    before.current = new Map(rows().map((el) => [el.dataset.sortRow!, el.getBoundingClientRect().top]));
  };
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = null;
    if (!prev || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const el of rows()) {
      const was = prev.get(el.dataset.sortRow!);
      const dy = was === undefined ? 0 : was - el.getBoundingClientRect().top;
      if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: 160, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' });
    }
  }, [order]);

  const save = (next: string[], prev: string[]) => {
    if (next.join('|') === prev.join('|')) return;
    start(async () => {
      try {
        await onReorder(next);
      } catch {
        setOrder(prev); // บันทึกไม่สำเร็จ → คืนลำดับเดิม ไม่ให้หน้าจอโกหก
      }
    });
  };

  const moveTo = (id: string, to: number) => {
    const cur = orderRef.current;
    const from = cur.indexOf(id);
    if (from < 0 || to === from || to < 0 || to >= cur.length) return cur;
    const next = [...cur];
    next.splice(from, 1);
    next.splice(to, 0, id);
    snapshot();
    orderRef.current = next;
    setOrder(next);
    return next;
  };

  const ctx: Ctx = {
    indexOf: (id) => order.indexOf(id),
    step: (id, delta) => {
      const prev = orderRef.current;
      save(moveTo(id, prev.indexOf(id) + delta), prev);
    },
    startDrag: (id, e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      // ฟังที่ window ไม่ใช้ pointer capture: ตอนแถวสลับที่ React ย้าย DOM ของด้าม ทำให้ capture หลุด แล้วไม่ได้รับ pointerup
      const pid = e.pointerId;
      const prev = orderRef.current;
      const row = () => rows().find((el) => el.dataset.sortRow === id);
      row()?.setAttribute('data-dragging', '');
      document.documentElement.classList.add('is-sorting');
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        // ตำแหน่งใหม่ = จำนวนแถวอื่นที่จุดกึ่งกลางอยู่เหนือนิ้ว/เมาส์
        const others = rows().filter((el) => el.dataset.sortRow !== id);
        const to = others.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.top + r.height / 2 < ev.clientY;
        }).length;
        moveTo(id, to);
      };
      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        row()?.removeAttribute('data-dragging');
        document.documentElement.classList.remove('is-sorting');
        save(orderRef.current, prev);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
  };

  const Box = as as 'div';
  return (
    <SortCtx.Provider value={ctx}>
      <Box ref={boxRef as React.Ref<HTMLDivElement>} className={className}>
        {header}
        {order.map((id) => (nodes.has(id) ? <Fragment key={id}>{nodes.get(id)}</Fragment> : null))}
        {footer}
      </Box>
    </SortCtx.Provider>
  );
}

/** ด้ามจับ + เลขลำดับ (นับใหม่ทันทีตอนลาก) — ต้องอยู่ในแถวของ Sortable */
/** เลขลำดับที่นับใหม่ทันทีตอนลาก — ใช้เมื่อแยกด้ามจับออกไปคอลัมน์ของตัวเอง (ตารางหมวดหมู่/สติกเกอร์ · พี่ต่อ 2026-12-10) */
export function SortNumber({ id }: { id: string }) {
  const ctx = useContext(SortCtx);
  if (!ctx) return null;
  return <span className="text-sm font-medium text-muted tabular-nums">{ctx.indexOf(id) + 1}</span>;
}

/** number=false: ด้ามจับล้วน (เลขแสดงแยกด้วย SortNumber) · ค่าเริ่มต้นแสดงเลขต่อท้ายด้าม (รายการที่ไม่มีคอลัมน์ เช่น สไลด์หน้าแรก) */
export function DragHandle({ id, label, number = true }: { id: string; label: string; number?: boolean }) {
  const ctx = useContext(SortCtx);
  if (!ctx) return null;
  const n = ctx.indexOf(id) + 1;
  return (
    <button
      type="button"
      onPointerDown={(e) => ctx.startDrag(id, e)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          ctx.step(id, e.key === 'ArrowUp' ? -1 : 1);
        }
      }}
      aria-label={`ลำดับ ${n}: ${label} — ลากหรือกดลูกศรขึ้นลงเพื่อย้าย`}
      className={`flex h-9 cursor-grab touch-none items-center gap-1 rounded-md text-muted ${number ? 'pr-2 pl-1' : 'px-1.5'} transition-colors select-none hover:bg-surface-alt hover:text-ink active:cursor-grabbing`}
    >
      <GripVertical className="size-4" aria-hidden />
      {number && <span className="min-w-4 text-sm font-medium tabular-nums">{n}</span>}
    </button>
  );
}
