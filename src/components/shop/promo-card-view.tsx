'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, X } from 'lucide-react';
import type { PromotionType, PromotionScope } from '@/lib/types';
import { formatDateTime } from '@/lib/datetime';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/badge';
import { buttonStyles } from '@/components/ui/button';
import { PromoTypeIcon } from './promo-type-icon';
import { Countdown } from './countdown';

export interface PromoCardData {
  id: string;
  type: PromotionType;
  name: string;
  /**
   * คำอธิบายย่อ = ได้อะไร กับสินค้าไหน — บรรทัดใต้ชื่อบนการ์ด + ย่อหน้าแรกของป๊อปอัป
   * ไม่มีช่วงเวลา/เงื่อนไข เพราะป๊อปอัปมีหัวข้อ "ช่วงเวลา" และ "เงื่อนไข" อยู่แล้ว (พี่ต่อ 2026-12-14)
   */
  summary: string;
  discount: string;
  live: boolean;
  startsAt: string;
  endsAt: string;
  countdownInitial: string | null;
  /** สิทธิ์คงเหลือ · null = ไม่จำกัด */
  left: number | null;
  couponCode: string | null;
  scopeKind: PromotionScope['kind'];
  scopeItems: { label: string; sub: string; href: string }[];
  conditions: string[];
  href: string;
}

/**
 * การ์ดโปรโมชันแบบย่อ (พี่ต่อสั่ง): ชื่อ 1 บรรทัดตัดด้วย … · บรรทัด 2 = สถานะ · คำอธิบาย 2 บรรทัดตัดด้วย … · แถวล่างเหมือนเดิม
 * กดทั้งการ์ด → ป๊อปอัปรายละเอียดเต็ม (ช่วงเวลา · นับถอยหลัง · สิทธิ์ · เงื่อนไข · โค้ด (ก๊อปได้) · สินค้า/หมวดในโปร · ปุ่มดูสินค้า)
 */
export function PromoCardView({ data: d }: { data: PromoCardData }) {
  const [open, setOpen] = useState(false);
  const accent = d.type === 'bogo' ? 'bg-sea text-white' : 'bg-accent-soft text-accent';

  return (
    <>
      {/* opacity อยู่ที่กล่องนอก ให้ขอบโค้งตอนจมใต้แถบค้นหา (.card-cap) จางเท่าการ์ด */}
      <div data-reveal className={cn('card-cap-wrap flex min-w-0 flex-col', !d.live && 'opacity-80')}>
      <i aria-hidden className="card-cap" />
      <article
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn('group card-hover @container flex min-w-0 flex-1 cursor-pointer flex-col gap-3 rounded-card bg-surface p-5 border border-line')}
      >
        {/* ไอคอน 52 ใหญ่กว่าบล็อกชื่อ+สถานะ (24 + 4 + 20 = 48) นิดหน่อย ไม่ให้ข้อความดูล้นออกมา (พี่ต่อสั่ง) */}
        {/* การ์ดแคบกว่า 24rem: ป้ายส่วนลดลงไปอยู่บรรทัดสถานะ ไม่งั้นเบียดชื่อจนอ่านไม่ออก (พี่ต่อเจอบน iPad mini) — วัดจากการ์ดเอง ใช้ได้ทุกกริด */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <span className={cn('row-span-2 flex size-13 shrink-0 items-center justify-center rounded-xl', accent)} aria-hidden>
            <PromoTypeIcon type={d.type} className="size-6" />
          </span>
          <h3 className="col-span-2 truncate leading-6 font-bold transition-colors group-hover:text-aqua-deep @min-[24rem]:col-span-1" title={d.name}>
            {d.name}
          </h3>
          <span className={cn('col-start-3 row-start-2 flex h-5 items-center rounded-lg px-2 text-sm font-bold whitespace-nowrap @min-[24rem]:row-span-2 @min-[24rem]:row-start-1 @min-[24rem]:h-auto @min-[24rem]:px-3 @min-[24rem]:py-1.5 @min-[24rem]:text-lg', accent)}>
            {d.discount}
          </span>
          <div className="col-start-2 row-start-2 flex h-5 min-w-0 items-center overflow-hidden whitespace-nowrap">{d.live ? <Badge tone="ok">กำลังใช้งาน</Badge> : <Badge tone="info">เร็ว ๆ นี้</Badge>}</div>
        </div>
        {/* คำอธิบาย 1 บรรทัด ตัด … (ทำอะไร) — ช่วงเวลา/เงื่อนไขไม่โชว์บนการ์ดแล้ว (พี่ต่อ: การ์ดแน่นไป) ดูในป๊อปอัป */}
        <p className="min-w-0 truncate text-sm leading-6 text-muted" title={d.summary}>
          {d.summary}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          {/* ไม่ซ้ำ "ถึง วันที่" — ช่วงเวลาอยู่บรรทัด 2 แล้ว */}
          <Countdown to={d.live ? d.endsAt : d.startsAt} initial={d.countdownInitial} prefix={d.live ? 'เหลืออีก' : 'เริ่มใน'} />
          {d.left !== null && <span className={cn(d.left <= 5 && 'font-semibold text-accent')}>เหลือ {d.left} สิทธิ์</span>}
          {!d.couponCode && (
            <Link href={d.href} onClick={(e) => e.stopPropagation()} className="ml-auto font-semibold text-brand hover:underline">
              ดูสินค้าในโปร
            </Link>
          )}
        </div>
      </article>
      </div>

      {open && <PromoDialog data={d} onClose={() => setOpen(false)} />}
    </>
  );
}

