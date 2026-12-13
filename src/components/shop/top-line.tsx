'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { setPendingPath } from './nav-progress';

/**
 * เส้น Aqua Splash 3px ตรึงบนสุดของจอ (พี่ต่อสั่ง — ลอง 2/6/4 แล้วเอา 3):
 *  · เมื่อเลื่อนจนแถบสถานะพ้นจอ เส้นยังคาดอยู่บน header
 *  · ระหว่างเปลี่ยนหน้า (คลิกลิงก์ภายใน) แถบขาวโปร่งวิ่งซ้าย→ขวาบนเส้น บอกว่ากำลังโหลด · หยุดเมื่อ pathname เปลี่ยน (หรือ 8 วิ กันค้าง)
 *  · หยุด = ปล่อยรอบที่วิ่งอยู่ให้ถึงขอบขวาก่อนค่อยหาย (`finishing` → animationiteration) — เดิมหน้ามาเร็วแล้วตัดทิ้งกลางทาง
 *    แถบค้างกลางจอแล้วหาย (พี่ต่อ 2026-12-13 "วิ่งไม่สุดจอ") · หน้าเร็วแค่ไหนก็เห็นวิ่งครบ 1 รอบ
 *    (ลองเปลี่ยนเป็นแถบ progress งอกจากซ้ายแล้วพี่ต่อให้กลับมาแบบแถบวิ่งนี้ — 2026-12-13)
 *  · หน้าใหม่มาแล้วยังวิ่งต่อจนรูปที่อยู่ในจอโหลดครบ — เน็ตช้าหน้ามาก่อนแต่การ์ดยังเป็นกล่องเทา แถบหยุดก่อนหน้าเสร็จ
 *    (พี่ต่อ 2026-12-13 ลอง 2G) · ไม่มีเพดานรอรูปแยก (เดิม 10 วิ ตัดก่อนรูปมา) · กันค้างรวม 60 วิจากตอนกด และอีก 30 วิหลังหน้ามา
 *    (เดิม 8 → 20 วิ ก็ยังตัดก่อนหน้ามาบน 2G) — มีไว้แค่กันกรณีเปลี่ยนหน้าไม่สำเร็จ
 *  · บอก pathname ปลายทางให้เมนู header (nav-progress) — เส้นใต้เมนูวิ่งใต้เมนูปลายทางระหว่างโหลด จบพร้อมแถบนี้
 * App Router ไม่มี router event → จับคลิก <a> ภายในเอง · ลิงก์ที่ pathname เดิม (เปลี่ยนแค่ query) โชว์สั้น ๆ 600ms
 */
/**
 * รอรูปที่มองเห็นอยู่ในจอตอนนี้ (ยังโหลดไม่เสร็จ) ให้ครบ — โหลดพัง (error) ก็นับว่าจบ · เพดานเวลาอยู่ที่ guard ของ TopLine
 * ใช้ IntersectionObserver เพราะคิดการถูกตัดโดยกล่อง overflow ด้วย — สไลด์ lazy ที่ซ่อนอยู่ข้าง ๆ ในแถบแบนเนอร์
 * อยู่ในแนวจอแต่เบราว์เซอร์ไม่โหลดจนกว่าจะเลื่อนถึง ถ้านับด้วยตำแหน่งอย่างเดียวจะรอจนครบ 10 วิทุกครั้ง
 */
function imagesInView(): Promise<void> {
  const pending = [...document.querySelectorAll<HTMLImageElement>('main img')].filter((img) => !img.complete);
  if (pending.length === 0) return Promise.resolve();
  const visible = new Promise<HTMLImageElement[]>((done) => {
    const io = new IntersectionObserver((entries) => {
      io.disconnect();
      done(entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLImageElement));
    });
    pending.forEach((img) => io.observe(img));
  });
  const loaded = visible.then((imgs) =>
    Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((done) => {
            if (img.complete) return done();
            img.addEventListener('load', () => done(), { once: true });
            img.addEventListener('error', () => done(), { once: true });
          }),
      ),
    ),
  );
  return loaded.then(() => undefined);
}

/** query เดียวกันไหม ไม่สนลำดับ (?a=1&b=2 กับ ?b=2&a=1) */
function sameQuery(a: string, b: string) {
  const norm = (s: string) => [...new URLSearchParams(s)].map(([k, v]) => `${k}=${v}`).sort().join('&');
  return norm(a) === norm(b);
}

