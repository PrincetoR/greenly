'use client';

import { useEffect } from 'react';

const SEL = '.cap, .card-cap-wrap';

/**
 * ขอบโค้งตอนการ์ดจม (globals.css `.cap` / `.card-cap-wrap`): ช่วงท้ายที่การ์ดเหลือเตี้ยกว่า 2 เท่าของมุมโค้ง
 * โค้งบน (แถบ sticky) กับโค้งล่างของการ์ดชนกันเป็นปลายแหลม (พี่ต่อ 2026-12-11: เห็นเส้นแลบ) → ย่อมุมเหลือครึ่งความสูงที่เหลือ
 * ตำแหน่งแถบยังเป็น sticky ของเบราว์เซอร์ล้วน ที่นี่ปรับแค่รัศมี และดูเฉพาะการ์ดที่อยู่แถบบนจอ (IntersectionObserver) ไม่วัดทุกใบทุกเฟรม
 */
export function CardCapRadius() {
  useEffect(() => {
    const root = document.documentElement;
    const near = new Set<HTMLElement>();
    const shrunk = new Set<HTMLElement>();
    let frame = 0;

    const twin = (el: HTMLElement) => (el as HTMLElement & { capTwin?: HTMLElement }).capTwin;
    const reset = (el: HTMLElement) => {
      el.style.removeProperty('--cap-r');
      el.style.removeProperty('--cap-h');
      twin(el)?.style.removeProperty('--cap-r');
    };

    const cutOf = (el: HTMLElement) => {
      const cap = el.classList.contains('cap') ? getComputedStyle(el, '::before') : el.querySelector(':scope > .card-cap') && getComputedStyle(el.querySelector(':scope > .card-cap')!);
      if (!cap || cap.display === 'none') return null;
      return parseFloat(cap.top);
    };

    const update = () => {
      frame = 0;
      const r = parseFloat(getComputedStyle(root).getPropertyValue('--radius')) || 6;
      for (const el of near) {
        const cut = cutOf(el);
        const h = cut == null ? Infinity : el.getBoundingClientRect().bottom - cut;
        if (h < 2 * r && h > 0) {
          // พิกเซลเต็ม — รัศมีมีเศษ ปลายโค้งกับเส้นบนต่อกันไม่สนิท เห็นรอยแหว่ง
          el.style.setProperty('--cap-r', `${Math.max(1, Math.floor(h / 2))}px`);
          // แถบสูงไม่เกินส่วนที่เหลือ ไม่งั้นห้อยเลยขอบล่างเป็นเส้นงุ้ม (ใช้แทน clip-path ที่ทำให้รูปไม่ขึ้น)
          el.style.setProperty('--cap-h', `${Math.max(1, Math.floor(Math.min(r, h)))}px`);
          // เงาการ์ดในแถวเลื่อนข้าง (HScroller) — มุมล่างของการ์ดจริงต้องย่อตามด้วย
          twin(el)?.style.setProperty('--cap-r', `${Math.max(1, Math.floor(h / 2))}px`);
          shrunk.add(el);
        } else if (h <= 0) {
          // การ์ดพ้นเส้นตัดไปทั้งใบ: แถบ sticky ติดขอบล่างกล่อง แต่ margin ติดลบทำให้มันยื่นใต้การ์ดอีกเท่าความสูงแถบ
          // → โผล่เป็นเส้นงุ้มลงบนขอบล่างแถบค้นหา/แถวเครื่องมือ (พี่ต่อ 2026-12-12) · สูง 0 = ไม่วาด ไม่กระทบ layout (margin คิดจาก --h)
          el.style.setProperty('--cap-h', '0px');
          el.style.removeProperty('--cap-r');
          twin(el)?.style.removeProperty('--cap-r');
          shrunk.add(el);
        } else if (shrunk.has(el)) {
          reset(el);
          shrunk.delete(el);
        }
      }
      for (const el of shrunk) {
        if (!near.has(el)) {
          reset(el);
          shrunk.delete(el);
        }
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // แถบบนจอ 0–320px ครอบเส้นตัดทุกแบบ (header · แถบค้นหา · แถวเครื่องมือหลังบ้าน)
    // rootMargin คิดจากความสูงจอ → ต้องสร้างใหม่เมื่อความสูงเปลี่ยน (หมุนจอ) — เดิมสร้างครั้งเดียว เปิดแนวตั้งแล้วหมุนเป็นแนวนอน
    // โซนติดลบ Safari ไม่นับการ์ดไหนเลย มุมไม่ย่อ แถบโค้งห้อยเลยขอบล่างการ์ดเป็นเส้นเกิน (พี่ต่อเจอบน iPhone แนวนอน 2026-12-30)
    let io: IntersectionObserver;
    let ioHeight = 0;
    const watch = (node: ParentNode) => node.querySelectorAll<HTMLElement>(SEL).forEach((el) => io.observe(el));
    const observe = () => {
      ioHeight = window.innerHeight;
      io?.disconnect();
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const el = e.target as HTMLElement;
            if (e.isIntersecting) near.add(el);
            else near.delete(el);
          }
          schedule();
        },
        { rootMargin: `0px 0px ${-Math.max(ioHeight - 320, 0)}px 0px` },
      );
      watch(document);
    };
    observe();
    const resize = () => {
      if (window.innerHeight !== ioHeight) observe();
      schedule();
    };
    const mo = new MutationObserver((records) => {
      for (const rec of records)
        rec.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement) {
            if (n.matches(SEL)) io.observe(n);
            watch(n);
          }
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return null;
}
