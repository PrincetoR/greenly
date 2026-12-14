'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ProductGrid } from './product-card';
import { productCards } from '@/components/skeleton/parts';
import { promoCards } from '@/components/skeleton/shop-skeleton';
import { revealInOrder } from '@/components/skeleton/reveal';
import { setListingPending, setListingReveal, useListingPending } from './nav-progress';
import { LISTING_SLOW_MS } from '@/components/skeleton/slow-navigation';

/** เปลี่ยนการเรียงลำดับ — ListingToolbar ส่งก่อนขอหน้าใหม่ ให้ ListingBody เก็บสำเนาการ์ดเดิมไว้ */
export const announceResort = () => window.dispatchEvent(new Event('listing:resort'));

/** โครงรองได้ไม่เกินชุดแรกของหน้ารายการ (BATCH 12) */
const BATCH_UNDER = 12;
const STEP_MS = 30;
const FADE_MS = 200;
/** สำเนาการ์ดเดิมเก็บไม่เกินนี้ (ที่เหลืออยู่นอกจอ ไม่ต้องจาง) */
const SNAP_MAX = 24;

/*
 * สิ่งที่ตัวเดิมทิ้งไว้ให้ตัวใหม่ (หน้าสินค้าคนละหมวดเป็นคนละ instance):
 * snapshot = สำเนา DOM การ์ดเดิม ณ ตอนกด · coveredKey = ปลายทางที่เคยขึ้นโครงแทนการ์ด
 */
let snapshot: { key: string; node: HTMLElement } | null = null;
let coveredKey: string | null = null;

/**
 * ส่วนการ์ดของหน้ารายการ (ช่องค้นหา/dropdown/แผงหมวด/ชื่อหน้าอยู่นอกกล่องนี้ จึงไม่ถูกบัง — พี่ต่อ 2026-12-13)
 * สลับหมวดทุกครั้ง การ์ดใหม่จางขึ้นทีละใบ ซ้าย→ขวา บน→ล่าง ห่างใบละ 30ms (พี่ต่อเลือก "เล่นทุกครั้งแต่เร็วขึ้น")
 * ข้างใต้มีของรองไว้ ไม่ให้เห็นกริดว่าง (เดิม "card วาบ"):
 *  - หน้ามาทัน (หมวดที่จำไว้) = การ์ดเดิมรองอยู่ การ์ดใหม่จางทับทีละใบตรงตำแหน่งเดิม ไม่เลื่อน
 *    (พี่ต่อเลือก "การ์ดเก่าจางเป็นการ์ดใหม่" — ลองรองด้วยโครงเทา+เลื่อนขึ้น 10px แล้ว "วาป ดูแปลก")
 *  - หน้าช้าเกิน 1 วิ = การ์ดเดิมเปลี่ยนเป็นโครง แล้วการ์ดใหม่จางทับโครง
 * เปลี่ยนการเรียงลำดับ (`variant`) ก็เล่นแบบเดียวกัน (พี่ต่อ 2026-12-14 "ไม่สมูทเหมือนสลับหมวด" — เดิมการ์ดสลับทันทีตอนข้อมูลมา)
 */
