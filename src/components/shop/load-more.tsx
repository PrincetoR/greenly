'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { loadMoreProducts, type ListingQuery } from '@/lib/actions/product-list';
import { BATCH } from '@/lib/catalog/batch';
import { oneGridRow, productCards } from '@/components/skeleton/parts';
import { revealInOrder } from '@/components/skeleton/reveal';
import { buttonStyles } from '@/components/ui/button';

type Loaded = { cards: ReactNode[]; shown: number; total: number; version: number };

/** การ์ดที่โหลดเพิ่มไว้แล้วต่อคำค้น — กลับมาหน้านี้ไม่ต้องไล่โหลดใหม่ · เขียนจากฝั่ง client เท่านั้น ฝั่ง server จึงว่างเสมอ */
const memory = new Map<string, Loaded>();

/**
 * วางต่อท้ายการ์ดชุดแรกใน ProductGrid: เลื่อนใกล้ถึงท้ายค่อยขอชุดถัดไป ระหว่างรอเป็นการ์ดโครง
 * ใช้ IntersectionObserver เฉย ๆ ไม่แตะการเลื่อนของเบราว์เซอร์
 * version = เวลาที่ server สร้างชุดแรก ถ้าไม่ตรงกับที่จำไว้ (ข้อมูลถูกดึงใหม่) โชว์ของที่จำก่อนแล้วดึงชุดเดิมมาแทน
 */
export function LoadMore({ query, total, version }: { query: ListingQuery; total: number; version: number }) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<Loaded>(() => memory.get(key) ?? { cards: [], shown: Math.min(BATCH, total), total, version });
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
    memory.set(key, state);
  }, [key, state]);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    try {
      const { shown, cards } = latest.current;
      const next = await loadMoreProducts({ ...query, offset: shown, limit: BATCH });
      // count = 0 แปลว่าของลดลงระหว่างดู ปิดท้ายตรงนี้ ไม่ขอวนไม่รู้จบ
      setState({ cards: [...cards, next.cards], shown: shown + next.count, total: next.count ? next.total : shown, version: latest.current.version });
      setStatus('idle');
    } catch {
      setStatus('failed');
    } finally {
      busy.current = false;
    }
  }, [query]);

  useEffect(() => {
    const kept = latest.current;
    if (kept.version === version || kept.shown <= BATCH) return;
    loadMoreProducts({ ...query, offset: BATCH, limit: Math.min(240, kept.shown - BATCH) })
      .then((next) => setState({ cards: [next.cards], shown: BATCH + next.count, total: next.total, version }))
      .catch(() => {});
    // ตรวจครั้งเดียวตอนกลับเข้าหน้า — ระหว่างอยู่ในหน้าไม่สลับการ์ดใต้นิ้วผู้ใช้
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ชุดใหม่ที่มาแทนการ์ดโครงทยอยขึ้นเหมือนตอนเปลี่ยนหน้า (ชุดที่จำไว้ตอนกลับเข้าหน้าไม่ต้อง)
  const lastBatch = useRef<HTMLDivElement>(null);
  const batches = useRef(state.cards.length);
  useLayoutEffect(() => {
    if (state.cards.length > batches.current) revealInOrder(lastBatch.current);
    batches.current = state.cards.length;
  }, [state.cards.length]);

  const more = state.shown < state.total;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more || status !== 'idle') return;
    const watch = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && load(), { rootMargin: '600px 0px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, [more, status, state.shown, load]);

  return (
    <>
      {state.cards.map((batch, i) => (
        // ชุดที่ดึงมาใหม่ต้องสร้างการ์ดใหม่ — ปุ่มหัวใจจำค่าไว้ตั้งแต่ตอนสร้าง
        <div key={`${state.version}-${i}`} ref={i === state.cards.length - 1 ? lastBatch : undefined} className="contents">
          {batch}
        </div>
      ))}
      {/* แถวเดียวตามจำนวนคอลัมน์ของจอ (พี่ต่อ 2026-12-11) — ชุดละ 12 หาร 2/3/4 ลงตัว แถวก่อนหน้าจึงเต็มเสมอ */}
      {status === 'loading' && productCards(Math.min(4, state.total - state.shown), oneGridRow)}
      {status === 'failed' && (
        <div className="col-span-full flex flex-col items-center gap-2 py-4 text-sm text-muted">
          <p role="alert">โหลดสินค้าเพิ่มไม่สำเร็จ ตรวจสอบอินเทอร์เน็ต</p>
          <button type="button" onClick={load} className={buttonStyles()}>
            ลองอีกครั้ง
          </button>
        </div>
      )}
      {more && <div ref={sentinel} className="col-span-full -mt-3 h-px" aria-hidden data-load-more />}
    </>
  );
}
