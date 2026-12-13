'use client';

import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { useListingPending } from './nav-progress';

export type ListingTarget = { title: string; count: number | null };

/*
 * ชื่อหน้า + จำนวน (มือถือ/iPad แนวตั้ง) ตอนสลับหมวด (พี่ต่อ 2026-12-13):
 * ชื่อวิ่งแบบสโลแกนแถบบน — ตัวหนังสือล้วนโผล่จากซ้ายไปขวา (ลองไอคอนพาวิ่ง/เส้นความเร็วแล้วพี่ต่อเอาออก)
 * แล้วจำนวนรายการค่อยโผล่และนับขึ้นจาก 0 ไปหยุดที่จำนวนจริง (ไม่ขึ้นก่อนชื่อวิ่งเสร็จ)
 * เปลี่ยนทันทีที่กด (ไม่รอหน้าใหม่) · หน้าสินค้าคนละหมวดเป็นคนละ instance จึงจำจังหวะไว้ระดับโมดูล ตัวที่มาแทนเล่นต่อ ไม่เริ่มใหม่
 * ท่าอยู่ใน app/side-icons.css (.title-run-*)
 */
const RUN_MS = 900;
const COUNT_AT = 900; // จำนวนโผล่เมื่อชื่อวิ่งเสร็จ
const COUNT_MS = 700;

let lastRun: { key: string; title: string; t0: number } | null = null;
let lastCount: { key: string; from: number; to: number; t0: number } | null = null;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

function CountUp({ value, listKey, startAt }: { value: number; listKey: string; startAt: number | null }) {
  // ค่าแรกตรงกับ server (ไม่ให้ hydration ต่าง) แล้วค่อยเริ่มนับใน layout effect ก่อนจอวาด
  const [shown, setShown] = useState(value);
  useLayoutEffect(() => {
    const now = performance.now();
    const last = lastCount;
    let run: { from: number; to: number; t0: number };
    if (last && last.key === listKey && last.to === value) {
      // effect ของลูกรันก่อนแม่ รอบแรกยังไม่รู้เวลาวิ่งชื่อ — รู้แล้วเลื่อนเวลาเริ่มนับไปหลังชื่อวิ่งเสร็จ
      run = startAt !== null && last.t0 !== startAt ? { ...last, t0: startAt } : last;
      lastCount = { key: listKey, ...run };
    } else {
      // หมวดใหม่นับจาก 0 หลังชื่อวิ่งเสร็จ · ค้นหาในหมวดเดิมวิ่งจากเลขเดิม · เปิดหน้าครั้งแรกไม่วิ่ง
      const from = !last || reduced() ? value : last.key !== listKey ? 0 : last.to;
      run = { from, to: value, t0: startAt ?? now };
      lastCount = { key: listKey, ...run };
    }
    let raf = 0;
    const tick = () => {
      const t = Math.max(0, Math.min(1, (performance.now() - run.t0) / COUNT_MS));
      setShown(Math.round(run.from + (run.to - run.from) * ease(t)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [value, listKey, startAt]);
  return <span className="tabular-nums">{shown.toLocaleString('th-TH')}</span>;
}

export function ListingHeading({ here, title, count, targets }: { here: string; title: string; count: number; targets: Record<string, ListingTarget> }) {
  const pending = useListingPending();
  const target = pending && pending.key !== here ? targets[pending.key] : undefined;
  const key = target && pending ? pending.key : here;
  const text = target ? target.title : title;
  // จำนวนของปลายทางรู้ได้ทันทีเมื่อไม่มีคำค้น (เท่าตัวเลขในแผงหมวด) · มีคำค้นต้องรอหน้าใหม่
  const known = target?.count != null ? target.count : null;

  // run = กำลังวิ่งชื่อ (t0 = เวลาเริ่ม, offset = วิ่งไปแล้วกี่ ms ตอนตัวนี้เริ่มแสดง)
  const [run, setRun] = useState<{ text: string; t0: number; offset: number } | null>(null);
  useLayoutEffect(() => {
    const now = performance.now();
    const last = lastRun;
    let next: { text: string; t0: number; offset: number } | null = null;
    if (last && last.key === key && last.title === text) {
      // ตัวก่อนหน้ากำลังวิ่งชื่อนี้อยู่ (หน้าใหม่มาแทนกลางทาง) — เล่นต่อจากจังหวะเดิม
      if (now - last.t0 < RUN_MS) next = { text, t0: last.t0, offset: now - last.t0 };
    } else {
      lastRun = { key, title: text, t0: now };
      // เปิดหน้าครั้งแรก/ค้นหาในหมวดเดิม (key เดิม) เปลี่ยนเฉย ๆ ไม่วิ่ง
      if (last && last.key !== key && !reduced()) next = { text, t0: now, offset: 0 };
    }
    // จังหวะการวิ่งอยู่ระดับโมดูล (ข้าม instance) จึงต้องอ่านใน effect · layout effect = ตัดสินก่อนจอวาด ไม่เห็นชื่อใหม่แวบเต็มก่อนวิ่ง
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRun(next);
  }, [text, key]);

  const running = run !== null && run.text === text;
  const delay = { animationDelay: `${-(running ? run.offset : 0)}ms`, animationDuration: `${RUN_MS}ms` } as CSSProperties;
  // นับจำนวนหลังชื่อวิ่งเสร็จ — เวลาเริ่มนับผูกกับ t0 ของการวิ่ง ตัวที่มาแทนจึงนับต่อตรงจังหวะเดียวกัน
  const startAt = lastRun && lastRun.key === key ? lastRun.t0 + COUNT_AT : null;
  const countKey = known !== null ? key : here;
  const countRuns = running && countKey === key;

  return (
    <>
      {/* ชื่อวิ่งเสร็จแล้วจำนวนค่อยจางขึ้น — เลิกสถานะวิ่งเมื่อจำนวนขึ้นครบ (ไม่งั้นตัดท่าจางของจำนวน) · จำนวนที่ยังไม่รู้ไม่มีท่า จบที่ชื่อ */}
      <span
        className={running ? 'title-run-text min-w-0 truncate' : 'min-w-0 truncate'}
        style={running ? delay : undefined}
        onAnimationEnd={running && !countRuns ? () => setRun(null) : undefined}
      >
        {text}
      </span>
      <span
        className={countRuns ? 'title-run-count shrink-0 text-sm font-medium text-muted lg:hidden' : 'shrink-0 text-sm font-medium text-muted lg:hidden'}
        style={countRuns ? { animationDelay: `${COUNT_AT - run.offset}ms` } : undefined}
        onAnimationEnd={countRuns ? () => setRun(null) : undefined}
      >
        <CountUp value={known ?? count} listKey={countKey} startAt={countRuns ? startAt : null} />
        {' รายการ'}
      </span>
    </>
  );
}
