'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { SEARCH_BOX_EVENT } from './search-keyboard';

/**
 * ตอนค้นหาบนมือถือ ไอคอนโปรไฟล์ก้มหน้ามองช่องพิมพ์ (พี่ต่อสั่ง 2026-12-09 — เลิกถือแว่นขยายแล้ว)
 * ว่าง = ยืนปกติ (พี่ต่อ: ไม่ต้องก้มมองตอนว่าง) · เริ่มพิมพ์ถึงก้มมอง โยกหัวช้า ๆ · หยุดพิมพ์ก้มค้างรอผลจริงจากหน้าค้นหา (data-search-result):
 * เจอ = ตัวเด้งมีประกาย · ไม่เจอ = ส่ายหัว เหงื่อหยด — ต้องต่างกันชัดเจน · จบแล้วค่อย ๆ ยืนตรง (is-settle-*) ไม่กระตุก
 * ท่าอยู่ใน app/side-icons.css (.lens-guy)
 * ไอคอนในช่องค้นหาต้องนิ่ง
 */
const TYPING_MS = 650;
const RESULT_WAIT_MS = 6000;
const REACT_MS = 1300;

/** ช่องที่กำลังใช้พิมพ์: ช่องตัวแทนตอนหน้ายังไม่มา หรือช่องจริงในหน้า /search */
const searchInput = () =>
  (document.getElementById('search-keyboard-holder') ?? document.querySelector('input[aria-label="ค้นหาทั้งเว็บ"]')) as HTMLInputElement | null;

export function SearchLens() {
  const pathname = usePathname();
  const guy = useRef<SVGSVGElement>(null);
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    const root = guy.current;
    if (!root) return;
    let raf = 0;
    let typing = 0;
    let poll = 0;
    let react = 0;
    let settle = 0;
    // คืนไอคอนเฉพาะตอนที่เราเป็นคนซ่อน — คนเข็นรถ (walk-cart-out) ก็ซ่อนไอคอนเดียวกันตอนเปลี่ยนไปหน้าชำระเงิน
    let took = false;

    const place = () => {
      raf = 0;
      const person = document.querySelector<HTMLElement>('[data-profile-icon]');
      const at = person?.querySelector('svg')?.getBoundingClientRect();
      const box = searchInput()?.getBoundingClientRect();
      const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      const show = Boolean(at?.width && box?.width && box.bottom > header);
      if (show && at && box) {
        Object.assign(root.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
        // หันหน้าไปทางช่องพิมพ์: ช่องอยู่ซ้ายก็เอียงซ้าย
        root.style.setProperty('--look', String(box.left + 22 < at.left + at.width / 2 ? -1 : 1));
      }
      root.style.visibility = show ? 'visible' : 'hidden';
      // ถอดคลาสตอนซ่อน เปิดค้นหาครั้งหน้าจะได้ก้มมองใหม่
      root.classList.toggle('is-out', show);
      if (!show) root.classList.remove('is-looking', 'is-typing', 'is-found', 'is-none', 'is-settle-up', 'is-settle-down');
      if (person && (show || took)) {
        person.style.visibility = show ? 'hidden' : '';
        took = show;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };

    /** เลิกก้มมอง: ค่อย ๆ ยืนตรงจากท่าที่ค้างอยู่ (up = ท่าเจอ, down = ท่าก้ม/ส่ายหัว) */
    const relax = (from: 'up' | 'down') => {
      root.classList.remove('is-looking', 'is-typing', 'is-found', 'is-none');
      root.classList.add(`is-settle-${from}`);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => root.classList.remove('is-settle-up', 'is-settle-down'), 500);
    };
    /** หยุดพิมพ์แล้ว รอหน้าค้นหาส่งผลของคำนี้มา (เทียบ data-search-q กับคำในช่อง กันเอาผลของคำเก่า) */
    const awaitResult = () => {
      window.clearInterval(poll);
      const started = Date.now();
      poll = window.setInterval(() => {
        const q = searchInput()?.value.trim();
        const page = document.querySelector<HTMLElement>('[data-search-result]');
        if (!q || Date.now() - started > RESULT_WAIT_MS) {
          window.clearInterval(poll);
          relax('down');
          return;
        }
        if (page?.dataset.searchQ !== q) return;
        window.clearInterval(poll);
        const none = page.dataset.searchResult === 'none';
        root.classList.remove('is-found', 'is-none');
        // บังคับ reflow ให้ท่าเล่นใหม่ได้แม้คลาสเดิมซ้ำ
        void root.getBoundingClientRect();
        root.classList.add(none ? 'is-none' : 'is-found');
        window.clearTimeout(react);
        react = window.setTimeout(() => relax(none ? 'down' : 'up'), REACT_MS);
      }, 100);
    };
    const onInput = (e: Event) => {
      wake();
      if (e.target !== searchInput()) return;
      window.clearTimeout(typing);
      window.clearTimeout(react);
      window.clearTimeout(settle);
      window.clearInterval(poll);
      root.classList.remove('is-found', 'is-none', 'is-settle-up', 'is-settle-down');
      root.classList.add('is-looking', 'is-typing');
      typing = window.setTimeout(() => {
        root.classList.remove('is-typing');
        awaitResult();
      }, TYPING_MS);
    };
    kick.current = wake;
    document.addEventListener('input', onInput);
    document.addEventListener('focusin', wake);
    window.addEventListener(SEARCH_BOX_EVENT, wake);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    wake();
    return () => {
      document.removeEventListener('input', onInput);
      document.removeEventListener('focusin', wake);
      window.removeEventListener(SEARCH_BOX_EVENT, wake);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      window.clearTimeout(typing);
      window.clearTimeout(react);
      window.clearTimeout(settle);
      window.clearInterval(poll);
      cancelAnimationFrame(raf);
      raf = 0;
    };
  }, []);

  useEffect(() => {
    kick.current();
  }, [pathname]);

  return (
    <svg
      ref={guy}
      aria-hidden
      data-search-lens
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lens-guy pointer-events-none invisible fixed z-[45] overflow-visible text-ink md:hidden"
    >
      {/* ทั้งตัวโยกเอนเบา ๆ (lg-sway) หัวขยับต่างจังหวะ ให้ดูมีชีวิตไม่เป็นรอบเดียวกัน */}
      <g className="lg-sway">
        <path className="lg-body" d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle className="lg-head" cx="12" cy="7" r="4" />
      </g>
      {/* ไม่เจอ: เหงื่อหยด */}
      <path className="lg-drop text-aqua-deep" d="M18 1.6c1 1.3 1.5 2 1.5 2.7a1.5 1.5 0 0 1-3 0c0-.7.5-1.4 1.5-2.7z" strokeWidth="1.1" fill="currentColor" fillOpacity="0.35" />
      {/* เจอ: ประกาย */}
      <g className="lg-spark text-aqua-deep" stroke="currentColor" strokeWidth="1.3">
        <path d="M4.2 1.2v3M2.7 2.7h3" />
        <path d="M19.8 .4v2.6M18.5 1.7h2.6" />
        <path d="M21.4 9.4v2.2M20.3 10.5h2.2" />
      </g>
    </svg>
  );
}
