'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function parts(to: string, now: number) {
  let sec = Math.max(0, Math.floor((new Date(to).getTime() - now) / 1000));
  const d = Math.floor(sec / 86400);
  sec -= d * 86400;
  return { d, h: Math.floor(sec / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60, done: new Date(to).getTime() <= now };
}

/**
 * นับถอยหลัง Flash Sale แบบกล่องตัวเลข hh:mm:ss (เกิน 1 วันมี "N วัน" นำหน้า)
 * เริ่มจากเวลา server (กัน hydration mismatch) แล้วเดินทุกวินาที · ถึงเวลา = ขอหน้าใหม่ (โปรจบ สินค้า/ราคาเปลี่ยน)
 */
export function FlashCountdown({ to, serverNow }: { to: string; serverNow: string }) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date(serverNow).getTime());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = parts(to, now);
  useEffect(() => {
    if (t.done) router.refresh();
  }, [t.done, router]);
  if (t.done) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const box = 'inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-accent/60 bg-surface px-1 text-sm font-bold tabular-nums text-danger-ink';
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted" role="timer" aria-label={`จบในอีก ${t.d ? `${t.d} วัน ` : ''}${t.h} ชั่วโมง ${t.m} นาที`}>
      <span className="flex items-center gap-1" aria-hidden>
        {t.d > 0 && <span className={box}>{t.d} วัน</span>}
        <span className={box}>{pad(t.h)}</span>:<span className={box}>{pad(t.m)}</span>:<span className={box}>{pad(t.s)}</span>
      </span>
    </span>
  );
}
