'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tab = { key: string; label: string; content: ReactNode };

/**
 * แท็บใต้รูปสินค้า: รายละเอียด · รีวิว (พี่ต่อ 2026-12-10)
 * เนื้อหาทุกแท็บ render จาก server ไว้แล้ว แท็บที่ไม่ได้เลือกแค่ `hidden` — สลับไม่ต้องรอโหลด และค้นในหน้าเจอ
 */
export function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const [current, setCurrent] = useState(tabs[0]?.key);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // ลูกศรซ้าย/ขวา Home/End ตามแบบ tablist มาตรฐาน
  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = tabs.length - 1;
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : null;
    if (next === null) return;
    e.preventDefault();
    setCurrent(tabs[next].key);
    refs.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="ข้อมูลสินค้า" className="flex gap-6 border-b border-line">
        {tabs.map((t, i) => {
          const on = t.key === current;
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.key}`}
              aria-controls={`${id}-panel-${t.key}`}
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setCurrent(t.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              // เส้นใต้ aqua 3px ทับเส้นขอบล่าง แบบเมนู header ที่เลือก
              className={cn(
                'relative -mb-px h-11 font-medium transition-colors',
                on ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-aqua' : 'text-muted hover:text-aqua-deep',
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={`${id}-panel-${t.key}`} aria-labelledby={`${id}-tab-${t.key}`} hidden={t.key !== current} className="pt-4">
          {t.content}
        </div>
      ))}
    </div>
  );
}
