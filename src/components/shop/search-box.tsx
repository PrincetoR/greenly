'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { LoaderCircle, Search, X } from 'lucide-react';
import { handOverKeyboard } from './search-keyboard';

/**
 * ช่องค้นหาทั้งเว็บ (หน้า /search — พี่ต่อสั่ง 2026-09-15): text box เปล่า ๆ โฟกัสทันที พิมพ์แล้วผลขึ้นเอง (หน่วง 300ms → ?q= ให้ server render ผล)
 * ไม่มีปุ่มย้อนกลับ — นำทางด้วยแถบเมนูล่าง (พี่ต่อสั่ง) · กากบาทล้างคำค้น
 */
export function SearchBox({ q }: { q: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [term, setTerm] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const go = (value: string) => {
    const v = value.trim();
    start(() => router.replace(v ? `/search?q=${encodeURIComponent(v)}` : '/search', { scroll: false }));
  };
  const onType = (value: string) => {
    setTerm(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => go(value), 300);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  // ไม่ใช้ autoFocus: มันโฟกัสก่อนรับค่าจากช่องล่องหน แป้นที่กดช่วงนั้นจะสลับลำดับกับที่พิมพ์ไว้
  const carried = useRef('');
  useEffect(() => {
    // เก็บใน ref เพราะ dev เรียก effect ซ้ำ รอบสองช่องล่องหนถูกลบไปแล้ว
    carried.current = handOverKeyboard(input.current) || carried.current;
    const typed = carried.current;
    if (!typed) return;
    // สั่งค้นตรงนี้ด้วย — timer ของ onChange ถูกล้างตอน dev เรียก effect ซ้ำ
    const t = setTimeout(() => go(typed), 300);
    return () => clearTimeout(t);
    // ทำครั้งเดียวตอนเปิดหน้า
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          ref={input}
          type="search"
          value={term}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (timer.current) clearTimeout(timer.current);
              go(term);
            }
          }}
          placeholder="ค้นหาสินค้าและโปรโมชัน"
          aria-label="ค้นหาทั้งเว็บ"
          autoComplete="off"
          className="h-12 pr-10! pl-10! text-base [&::-webkit-search-cancel-button]:hidden"
        />
        {term && (
          <button
            type="button"
            onClick={() => {
              setTerm('');
              if (timer.current) clearTimeout(timer.current);
              go('');
            }}
            aria-label="ล้างคำค้น"
            className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {/* เน็ตช้าผลมาช้าเป็นวินาที ต้องบอกว่ากำลังทำงาน */}
      {pending && term.trim() && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          กำลังค้นหา
        </p>
      )}
    </div>
  );
}
