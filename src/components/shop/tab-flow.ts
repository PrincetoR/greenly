'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * สีของแท็บที่เลือกไหลจากเมนูเก่าไปเมนูใหม่แบบนาฬิกาทรายแนวนอน (พี่ต่อสั่ง 2026-12-08)
 *
 * เบราว์เซอร์ไม่บอกเปอร์เซ็นต์การโหลดหน้า (ไม่รู้ขนาดข้อมูลล่วงหน้า) จึงไหลตามเวลาที่รอจริง: ช้าลงเรื่อย ๆ และค้างไม่เกิน 90%
 * หน้ามาถึงเมื่อไหร่ค่อยไหลที่เหลือจนเต็ม — เนื้อหาไม่ถูกหน่วงรอแอนิเมชัน
 * ยกเว้นเข้าค้นหา: ช่องค้นหาขึ้นตั้งแต่ตอนแตะ (search-keyboard) สีจึงถือว่าถึงแล้ว ไม่รอเซิร์ฟเวอร์
 * ออกจากค้นหา: วงกลมตกลงมาทั้งสีแล้วแปลงเป็นเม็ดยาก่อนไหล (drop) · เข้าค้นหา: ไหลถึงกลางแล้วเด้งขึ้นเป็นวงกลมเลย ไม่แวะเป็นเม็ดยา (rise)
 *
 * วาดด้วย clip-path ของชั้นสีชั้นเดียวที่มีไอคอนสีขาวอยู่ข้างใน ไอคอนจึงขาวเฉพาะส่วนที่สีไหลผ่าน
 * สถานะอยู่นอก component เพราะข้าม layout (หลังบ้าน↔ร้าน) แถบถูกสร้างใหม่ ต้องไหลต่อจากเดิม
 */
const SLOTS = 5;
const SEARCH = 2;
// หน้ามาแล้วสีต้องตามถึงแทบทันที — ช่วงเหล่านี้สั้นไว้ (พี่ต่อสั่ง 2026-12-08)
const MORPH_MS = 110;
const FINISH_MS = 90;
const RISE_MS = 170;
/** สีถึงปุ่มค้นหาพอให้เด้งขึ้นได้ ไม่ต้องรอไหลครบ */
const POP_AT = 0.5;
// เท่ากันค้างของ TopLine/SlowNavigation (เดิม 20 วิ — 2G หน้ายังไม่มา สีก็ถอยกลับเมนูเดิม)
const GIVE_UP_MS = 60000;
const PILL_W = 64;
const PILL_H = 36;
/** ครึ่งความสูงของเส้นที่บีบสุด — หัวเริ่มและหางจบเป็นเส้นขนาดนี้ */
const WAIST = 2.5;
/** สีไหลไปเท่านี้แล้วหางเริ่มวิ่งตามเข้าปลายทาง */
const CLOSE_AT = 0.7;
/** กึ่งกลางแถวไอคอน และระยะที่ชั้นสียื่นเหนือแถบ (ให้วาดวงค้นหาที่ลอยอยู่ได้) */
const ROW_Y = 36;
export const LIFT = 40;

type Phase = 'rest' | 'drop' | 'loading' | 'finishing' | 'rise';
type Flow = { from: number | null; to: number | null; p: number; phase: Phase; since: number; base: number; arrived: boolean };
const flow: Flow = { from: null, to: null, p: 1, phase: 'rest', since: 0, base: 0, arrived: false };
let settled = false;

const set = (next: Partial<Flow>) => Object.assign(flow, next, next.phase ? { since: performance.now() } : null);

/** ตอนนี้สีกองอยู่ฝั่งไหนเป็นส่วนใหญ่ */
const heavy = () => (flow.p < 0.5 ? flow.from : flow.to);

function begin(to: number | null) {
  const from = heavy();
  if (flow.phase === 'rest' ? from === to : flow.to === to) return false;
  const fromOrb = flow.phase === 'rest' && from === SEARCH;
  set({ from, to, p: 0, base: 0, arrived: false, phase: fromOrb ? 'drop' : 'loading' });
  return true;
}

function arrive(to: number | null) {
  if (flow.to !== to) {
    // เปลี่ยนหน้าที่จับตอนเริ่มไม่ได้ (ย้อนกลับ/redirect)
    if (begin(to)) arrive(to);
    return;
  }
  if (flow.phase === 'loading') set({ phase: 'finishing', base: flow.p });
  else if (flow.phase === 'drop') flow.arrived = true;
}

const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const gentle = (k: number) => (1 - Math.cos(Math.PI * k)) / 2;
/** เลยเป้านิดหนึ่งแล้วเด้งกลับ */
const back = (k: number) => 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2;

