'use client';

import { useEffect, useId, useState } from 'react';
import { Search } from 'lucide-react';

/** หยุดพิมพ์นานเท่านี้ถือว่าหยุดแล้ว — ยาวกว่าช่วงห่างระหว่างแป้นปกติ ไอคอนจะได้ไม่กะพริบสลับ */
const IDLE_MS = 700;
/** ตำแหน่งเอกสารเรียงต่อกันห่างช่องละ 18 (ต้องเท่ากับระยะเลื่อนใน keyframes scan-docs ถึงจะวนต่อเนื่อง) */
const DOCS = [-17, 1, 19, 37];

/**
 * แว่นขยายบนปุ่มค้นหาของแถบเมนูล่าง: ระหว่างพิมพ์ค้นหามีเอกสารวิ่งจากขวาไปซ้ายผ่านแว่นไปเรื่อย ๆ (พี่ต่อสั่ง 2026-12-08)
 * ฟัง input ที่ document เพราะปุ่มบนแถบเมนูล่างกับช่องค้นหาอยู่คนละกิ่งของ layout
 */
export function SearchGlyph({ className }: { className?: string }) {
  const [typing, setTyping] = useState(false);
  // มีแว่นได้หลายตัวในหน้าเดียว id ของ mask ต้องไม่ชนกัน
  const id = useId();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onInput = (e: Event) => {
      if (!(e.target instanceof HTMLInputElement) || e.target.type !== 'search') return;
      setTyping(true);
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(false), IDLE_MS);
    };
    document.addEventListener('input', onInput);
    return () => {
      document.removeEventListener('input', onInput);
      clearTimeout(timer);
    };
  }, []);

  if (!typing) return <Search className={className} aria-hidden />;

  return (
    // ทางวิ่งกว้างกว่าตัวไอคอน (x -8 ถึง 32) ไม่งั้นแว่นบังเอกสารจนไม่เห็นว่าวิ่ง · ขอบสองข้างจางด้วย mask
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`scan overflow-visible ${className ?? ''}`} aria-hidden>
      <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="-8" x2="32">
        <stop offset="0" stopColor="#000" />
        <stop offset="0.25" stopColor="#fff" />
        <stop offset="0.75" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </linearGradient>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-8" y="0" width="40" height="24">
        <rect x="-8" width="40" height="24" fill={`url(#${id}f)`} stroke="none" />
      </mask>
      <g mask={`url(#${id}m)`}>
        <g className="scan-docs" strokeWidth="1.5">
          {DOCS.map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <rect y="4" width="10" height="14" rx="1.5" />
              <path d="M3 8h4M3 11h4M3 14h2" />
            </g>
          ))}
        </g>
      </g>
      {/* แว่นอยู่กับที่ เลนส์ทึบเกือบหมดด้วยสีพื้น เอกสารที่ลอดผ่านจึงเห็นจาง ๆ */}
      <circle cx="12" cy="11" r="6" fill="var(--scan-bg, var(--surface))" fillOpacity="0.75" />
      <path d="m16.4 15.4 5 5" />
    </svg>
  );
}