function PromoDialog({ data: d, onClose }: { data: PromoCardData; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const accent = d.type === 'bogo' ? 'bg-sea text-white' : 'bg-accent-soft text-accent';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const copy = async () => {
    if (!d.couponCode) return;
    try {
      await navigator.clipboard.writeText(d.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  // portal ไป body — ถ้าอยู่ในการ์ด (opacity / ท่า reveal / แถวเลื่อนข้างหน้าแรก) fixed ถูกขังในกรอบการ์ด ม่านมืดไม่เต็มจอ (พี่ต่อ 2026-12-14)
  // z-70 ทับเส้น TopLine (z-60) และแถบล่างมือถือด้วย
  return createPortal(
    // event ใน portal ยังวิ่งขึ้นตาม React tree ถึง onClick/onKeyDown ของการ์ด — ไม่กันไว้ กดปิดแล้วการ์ดเปิดป๊อปอัปใหม่ทันที
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4" role="presentation" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => {
        // กันแล้ว Esc ไม่ถึงตัวฟังที่ document (ตอนโฟกัสอยู่ในป๊อปอัป) — ปิดที่นี่แทน
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}>
      <button type="button" aria-label="ปิด" onClick={onClose} className="absolute inset-0 bg-ink/60" />
      <div role="dialog" aria-modal="true" aria-labelledby={`promo-dialog-${d.id}`} className="relative flex max-h-[calc(100dvh-32px)] w-full max-w-lg flex-col overflow-hidden rounded-card bg-surface shadow-xl">
        <button type="button" onClick={onClose} aria-label="ปิด" className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full bg-surface-alt text-ink hover:bg-line">
          <X className="size-5" aria-hidden />
        </button>
        <div className="overflow-y-auto p-5 sm:p-6">
          {/* ไอคอนสูงเท่า 2 บรรทัดขวา (ชื่อ 28 + ช่อง 4 + ชิป 24 = 56) · บรรทัด 2 = ส่วนลดแล้วค่อยสถานะ — พี่ต่อสั่ง */}
          <div className="flex items-start gap-3 pr-10">
            <span className={cn('flex size-14 shrink-0 items-center justify-center rounded-xl', accent)} aria-hidden>
              <PromoTypeIcon type={d.type} className="size-7" />
            </span>
            <div className="min-w-0 flex-1">
              <MarqueeTitle id={`promo-dialog-${d.id}`} text={d.name} />
              <div className="mt-1 flex h-6 flex-wrap items-center gap-2">
                <span className={cn('rounded-lg px-2.5 py-0.5 text-sm font-bold', accent)}>{d.discount}</span>
                {d.live ? <Badge tone="ok">กำลังใช้งาน</Badge> : <Badge tone="info">เร็ว ๆ นี้</Badge>}
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6">{d.summary}</p>

          {d.couponCode && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-accent-soft/50 px-3 py-2 text-sm border border-dashed border-accent">
              <span className="text-muted">ระบุโค้ด</span>
              <code className="rounded bg-surface px-2 py-0.5 font-mono text-base font-bold tracking-wider text-accent">{d.couponCode}</code>
              <button type="button" onClick={copy} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-surface hover:text-ink">
                {copied ? <Check className="size-3.5 text-ok-ink" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
              </button>
            </div>
          )}

          <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">ช่วงเวลา</dt>
              <dd>
                {formatDateTime(d.startsAt)} – {formatDateTime(d.endsAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{d.live ? 'เวลาที่เหลือ' : 'เริ่มใน'}</dt>
              <dd>
                <Countdown to={d.live ? d.endsAt : d.startsAt} initial={d.countdownInitial} prefix="" />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">สิทธิ์คงเหลือ</dt>
              <dd className={cn(d.left !== null && d.left <= 5 && 'font-semibold text-accent')}>{d.left === null ? 'ไม่จำกัด' : `${d.left} สิทธิ์`}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">ใช้กับ</dt>
              <dd>{d.scopeKind === 'all' ? 'สินค้าทั้งร้าน' : d.scopeKind === 'categories' ? `หมวดหมู่ที่ร่วมรายการ (${d.scopeItems.length})` : `สินค้าที่ร่วมรายการ (${d.scopeItems.length})`}</dd>
            </div>
          </dl>

          {d.conditions.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">เงื่อนไข</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {d.conditions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {d.scopeItems.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">{d.scopeKind === 'categories' ? 'หมวดหมู่ที่ร่วมรายการ' : 'สินค้าที่ร่วมรายการ'}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {d.scopeItems.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className="card-hover inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5 text-sm border border-line">
                      <span className="font-medium">{it.label}</span>
                      <span className="text-xs text-muted">{it.sub}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {/* ปุ่มชิดขวา · ปุ่มหลัก "ดูสินค้าในโปร" อยู่ขวาสุด (พี่ต่อสั่ง) */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4 sm:px-6">
          <button type="button" onClick={onClose} className={buttonStyles({ variant: 'secondary' })}>
            ปิด
          </button>
          <Link href={d.href} className={buttonStyles()}>
            ดูสินค้าในโปร
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** ระยะห่างระหว่างชื่อกับสำเนาที่วิ่งตามมา (px) */
const MARQUEE_GAP = 48;

/**
 * ชื่อโปรในป๊อปอัป 1 บรรทัด — ยาวเกินกล่องวิ่งจากขวาไปซ้ายวนต่อเนื่อง (พี่ต่อ 2026-12-30)
 * พักที่ต้นชื่อก่อนวิ่งทุกรอบให้อ่านคำแรกทัน · สำเนาต่อท้ายทำให้รอยต่อรอบไม่กระโดด · ลดการเคลื่อนไหว = ตัด … แทน
 */
function MarqueeTitle({ id, text }: { id: string; text: string }) {
  const boxRef = useRef<HTMLHeadingElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(false);

  // วัดว่าล้นไหมก่อนวาด ไม่งั้นเห็นชื่อถูกตัดแวบก่อนสำเนาโผล่
  useLayoutEffect(() => {
    const box = boxRef.current;
    const first = trackRef.current?.firstElementChild as HTMLElement | null;
    if (!box || !first) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const measure = () => setRun(!reduce.matches && first.getBoundingClientRect().width > box.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    reduce.addEventListener('change', measure);
    return () => {
      ro.disconnect();
      reduce.removeEventListener('change', measure);
    };
  }, [text]);

  useEffect(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!run || !track || !first) return;
    const shift = first.offsetWidth + MARQUEE_GAP;
    const hold = 1500;
    const duration = hold + (shift / 40) * 1000; // ~40px/วิ อ่านทัน
    const anim = track.animate(
      [
        { transform: 'translateX(0)', offset: 0 },
        { transform: 'translateX(0)', offset: hold / duration },
        { transform: `translateX(-${shift}px)`, offset: 1 },
      ],
      { duration, iterations: Infinity },
    );
    return () => anim.cancel();
  }, [run, text]);

  return (
    <h2 ref={boxRef} id={id} title={text} className={cn('overflow-hidden text-lg font-bold leading-7 whitespace-nowrap', run ? '-ml-0.5 pl-0.5' : 'truncate')}>
      <span ref={trackRef} className={cn(run && 'inline-flex will-change-transform')} style={run ? { gap: MARQUEE_GAP } : undefined}>
        <span>{text}</span>
        {run && <span aria-hidden>{text}</span>}
      </span>
    </h2>
  );
}