function step(now: number) {
  const t = now - flow.since;
  if (flow.phase === 'drop' && t >= MORPH_MS) set({ phase: flow.arrived ? 'finishing' : 'loading' });
  else if (flow.phase === 'loading') {
    flow.p = 0.9 * (1 - Math.exp(-t / 900));
    if (t > GIVE_UP_MS) set({ to: flow.from, p: 1, phase: 'rest' });
  } else if (flow.phase === 'finishing') {
    // จังหวะนุ่ม ไม่พุ่งตอนท้าย ให้เห็นหางเรียวเป็นเส้นก่อนปิด
    const k = Math.min(1, t / (FINISH_MS + 50 * (1 - flow.base)));
    flow.p = flow.base + (1 - flow.base) * gentle(k);
    if (flow.to === SEARCH && flow.p >= POP_AT) set({ phase: 'rise', base: flow.p });
    else if (k >= 1) set({ p: 1, phase: 'rest' });
  } else if (flow.phase === 'rise' && t >= RISE_MS) set({ p: 1, phase: 'rest' });
}

/** เม็ดยา/วงกลม (กว้างเท่าสูง = วงกลม) */
const capsule = (x: number, y: number, w: number, h: number) => {
  const r = h / 2;
  const s = Math.max(0, w / 2 - r);
  return `M${x - s},${y - r}H${x + s}A${r},${r} 0 0 1 ${x + s},${y + r}H${x - s}A${r},${r} 0 0 1 ${x - s},${y - r}Z`;
};

type End = { x: number; hw: number; hh: number };

/**
 * นาฬิกาทรายแนวนอน: ขอบโค้งสอบจากกระเปาะซ้าย บีบเล็กตรงกลาง แล้วบานออกเป็นกระเปาะขวา (a อยู่ซ้าย b อยู่ขวาเสมอ)
 * ยิ่งสองกระเปาะอยู่ห่างกันคอยิ่งเล็ก พอห่างหนึ่งช่องคอเล็กสุด — เข้า/ออกจากเม็ดยาจึงต่อเนื่อง ไม่กระโดด
 */
function hourglass(a: End, b: End, col: number, y: number): string {
  const gap = b.x - a.x;
  const big = Math.max(a.hh, b.hh);
  if (gap < 1) return capsule(a.x, y, 2 * Math.max(a.hw, b.hw), 2 * big);
  const waist = big + (WAIST - big) * inOut(Math.min(1, gap / col));
  const mid = (a.x + b.x) / 2;
  const k = gap * 0.26;
  const la = a.x - (a.hw - a.hh);
  const rb = b.x + (b.hw - b.hh);
  return (
    `M${a.x},${y - a.hh}` +
    `C${a.x + k},${y - a.hh} ${mid - k},${y - waist} ${mid},${y - waist}C${mid + k},${y - waist} ${b.x - k},${y - b.hh} ${b.x},${y - b.hh}` +
    `H${rb}A${b.hh},${b.hh} 0 0 1 ${rb},${y + b.hh}H${b.x}` +
    `C${b.x - k},${y + b.hh} ${mid + k},${y + waist} ${mid},${y + waist}C${mid - k},${y + waist} ${a.x + k},${y + a.hh} ${a.x},${y + a.hh}` +
    `H${la}A${a.hh},${a.hh} 0 0 1 ${la},${y - a.hh}Z`
  );
}

/**
 * ช่วงปิดท้าย: เม็ดปลายทาง + หางเรียวที่ถูกดูดเข้าไป · หางคงเล็กตลอด (ปลายอ้วนจะเป็นตุ่ม)
 * ขอบหางไปจบแบบสัมผัสกับหัวกลมของเม็ด จึงไม่เกิดรอยหยัก · f 0→1 = ปลายหางจาก tipFrom เข้าจนหายในเม็ด
 */
