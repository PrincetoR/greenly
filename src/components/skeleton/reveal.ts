/**
 * ของจริงมาแทนโครง: การ์ดที่อยู่ในจอทยอยขึ้นจากซ้ายไปขวา บนลงล่าง (พี่ต่อสั่ง 2026-12-08)
 * เรียกเฉพาะตอนเคยเห็นโครงมาก่อน · ใช้ Web Animations จึงไม่มี class ค้างให้ล้าง · การ์ดนอกจอขึ้นปกติ
 */
export function revealInOrder(
  root: ParentNode | null,
  { step = 75, duration = 240, rise = 10 }: { step?: number; duration?: number; /** เลื่อนขึ้นกี่ px (0 = จางอย่างเดียว) */ rise?: number } = {},
) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  Array.from(root.querySelectorAll<HTMLElement>('[data-reveal], [data-hero-content]'))
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.top < innerHeight && box.bottom > 0 && box.left < innerWidth && box.right > 0)
    // ต่างกันไม่กี่ px ถือว่าแถวเดียวกัน
    .sort((a, b) => (Math.abs(a.box.top - b.box.top) > 24 ? a.box.top - b.box.top : a.box.left - b.box.left))
    .forEach(({ el }, i) => {
      el.animate(
        [{ opacity: 0, transform: `translateY(${rise}px)` }, { opacity: 1, transform: 'translateY(0)' }],
        { duration, delay: Math.min(i, 12) * step, easing: 'ease-out', fill: 'backwards' },
      );
    });
}
