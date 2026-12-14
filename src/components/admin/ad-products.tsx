'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { searchAdProducts, type AdCandidate } from '@/lib/actions/assistant';
import { ProductImage } from '@/components/product-image';
import { DragHandle, Sortable } from '@/components/admin/sortable';
import { Bone } from '@/components/skeleton/parts';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { categoryOptionIcon } from '@/components/category-option-icon';
import { cn } from '@/lib/cn';
import type { CategoryIconName } from '@/lib/types';

export type AdCategory = { id: string; name: string; icon?: CategoryIconName | null };

/** ปุ่มแดงละมุนแบบเดียวกับปุ่มลบในตารางหลังบ้าน */
const DANGER = 'border border-danger/50 text-danger!';

type Panel = 'picked' | 'add' | null;
const CARD = { picked: 'ad-picked', add: 'ad-add' } as const;
const BODY = { picked: 'ad-picked-body', add: 'ad-add-body' } as const;
type Result = { items: AdCandidate[]; total: number; more: boolean; next: number };

/** หัวการ์ดกดยุบ/กาง — หน้าตาเดียวกับการ์ดสินค้าของสติกเกอร์ (stamp-products.tsx) */
function PanelHeader({ title, open, showing, onToggle, controls, action }: { title: string; open: boolean; showing: boolean; onToggle: () => void; controls: string; action?: React.ReactNode }) {
  return (
    <div className={cn('flex items-center gap-3 px-5', showing && 'border-b border-line')}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={controls} className="group flex min-w-0 flex-1 items-center gap-2 py-4 text-left">
        <ChevronRight className={cn('size-4 shrink-0 text-muted transition-transform duration-300', open && 'rotate-90')} aria-hidden />
        <h3 className="truncate font-semibold text-ink group-hover:text-aqua-deep">{title}</h3>
      </button>
      {open && action && <div className="flex shrink-0 gap-2">{action}</div>}
    </div>
  );
}

function Info({ p, note }: { p: AdCandidate; note?: React.ReactNode }) {
  return (
    <>
      <ProductImage src={p.image} alt="" size="thumb" fit="contain" className="size-10 min-w-10 shrink-0 rounded-md border border-line bg-surface" />
      <div className="min-w-0 flex-1">
        <p className="truncate leading-6 font-medium" title={p.name}>
          {p.name}
        </p>
        <p className="truncate text-xs text-muted">
          {p.sku}
          {note}
        </p>
      </div>
    </>
  );
}

/**
 * เลือกสินค้าใส่ภาพโฆษณา (พี่ต่อ 2026-12-14 เลือก "การ์ดยุบได้แบบสติกเกอร์"): การ์ด "สินค้าที่เลือก (N)" กับ "เพิ่มสินค้า" เปิดทีละใบ
 * เลือกได้ไม่เกิน `max` ตัว (พี่ต่อ 2026-12-14: ภาพใช้สูงสุด 5 และเลือกได้แค่ 5 — ไม่มีตัวสำรอง จึงไม่มีปุ่มสลับ/เพิ่มทั้งหมด) · ลากด้ามจัดลำดับ = ลำดับในภาพ
 */