export function TopLine() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<'idle' | 'loading' | 'finishing'>('idle');
  const guard = useRef(0);
  const fallback = useRef(0);
  // รอบการเปลี่ยนหน้าปัจจุบัน — กดลิงก์ใหม่ระหว่างรอรูป ผลรอของรอบเก่าต้องไม่ไปจบแถบของรอบใหม่
  const round = useRef(0);
  // กำลังรอหน้าอื่นอยู่ไหม — กดเมนูหน้าเดิมระหว่างรอ = ยกเลิกหน้านั้น ต้องจบแถบ/ย้ายเส้นใต้กลับ
  const waiting = useRef(false);
  const lastPath = useRef(pathname);
  const poll = useRef(0);

  // จบ = วิ่งรอบที่ค้างให้ถึงขอบขวา · กันกรณีไม่มี animationiteration (แท็บถูกซ่อน/ลดการเคลื่อนไหว) ปิดเองใน 1.2 วิ (รอบละ 1 วิ)
  const finish = useCallback(() => {
    waiting.current = false;
    setPendingPath(null);
    setPhase((p) => (p === 'loading' ? 'finishing' : p));
    clearTimeout(fallback.current);
    fallback.current = window.setTimeout(() => setPhase('idle'), 1200);
  }, []);

  const start = useCallback(
    (ms: number, path?: string) => {
      round.current++;
      waiting.current = true;
      // เปลี่ยนแค่ query ไม่ส่ง path — เมนูที่เลือกไม่ย้าย
      if (path !== undefined) setPendingPath(path);
      setPhase('loading');
      clearTimeout(fallback.current);
      clearTimeout(guard.current);
      clearInterval(poll.current);
      guard.current = window.setTimeout(finish, ms);
    },
    [finish],
  );

  // pathname เปลี่ยน = หน้าใหม่มาแล้ว → รอรูปในจอโหลดครบก่อนค่อยจบ
  useEffect(() => {
    lastPath.current = pathname;
    const mine = round.current;
    let cancelled = false;
    // หน้ามาแล้ว เหลือรอรูป — ให้เวลาอีก 30 วิ (นับใหม่ ไม่ใช้ที่เหลือจากตอนกด)
    clearTimeout(guard.current);
    guard.current = window.setTimeout(finish, 30000);
    // 2 เฟรม ให้หน้าใหม่ถูกวาดและโครง (SlowNavigation) ถูกถอดก่อนค่อยดูรูป
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (cancelled) return;
        void imagesInView().then(() => {
          if (cancelled || mine !== round.current) return;
          clearTimeout(guard.current);
          finish();
        });
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [pathname, finish]);

  useEffect(() => {
    const begin = (href: string) => {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname !== location.pathname) return start(60000, url.pathname);
      if (sameQuery(url.search, location.search)) {
        // กลับมาหน้าที่เปิดอยู่ระหว่างรอหน้าอื่น (กดสลับเมนูเร็ว ๆ บนเน็ตช้า) — Next ทิ้งการเปลี่ยนหน้าที่ค้างไว้
        // pathname จึงไม่เปลี่ยนให้แถบรู้ว่าจบ: เดิมเส้นใต้วิ่งค้างที่เมนูที่ยกเลิกไปจนครบ 60 วิ (พี่ต่อ 2026-12-13)
        if (waiting.current) start(600, url.pathname);
        return;
      }
      // เปลี่ยนแค่ query (หมวดของหน้าโปรโมชัน ฯลฯ): pathname ไม่เปลี่ยน — ดู URL เองจนเป็นของปลายทาง (Next เปลี่ยน URL ตอนข้อมูลมาแล้ว)
      // แล้วรอรูปเหมือนเปลี่ยนหน้า · เดิมจบตายตัว 600ms เน็ตช้าแถบหยุดก่อนข้อมูลมา (header ใช้ useSearchParams ไม่ได้)
      start(60000, waiting.current ? url.pathname : undefined);
      const mine = round.current;
      poll.current = window.setInterval(() => {
        if (mine !== round.current) return clearInterval(poll.current);
        if (location.pathname !== url.pathname || !sameQuery(location.search, url.search)) return;
        clearInterval(poll.current);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            void imagesInView().then(() => {
              if (mine !== round.current) return;
              clearTimeout(guard.current);
              finish();
            });
          }),
        );
      }, 100);
    };
    const onClick = (e: MouseEvent) => {
      // ไม่เช็ค defaultPrevented — next/link จะ preventDefault เองเพื่อทำ client navigation อยู่แล้ว
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest('a[href]');
      if (!a || a.getAttribute('target') === '_blank' || a.hasAttribute('download')) return;
      begin((a as HTMLAnchorElement).href);
    };
    // เปลี่ยนหน้าที่ไม่ใช่การกดลิงก์ (dropdown หมวด — announceNavigation) ก็ต้องมีแถบ/เส้นใต้เหมือนกัน
    const onStart = (e: Event) => begin((e as CustomEvent<string>).detail);
    // ย้อนกลับ/ไปข้างหน้า: URL เปลี่ยนทันทีแต่เนื้อหายังไม่มา — pathname เดิม (เปลี่ยนแค่ query) จบสั้น ๆ เหมือนกดลิงก์
    const onPop = () => {
      if (location.pathname !== lastPath.current) start(60000, location.pathname);
      else start(600, waiting.current ? location.pathname : undefined);
    };
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPop);
    window.addEventListener('nav:start', onStart);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('nav:start', onStart);
      clearTimeout(guard.current);
      clearTimeout(fallback.current);
      clearInterval(poll.current);
    };
  }, [start, finish]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden bg-sea-bar" aria-hidden data-loading={phase === 'loading' || undefined}>
      {phase !== 'idle' && (
        <div
          className="top-line-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/90 to-transparent"
          // จบรอบ = แถบพ้นขอบขวาพอดี → ถ้ากำลังจบให้หายตรงนี้ (ไม่ตัดกลางทาง) · ยังโหลดอยู่ก็วิ่งรอบต่อไป
          onAnimationIteration={() => phase === 'finishing' && setPhase('idle')}
        />
      )}
    </div>
  );
}