function closing(tipFrom: number, to: End, f: number, y: number): string {
  const body = capsule(to.x, y, 2 * to.hw, 2 * to.hh);
  const dir = Math.sign(to.x - tipFrom) || 1;
  const core = to.x - dir * (to.hw - to.hh);
  const tip = tipFrom + (core - tipFrom) * f;
  // จุดสัมผัสบนหัวกลมด้านหาง (70° จากแนวนอน)
  const px = core - dir * to.hh * 0.342;
  const ph = to.hh * 0.94;
  const len = (px - tip) * dir;
  if (len <= 0) return body;
  const g = Math.min(len * 0.45, to.hh);
  const c1 = tip + dir * len * 0.5;
  const c2 = px - dir * g * 0.94;
  const h2 = ph - g * 0.342;
  const w = WAIST * Math.min(1, len / to.hh);
  // subpath ต้องวนตามเข็มเหมือนเม็ด ไม่งั้นส่วนที่ซ้อนกันกลายเป็นรู — จึงเขียนแยกตามทิศ
  const tail =
    dir > 0
      ? `M${tip},${y - w}C${c1},${y - w} ${c2},${y - h2} ${px},${y - ph}V${y + ph}C${c2},${y + h2} ${c1},${y + w} ${tip},${y + w}A${w},${w} 0 0 1 ${tip},${y - w}Z`
      : `M${px},${y - ph}C${c2},${y - h2} ${c1},${y - w} ${tip},${y - w}A${w},${w} 0 0 1 ${tip},${y + w}C${c1},${y + w} ${c2},${y + h2} ${px},${y + ph}Z`;
  return body + tail;
}

/** รูปของสีในเฟรมนี้ + ระยะที่ไอคอนค้นหาสีขาวต้องเลื่อนตามวง */
function frame(width: number): { d: string; searchY: number } {
  const col = width / SLOTS;
  const x = (i: number) => (i + 0.5) * col;
  const W = Math.min(PILL_W, col - 4);
  const y = ROW_Y + LIFT;
  const { from, to, p, phase } = flow;

  // ก้อนที่มีสีส่วน share ของทั้งหมด · min = ขนาดตอนแทบไม่มีสี · round = ปลายทางค้นหาเป็นวง ไม่เป็นเม็ดยา
  const end = (at: number, share: number, min: number, round = false): End => {
    const hh = min + (PILL_H / 2 - min) * share ** 1.3;
    return { x: at, hh, hw: round ? hh : hh + (W / 2 - PILL_H / 2) * share };
  };
  // เส้นนาฬิกาทรายเริ่มจากกึ่งกลางกระเปาะ จึงต้องรวมตัวกระเปาะเองด้วย ไม่งั้นตอนสองฝั่งชิดกันเหลือครึ่งเดียว
  // (ยิ่งห่างกันกระเปาะด้านในยิ่งกลมสั้น จนซ่อนอยู่ในส่วนโค้ง · subpath ทิศเดียวกันจึงรวมเป็นรูปเดียว)
  const join = (from: End, to: End) => {
    const [a, b] = from.x < to.x ? [from, to] : [to, from];
    const near = 1 - Math.min(1, (b.x - a.x) / col);
    const bulb = (e: End) => capsule(e.x, y, 2 * (e.hh + (e.hw - e.hh) * near), 2 * e.hh);
    return hourglass(a, b, col, y) + bulb(a) + bulb(b);
  };

  if (phase === 'drop') {
    const k = inOut(Math.min(1, (performance.now() - flow.since) / MORPH_MS));
    // แตะพื้นแล้วแบนนิด ๆ ให้ดูเป็นของเหลว
    const squash = Math.sin(Math.PI * Math.max(0, (k - 0.65) / 0.35)) * 0.12;
    const w = (PILL_W + (W - PILL_W) * k) * (1 + squash);
    const h = (PILL_W + (PILL_H - PILL_W) * k) * (1 - squash);
    return { d: capsule(x(SEARCH), LIFT + ROW_Y * k, w, h), searchY: -ROW_Y * (1 - k) };
  }

  if (phase === 'rise') {
    const t = Math.min(1, (performance.now() - flow.since) / RISE_MS);
    const up = back(t);
    const r0 = end(0, flow.base, WAIST).hh;
    const r = r0 + (PILL_W / 2 - r0) * up;
    let d = capsule(x(SEARCH), y - ROW_Y * up, 2 * r, 2 * r);
    // หางที่เหลือถูกดูดเข้าจุดกลาง เรียวลงจนหมดระหว่างวงเด้งขึ้น
    const left = 1 - t / 0.5;
    if (from !== null && left > 0) {
      const tail = end(x(SEARCH) + (x(from) - x(SEARCH)) * gentle(left), (1 - flow.base) * left, WAIST * left);
      d += join(tail, { x: x(SEARCH), hh: WAIST * left, hw: WAIST * left });
    }
    return { d, searchY: -ROW_Y * up };
  }

  if (from === null || to === null) {
    const at = from ?? to;
    const share = from === null ? p : 1 - p;
    if (at === null || share < 0.01) return { d: capsule(0, y, 0, 0), searchY: 0 };
    const e = end(x(at), share, 0);
    return { d: capsule(e.x, y, 2 * e.hw, 2 * e.hh), searchY: 0 };
  }
  const dist = x(to) - x(from);
  const target = (at: number) => end(at, p, WAIST, to === SEARCH);
  // หัวยืดเป็นเส้นเล็กไปถึงปลายทางก่อน แล้วปลายทางค่อยพอง · ต้นทางเรียวจนเหลือเท่าเส้นตรงจุดเริ่มปิดท้ายพอดี
  if (p < CLOSE_AT) {
    const head = x(from) + dist * gentle(Math.min(1, p / 0.4));
    return { d: join(end(x(from), 1 - p / CLOSE_AT, WAIST), target(head)), searchY: 0 };
  }
  return { d: closing(x(from), target(x(to)), gentle((p - CLOSE_AT) / (1 - CLOSE_AT)), y), searchY: 0 };
}