export function AdProducts({ categories, selected, onChange, max }: { categories: AdCategory[]; selected: AdCandidate[]; onChange: (next: AdCandidate[]) => void; max: number }) {
  // เปิดหน้ามา: มีสินค้าที่เลือกแล้ว = กางรายการนั้น · ยังไม่มี = กางเพิ่มสินค้าให้เลือกได้เลย (พี่ต่อ 2026-12-14)
  const [open, setOpen] = useState<Panel>(() => (selected.length ? 'picked' : 'add'));
  // ใบที่กำลังหุบ — ยังต้องวาดเนื้อหาไว้จนหุบเสร็จ
  const [closing, setClosing] = useState<Panel>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const [loadingMore, setLoadingMore] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const tailRef = useRef<HTMLLIElement>(null);
  const chosen = new Set(selected.map((p) => p.id));
  const full = selected.length >= max;
  // ตัวที่เลือกแล้วหายจากผลค้น แบบการ์ดเพิ่มสินค้าของสติกเกอร์
  const shown = result?.items.filter((p) => !chosen.has(p.id)) ?? [];

  // ค้นไว้ตั้งแต่เปิดหน้า กางการ์ดแล้วรายการพร้อม ความสูงปลายทางของการยืดจึงรู้ตั้งแต่ต้น · พิมพ์หน่วง 300ms
  useEffect(() => {
    let live = true;
    const t = setTimeout(
      () =>
        start(async () => {
          const r = await searchAdProducts(q, cat, 0);
          if (live) setResult(r);
        }),
      300,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, cat]);

  // เลื่อนใกล้ท้ายรายการแล้วโหลดชุดถัดไปเอง (ไม่มีปุ่มโหลดเพิ่ม — แบบรายการหลังบ้านอื่น) · สังเกตเทียบกล่องรายการที่เลื่อนในตัว
  useEffect(() => {
    const root = listRef.current;
    const tail = tailRef.current;
    if (open !== 'add' || !root || !tail || !result?.more) return;
    let live = true;
    let busy = false;
    const watch = new IntersectionObserver(
      (entries) => {
        if (busy || !entries.some((e) => e.isIntersecting)) return;
        busy = true;
        setLoadingMore(true);
        searchAdProducts(q, cat, result.next)
          .then((r) => live && setResult({ ...r, items: [...result.items, ...r.items] }))
          .catch(() => undefined)
          .finally(() => setLoadingMore(false));
      },
      { root, rootMargin: '0px 0px 200px 0px' },
    );
    watch.observe(tail);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [open, result, q, cat]);

  const add = (p: AdCandidate) => !full && !chosen.has(p.id) && onChange([...selected, p]);
  const remove = (id: string) => onChange(selected.filter((p) => p.id !== id));
  const byId = new Map(selected.map((p) => [p.id, p]));
  const reorder = async (ids: string[]) => onChange(ids.flatMap((id) => byId.get(id) ?? []));

  /**
   * สลับการ์ดแบบหน้าสติกเกอร์: ใบเดิมหุบ ใบใหม่ยืด พร้อมกัน 0.42 วิ และหัวการ์ดใบใหม่เลื่อนขึ้นไปชิดใต้ header
   * (ลอกจาก swap ใน stamp-products.tsx — แก้จังหวะให้แก้ทั้งสองที่)
   */
  const swap = (next: Panel) => {
    const prev = open;
    const focus = next ?? prev;
    if (!focus) return;
    const card = document.getElementById(CARD[focus]);
    if (!card) return;
    // จอ xl การ์ดใหญ่สูงคงที่ เลื่อนในกล่อง [data-ad-scroll] แทนทั้งหน้า → วัด/เลื่อนเทียบกล่องนั้น
    const box = card.closest<HTMLElement>('[data-ad-scroll]');
    const boxed = box !== null && getComputedStyle(box).overflowY === 'auto';
    const origin = () => (boxed ? box.getBoundingClientRect().top : 0);
    const scroll = (d: number) => (boxed ? (box.scrollTop += d) : window.scrollBy(0, d));
    const y0 = card.getBoundingClientRect().top - origin();
    const prevBody = prev && prev !== next ? document.getElementById(BODY[prev]) : null;
    const hPrev = prevBody?.offsetHeight ?? 0;

    flushSync(() => {
      setClosing(prev && prev !== next ? prev : null);
      setOpen(next);
    });

    const nextBody = next ? document.getElementById(BODY[next]) : null;
    const hNext = nextBody?.scrollHeight ?? 0;
    const yT = next ? (boxed ? 0 : parseFloat(getComputedStyle(card).scrollMarginTop) || 0) : y0;
    const root = document.documentElement;
    const D = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420;

    const set = (e: number) => {
      if (prevBody) prevBody.style.height = `${hPrev * (1 - e)}px`;
      if (nextBody) nextBody.style.height = `${hNext * e}px`;
      scroll(card.getBoundingClientRect().top - origin() - (y0 + (yT - y0) * e));
    };
    const finish = () => {
      for (const el of [prevBody, nextBody]) if (el) el.style.removeProperty('height');
      for (const el of [prevBody, nextBody]) if (el) el.style.removeProperty('overflow');
      flushSync(() => setClosing(null));
      scroll(card.getBoundingClientRect().top - origin() - yT);
      root.style.removeProperty('overflow-anchor');
    };

    root.style.overflowAnchor = 'none';
    for (const el of [prevBody, nextBody]) if (el) el.style.overflow = 'hidden';
    set(0);
    if (D === 0) {
      set(1);
      return finish();
    }
    let begin = -1;
    const step = (now: number) => {
      if (begin < 0) begin = now;
      const t = Math.min(1, (now - begin) / D);
      set(1 - Math.pow(1 - t, 4));
      if (t < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  };
  const toggle = (p: Exclude<Panel, null>) => swap(open === p ? null : p);
  const showing = (p: Exclude<Panel, null>) => open === p || closing === p;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <section id={CARD.picked} className="scroll-mt-[calc(65px+var(--bar-h)+16px)] rounded-lg border border-line bg-surface">
        <PanelHeader
          title={`สินค้าที่เลือก (${selected.length}/${max})`}
          open={open === 'picked'}
          showing={showing('picked')}
          onToggle={() => toggle('picked')}
          controls={BODY.picked}
          action={
            selected.length > 1 && (
              <Button type="button" variant="danger" size="sm" className={DANGER} onClick={() => onChange([])}>
                ถอดทั้งหมด
              </Button>
            )
          }
        />
        <div id={BODY.picked} hidden={!showing('picked')}>
          {showing('picked') &&
            (selected.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">ยังไม่ได้เลือกสินค้า — เพิ่มได้จากการ์ด &quot;เพิ่มสินค้า&quot; ด้านล่าง</p>
            ) : (
              <Sortable
                  className="divide-y divide-line"
                  onReorder={reorder}
                  items={selected.map((p) => ({
                    id: p.id,
                    node: (
                      <div data-sort-row={p.id} className="flex items-center gap-3 bg-surface py-3 pr-5 pl-3">
                        <DragHandle id={p.id} label={p.name} />
                        <Info p={p} />
                        <Button type="button" variant="danger" size="sm" className={DANGER} onClick={() => remove(p.id)}>
                          ถอด
                        </Button>
                      </div>
                    ),
                  }))}
                />
            ))}
        </div>
      </section>

      <section id={CARD.add} className="scroll-mt-[calc(65px+var(--bar-h)+16px)] rounded-lg border border-line bg-surface">
        <PanelHeader
          title={full ? `เพิ่มสินค้า · เลือกครบ ${max} ชิ้นแล้ว` : `เพิ่มสินค้า · เลือกได้อีก ${max - selected.length} ชิ้น`}
          open={open === 'add'}
          showing={showing('add')}
          onToggle={() => toggle('add')}
          controls={BODY.add}
        />
        <div id={BODY.add} hidden={!showing('add')}>
          {showing('add') && (
            <div className="flex flex-col">
              {/* มือถือ: ช่องค้นหาเต็มแถว หมวดอยู่บรรทัดถัดไป (เคียงกันแล้วช่องค้นหาเหลือ ~100px) */}
              <div className="flex flex-col gap-3 border-b border-line px-5 py-3 sm:flex-row">
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาสินค้า หรือรหัสสินค้า" aria-label="ค้นหาสินค้า" className="h-10 min-w-0 flex-1" />
                <Select
                  size="bar"
                  aria-label="หมวดหมู่"
                  value={cat}
                  onChange={setCat}
                  className="w-full shrink-0 sm:w-56"
                  options={[{ value: '', label: 'ทุกหมวดหมู่', icon: categoryOptionIcon() }, ...categories.map((c) => ({ value: c.id, label: c.name, icon: categoryOptionIcon(c.icon) }))]}
                />
              </div>
              {result && shown.length === 0 ? (
                <p className="px-5 py-4 text-sm text-muted">{pending ? 'กำลังค้นหา…' : 'ไม่พบสินค้าที่มีรูป หรือเลือกไว้ครบแล้ว'}</p>
              ) : (
                // 5 แถวพอดี (แถวละ 65 รวมเส้นคั่น · พี่ต่อ 2026-12-14) เลื่อนดูต่อในกล่อง · ไม่มีบรรทัดนับจำนวนท้ายการ์ด (การ์ดใหญ่สูง 700 พอดี)
                <ul ref={listRef} aria-label="ผลค้นหาสินค้า" aria-busy={pending || loadingMore} className={cn('max-h-[325px] divide-y divide-line overflow-y-auto', pending && 'opacity-60')}>
                  {shown.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                      <Info p={p} />
                      <Button type="button" variant="ok" size="sm" onClick={() => add(p)} disabled={full} title={full ? `เลือกได้ไม่เกิน ${max} ชิ้น — ถอดตัวเดิมก่อน` : undefined}>
                        เพิ่ม
                      </Button>
                    </li>
                  ))}
                  {loadingMore &&
                    [0, 1].map((i) => (
                      <li key={`bone-${i}`} data-bone aria-hidden className="flex items-center gap-3 px-5 py-3">
                        <Bone className="size-10 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Bone className="h-4 w-2/3" />
                          <Bone className="h-3 w-16" />
                        </div>
                      </li>
                    ))}
                  {/* จุดสังเกตท้ายรายการ — ไม่มีเส้นคั่นของตัวเอง */}
                  <li ref={tailRef} aria-hidden className="h-px border-0!" />
                </ul>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