export function ListingBody({ here, variant = '', kind, children }: { here: string; variant?: string; kind: 'product' | 'promo'; children: ReactNode }) {
  const pending = useListingPending();
  const cover = !!pending?.skeleton && pending.key !== here;
  const box = useRef<HTMLDivElement>(null);
  const snapBox = useRef<HTMLDivElement>(null);
  // ของที่รองใต้การ์ดจริงตอนทยอยขึ้น: โครง n ใบ หรือสำเนาการ์ดเดิม
  const [under, setUnder] = useState<{ bones: number } | { snap: HTMLElement } | null>(null);
  // เปลี่ยนการเรียง: สำเนาการ์ดเดิม ณ ตอนเลือก · sortCover = รอเกิน 1 วิ แทนการ์ดด้วยโครงแบบสลับหมวด
  const resortSnap = useRef<HTMLElement | null>(null);
  const [sortCover, setSortCover] = useState(false);
  const sortTimer = useRef(0);
  const lastVariant = useRef(variant);

  const cloneGrid = () => {
    const grid = box.current?.querySelector<HTMLElement>(':scope > :not([aria-hidden])');
    if (!grid) return null;
    const node = grid.cloneNode(true) as HTMLElement;
    node.querySelectorAll('[data-load-more]').forEach((el) => el.remove());
    Array.from(node.children)
      .slice(SNAP_MAX)
      .forEach((el) => el.remove());
    return node;
  };

  // การ์ดใหม่จางขึ้นทีละใบ โดยมีสำเนาการ์ดเดิม (หรือโครง) รองอยู่ข้างใต้
  // `announce` = สลับหมวด: บอกชื่อหน้าว่าการ์ดชุดแรกขึ้นครบเมื่อไร (จำนวนรายการเริ่มนับตอนนั้น)
  const play = (snap: HTMLElement | null, announce = false) => {
    const n = Math.min(BATCH_UNDER, box.current?.querySelectorAll('[data-reveal]').length ?? 0);
    const still = n === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (announce) setListingReveal({ key: here, doneAt: performance.now() + (still ? 0 : (n - 1) * STEP_MS + FADE_MS) });
    if (still) return;
    revealInOrder(box.current, { step: STEP_MS, duration: FADE_MS, rise: 0 });
    // ต้องรู้จำนวนการ์ดจาก DOM และวางของรองก่อนจอวาด จึงเรียกจาก layout effect
    setUnder(snap ? { snap } : { bones: n });
  };

  // กดหมวดอื่น: เก็บสำเนาการ์ดที่เห็นอยู่ตอนนี้ไว้ให้ตัวที่มาแทน
  useLayoutEffect(() => {
    if (!pending || pending.key === here) return;
    const node = cloneGrid();
    if (!node) return;
    snapshot = { key: pending.key, node };
    // รอบใหม่: ยังไม่รู้ว่าจะต้องขึ้นโครงไหม (effect ถัดไปตั้งให้ถ้าขึ้น)
    coveredKey = null;
  }, [pending, here]);

  useLayoutEffect(() => {
    if (!cover || !pending) return;
    coveredKey = pending.key;
    // โครงเริ่มบนสุดเหมือนหน้าจริงตอนมาถึง (ช่องค้นหา/แผงหมวดติดจออยู่แล้ว ไม่ขยับ)
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [cover, pending]);

  useLayoutEffect(() => {
    if (!pending || pending.key !== here) return;
    const snap = snapshot?.key === here && coveredKey !== here ? snapshot.node : null;
    // ไม่ล้าง snapshot/coveredKey ที่นี่ — dev (StrictMode) รัน effect ซ้ำ รอบสองจะหาสำเนาไม่เจอ · กดหมวดถัดไปเขียนทับเอง
    setListingPending(null);
    play(snap, true);
  }, [pending, here]);

  // เลือกการเรียงใหม่: เก็บการ์ดเดิมไว้รอง · เกิน 1 วิยังไม่มา (เน็ตช้า) ขึ้นโครงแทนการ์ด
  useEffect(() => {
    const onResort = () => {
      resortSnap.current = cloneGrid();
      clearTimeout(sortTimer.current);
      sortTimer.current = window.setTimeout(() => setSortCover(true), LISTING_SLOW_MS);
    };
    window.addEventListener('listing:resort', onResort);
    return () => {
      window.removeEventListener('listing:resort', onResort);
      clearTimeout(sortTimer.current);
    };
  }, []);

  // การเรียงใหม่มาถึง: เริ่มบนสุด (ชุดแรกของลำดับใหม่) แล้วการ์ดใหม่จางทับการ์ดเดิม/โครง แบบสลับหมวด
  useLayoutEffect(() => {
    if (lastVariant.current === variant) return;
    lastVariant.current = variant;
    clearTimeout(sortTimer.current);
    const snap = resortSnap.current;
    resortSnap.current = null;
    const covered = sortCover;
    setSortCover(false);
    // เปลี่ยนจาก back/forward หรือลิงก์ (ไม่ได้เลือกจาก dropdown) = ไม่เล่น
    if (!snap && !covered) return;
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
    play(covered ? null : snap);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- เล่นเฉพาะตอน variant เปลี่ยน
  }, [variant]);

  // วางสำเนาการ์ดเดิมลงกล่องรอง · การ์ดเดิมที่เกินจำนวนการ์ดใหม่ (ไม่มีใบใหม่มาทับ) หายทันที
  // (พี่ต่อ 2026-12-14: หน้า 3 ใบ → 1 ใบ อีก 2 ใบค้างแล้วค่อย ๆ จาง เหมือนยังเป็นของหน้านี้ — เดิมจางออกทีละใบ)
  useLayoutEffect(() => {
    const el = snapBox.current;
    if (!el || !under || !('snap' in under)) return;
    const fresh = box.current?.querySelectorAll('[data-reveal]').length ?? 0;
    Array.from(under.snap.children)
      .slice(fresh)
      .forEach((card) => card.remove());
    el.replaceChildren(under.snap);
  }, [under]);

  // ถอดของรองเมื่อการ์ดจริงทยอยขึ้นครบแล้ว (12 ใบ × 30ms + 200ms ≈ 0.56 วิ)
  useEffect(() => {
    if (!under) return;
    const t = setTimeout(() => setUnder(null), BATCH_UNDER * STEP_MS + FADE_MS + 150);
    return () => clearTimeout(t);
  }, [under]);

  const bones = (n: number) => (kind === 'promo' ? <div className="grid gap-3 md:grid-cols-2">{promoCards(n)}</div> : <ProductGrid aside>{productCards(n)}</ProductGrid>);
  return (
    <>
      {(cover || sortCover) && (
        <div role="status" aria-label="กำลังโหลด">
          {bones(kind === 'promo' ? 4 : 8)}
        </div>
      )}
      {/* ซ่อนไม่ถอด: กดกลับหมวดเดิมระหว่างรอ การ์ดเดิมกลับมาทันทีพร้อมสถานะ */}
      <div ref={box} className="relative isolate" style={{ display: cover || sortCover ? 'none' : undefined }}>
        {/* ของรองใต้การ์ดจริง (z -1 ในกล่อง isolate = อยู่ใต้การ์ดแต่เหนือพื้นหน้า) */}
        {under && 'bones' in under && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10">
            {bones(under.bones)}
          </div>
        )}
        {/* สำเนา DOM ใส่เองใน layout effect — React ไม่แตะลูกของกล่องนี้ */}
        {under && 'snap' in under && <div ref={snapBox} aria-hidden inert className="pointer-events-none absolute inset-x-0 top-0 -z-10" />}
        {children}
      </div>
    </>
  );
}