/**
 * @param layer ชั้นสีที่จะถูกตัดเป็นรูปที่ไหล · searchIcon ไอคอนค้นหาสีขาวในชั้นนั้น · slotFor ช่อง 0–4 ของ pathname
 * คืน airborne = วงค้นหากำลังตก/เด้ง (ชั้นสีวาดไอคอนค้นหาเอง) · lit = ช่องที่เลือกตอนนิ่ง · hole = ต้องเปิดช่องใสรอบวงค้นหา
 */
export function useTabFlow(
  layer: RefObject<HTMLDivElement | null>,
  searchIcon: RefObject<HTMLDivElement | null>,
  pathname: string,
  slotFor: (path: string) => number | null,
) {
  const active = slotFor(pathname);
  const [phase, setPhase] = useState<Phase>('rest');
  const [target, setTarget] = useState<number | null>(null);
  const kick = useRef<() => void>(() => {});
  const slot = useRef(slotFor);
  useEffect(() => {
    slot.current = slotFor;
  });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      step(performance.now());
      setPhase(flow.phase);
      setTarget(flow.to);
      const el = layer.current;
      const flowing = flow.phase !== 'rest';
      // เฟรมสุดท้ายก่อนนิ่งต้องวาดให้ครบ (ยกเว้นเข้าค้นหา เฟรมลอยสุดท้ายคือวงเต็มอยู่แล้ว) แล้วค้างไว้จน React วาดท่านิ่งเสร็จ ไม่งั้นกะพริบ
      if (el && (flowing || (el.style.visibility === 'visible' && flow.to !== SEARCH))) {
        const { d, searchY } = frame(el.clientWidth || el.parentElement?.clientWidth || 0);
        el.style.clipPath = `path('${d}')`;
        // แสดงเองตรงนี้ ไม่รอ React วาดรอบใหม่ ไม่งั้นเฟรมแรกว่าง
        el.style.visibility = 'visible';
        if (searchIcon.current) searchIcon.current.style.translate = `0 ${searchY}px`;
        if (flowing) raf = requestAnimationFrame(tick);
      }
    };
    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const start = (href: string) => {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const to = slot.current(url.pathname);
      // กดเมนูของหน้าที่ยังอยู่ = ยกเลิกการไปหน้าอื่น url จะไม่เปลี่ยน ต้องถือว่าถึงเลย
      const here = url.pathname === location.pathname;
      if (!begin(to)) return;
      if (here || to === SEARCH) arrive(to);
      kick.current();
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest('a[href]');
      if (a && a.getAttribute('target') !== '_blank' && !a.hasAttribute('download')) start((a as HTMLAnchorElement).href);
    };
    const onStart = (e: Event) => start((e as CustomEvent<string>).detail);
    document.addEventListener('click', onClick);
    window.addEventListener('nav:start', onStart);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('nav:start', onStart);
      cancelAnimationFrame(raf);
    };
  }, [layer, searchIcon]);

  useEffect(() => {
    if (!settled || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set({ from: active, to: active, p: 1, phase: 'rest' });
      settled = true;
    } else arrive(active);
    kick.current();
  }, [pathname, active]);

  // ท่านิ่งอยู่บน DOM แล้วค่อยซ่อนชั้นสี
  useLayoutEffect(() => {
    if (phase === 'rest') layer.current?.style.removeProperty('visibility');
  }, [phase, layer]);

  const flowing = phase !== 'rest';
  // หน้าค้นหายังไม่มาจากเซิร์ฟเวอร์แต่ช่องขึ้นแล้ว ปุ่มค้นหาต้องลอยค้าง ไม่เด้งกลับไปเมนูเดิม
  const lit = flowing ? null : target === SEARCH ? SEARCH : active;
  return { airborne: phase === 'drop' || phase === 'rise', lit, hole: lit === SEARCH || phase === 'rise' };
}
