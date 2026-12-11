'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Bone, times } from '@/components/skeleton/parts';
import { buttonStyles } from '@/components/ui/button';
import { ADMIN_BATCH, type AdminPage } from '@/lib/admin-batch';

type Batch = { rows: ReactNode; cards?: ReactNode };
type State = { batches: Batch[]; shown: number; total: number };
type Ctx = { batches: Batch[]; loading: number };

const ListContext = createContext<Ctx>({ batches: [], loading: 0 });

/**
 * รายการหลังบ้านแบบทยอยโหลด (พี่ต่อ 2026-12-10: หน้าสินค้าโหลด 929 ตัวทีเดียวช้ามาก) — ทำแบบเดียวกับหน้ารายการสินค้าหน้าร้าน
 * server ส่งชุดแรก ADMIN_BATCH แถว (เกินจอนิดหน่อย) · เลื่อนใกล้ท้ายค่อยขอชุดถัดไปจาก `load` ระหว่างรอเป็นแถวโครง
 * ตาราง (จอใหญ่) กับการ์ด (มือถือ) อยู่ใต้ตัวนี้ทั้งคู่ — ชุดเดียวกันไปลงทั้งสองที่ผ่าน MoreRows / MoreCards
 * ผู้เรียกใส่ key = เงื่อนไขค้นหา ให้เริ่มใหม่เมื่อเปลี่ยนตัวกรอง · version = เวลาที่ server สร้างหน้า:
 * เปลี่ยนเมื่อ action แก้ข้อมูลแล้วหน้าถูกดึงใหม่ (เช่น ปิดขาย) → ดึงช่วงที่โหลดไว้แล้วมาแทน ไม่ทิ้งตำแหน่งที่เลื่อนอยู่
 */
export function InfiniteList<Q extends object>({
  load,
  query,
  total,
  version,
  children,
}: {
  load: (q: Q & { offset: number; limit: number }) => Promise<AdminPage>;
  query: Q;
  total: number;
  version: number;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>({ batches: [], shown: Math.min(ADMIN_BATCH, total), total });
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const busy = useRef(false);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const more = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    try {
      const { shown, batches } = latest.current;
      const next = await load({ ...query, offset: shown, limit: ADMIN_BATCH });
      // count = 0 แปลว่าของลดลงระหว่างดู ปิดท้ายตรงนี้ ไม่ขอวนไม่รู้จบ
      setState({ batches: [...batches, { rows: next.rows, cards: next.cards }], shown: shown + next.count, total: next.count ? next.total : shown });
      setStatus('idle');
    } catch {
      setStatus('failed');
    } finally {
      busy.current = false;
    }
  }, [load, query]);

  // หน้าถูกดึงใหม่หลังแก้ข้อมูล: ชุดแรกมาจาก server แล้ว ส่วนที่โหลดต่อไว้ต้องดึงใหม่ด้วย ไม่งั้นแถวล่าง ๆ ค้างค่าเก่า
  const firstVersion = useRef(version);
  useEffect(() => {
    if (version === firstVersion.current) return;
    firstVersion.current = version;
    const kept = latest.current.shown - ADMIN_BATCH;
    if (kept <= 0) return;
    load({ ...query, offset: ADMIN_BATCH, limit: Math.min(500, kept) })
      .then((next) => setState({ batches: [{ rows: next.rows, cards: next.cards }], shown: ADMIN_BATCH + next.count, total: next.total }))
      .catch(() => {});
  }, [version, load, query]);

  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = state.shown < state.total;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || status !== 'idle') return;
    // ล่วงหน้า 600px ผู้ใช้เลื่อนปกติจะไม่ทันเห็นแถวโครง · IntersectionObserver ไม่แตะการเลื่อนของเบราว์เซอร์
    const watch = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && more(), { rootMargin: '600px 0px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, [hasMore, status, state.shown, more]);

  // ชุดใหม่ทยอยขึ้นทีละแถวแบบเดียวกับการ์ดหน้าร้าน — จำจำนวนแถวเดิมของแต่ละรายการ (ตาราง/การ์ด) แล้วเล่นเฉพาะแถวที่เพิ่งต่อท้าย
  const root = useRef<HTMLDivElement>(null);
  const counts = useRef(new Map<Element, number>());
  const seen = useRef(0);
  useLayoutEffect(() => {
    const grew = state.batches.length > seen.current && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.current?.querySelectorAll('tbody, ul').forEach((list) => {
      const kids = Array.from(list.children).filter((el) => !el.hasAttribute('data-bone'));
      if (grew)
        kids.slice(counts.current.get(list) ?? kids.length).forEach((el, i) => {
          if (el.getBoundingClientRect().top > innerHeight) return;
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: Math.min(i, 10) * 40, easing: 'ease-out', fill: 'backwards' });
        });
      counts.current.set(list, kids.length);
    });
    seen.current = state.batches.length;
  });

  const loading = status === 'loading' ? Math.min(4, state.total - state.shown) : 0;
  return (
    <ListContext.Provider value={{ batches: state.batches, loading }}>
      <div ref={root} className="contents">
        {children}
      </div>
      {status === 'failed' && (
        <div className="flex flex-col items-center gap-2 py-4 text-sm text-muted">
          <p role="alert">โหลดรายการเพิ่มไม่สำเร็จ ตรวจสอบอินเทอร์เน็ต</p>
          <button type="button" onClick={more} className={buttonStyles()}>
            ลองอีกครั้ง
          </button>
        </div>
      )}
      {hasMore && <div ref={sentinel} className="h-px" aria-hidden data-load-more />}
    </ListContext.Provider>
  );
}

/** วางท้าย <tbody> — แถวที่โหลดต่อ + แถวโครงตอนรอ (กว้างเท่าจำนวนคอลัมน์) */
export function MoreRows({ cols }: { cols: number }) {
  const { batches, loading } = useContext(ListContext);
  return (
    <>
      {batches.map((b, i) => (
        <BatchFragment key={i}>{b.rows}</BatchFragment>
      ))}
      {times(loading, (i) => (
        <tr key={`bone-${i}`} data-bone aria-hidden>
          {times(cols, (c) => (
            <td key={c} className="border-b border-line px-3 py-3 [tr:last-child_&]:border-b-0">
              <Bone className={c === 0 ? 'h-10' : 'h-4'} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** วางท้าย <ul> ของมุมมองการ์ด (มือถือ) */
export function MoreCards({ height = 'h-24' }: { height?: string }) {
  const { batches, loading } = useContext(ListContext);
  return (
    <>
      {batches.map((b, i) => (
        <BatchFragment key={i}>{b.cards}</BatchFragment>
      ))}
      {times(loading, (i) => (
        <li key={`bone-${i}`} data-bone aria-hidden>
          <Bone className={height} />
        </li>
      ))}
    </>
  );
}

function BatchFragment({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
