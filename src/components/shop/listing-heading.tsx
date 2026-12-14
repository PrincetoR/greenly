'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useListingPending, useListingReveal } from './nav-progress';

export type ListingTarget = { title: string; count: number | null };

/*
 * ชื่อหน้า + จำนวน (มือถือ/iPad แนวตั้ง) ตอนสลับหมวด (พี่ต่อ 2026-12-14 — แทนแบบชื่อวิ่งซ้าย→ขวา):
 * ชื่อเปลี่ยนเป็นของปลายทางทันทีที่กด ไม่มีท่า · จำนวนรายการซ่อนไว้จนการ์ดชุดแรกของปลายทางทยอยขึ้นครบ
 * (ListingBody บอกเวลาผ่าน `useListingReveal`) แล้วค่อยจางขึ้นพร้อมนับจาก 0 ไปหยุดที่จำนวนจริง
 * ค้นหาในหมวดเดิม = นับจากเลขเดิมไปเลขใหม่ · เปิดหน้าครั้งแรก/ย้อนกลับ = แสดงเลขเลย
 */
const COUNT_MS = 700;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function ListingHeading({ here, title, count, targets }: { here: string; title: string; count: number; targets: Record<string, ListingTarget> }) {
  const pending = useListingPending();
  const target = pending && pending.key !== here ? targets[pending.key] : undefined;
  const text = target ? target.title : title;
  // กดหมวดแล้ว (รวมเฟรมแรกที่หน้าปลายทางมาถึงก่อน ListingBody ล้างสถานะ) = ซ่อนจำนวน รอการ์ดขึ้นครบ
  const hold = pending !== null;
  const reveal = useListingReveal();
  const startAt = reveal?.key === here ? reveal.doneAt : null;

  // ค่าแรกตรงกับ server (ไม่ให้ hydration ต่าง) แล้วค่อยตัดสินใน layout effect ก่อนจอวาด
  const [shown, setShown] = useState(count);
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const prev = useRef(count);
  useLayoutEffect(() => {
    if (hold) return;
    const now = performance.now();
    // ค่าเริ่ม = แสดงเลขจริงเลย (เริ่มไปแล้วเกินเวลานับ)
    let from = count;
    let t0 = now - COUNT_MS;
    if (startAt !== null && now < startAt + COUNT_MS && !reduced()) {
      from = 0;
      t0 = startAt;
    } else if (prev.current !== count && !reduced()) {
      from = prev.current;
      t0 = now;
    }
    prev.current = count;
    const appear = from === 0 && t0 === startAt;
    let raf = 0;
    const tick = () => {
      const e = performance.now() - t0;
      const t = Math.max(0, Math.min(1, e / COUNT_MS));
      setShown(Math.round(from + (count - from) * ease(t)));
      // เพิ่งสลับหมวด: ซ่อนจนการ์ดขึ้นครบ แล้วจางขึ้น
      setVisible(!appear || e >= 0);
      setFading(appear);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [hold, startAt, count]);

  return (
    <>
      <span className="min-w-0 truncate">{text}</span>
      {/* ซ่อนแบบยังกินที่ (ชื่อไม่ขยับตอนจำนวนโผล่) · จางขึ้นเฉพาะตอนโผล่ ตอนซ่อนหายทันที */}
      <span className={`shrink-0 text-sm font-medium text-muted lg:hidden ${!hold && visible ? 'opacity-100' : 'opacity-0'} ${!hold && visible && fading ? 'transition-opacity duration-200' : ''}`}>
        <span className="tabular-nums">{shown.toLocaleString('th-TH')}</span>
        {' รายการ'}
      </span>
    </>
  );
}
