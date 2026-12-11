/**
 * กด "ไปชำระเงิน" บนมือถือ: ไอคอนโปรไฟล์ลุกเป็นคนเดินไปเข็นรถเข็นออกทางขวาจอ (พี่ต่อสั่ง 2026-12-09)
 * ท่านิ่ง = ไอคอนคนมองจากด้านหลัง แล้วค่อย ๆ แปลงเป็นคนด้านข้างที่มีแขนขา พร้อมขยายตัวขึ้น
 * ให้เข้ากับไอคอนข้าง ๆ: หัวเห็นขนาดเท่าเดิมตลอด และเส้นหนาเท่าไอคอนบน header ไม่หนาตามการขยาย
 * เล่นเป็นชั้นลอยทับ header ระหว่างที่หน้าชำระเงินโหลดไปตามปกติ — ห้ามหน่วงการเปลี่ยนหน้าเพื่อรออนิเมชัน
 */
type P = [number, number];
/** แขน/ขาหนึ่งข้าง: ต้น → จุดดัดโค้ง → ข้อ → ปลาย (พิกัด viewBox 24×24) */
type Limb = [P, P, P, P];

// ท่านิ่ง = เส้นของไอคอน lucide user พอดี: ไหล่สองข้างจะกลายเป็นขา เส้นบนไหล่จะกลายเป็นแขน
const REST: Limb[] = [
  [[9, 15], [5, 15], [5, 19], [5, 21]],
  [[15, 15], [19, 15], [19, 19], [19, 21]],
  [[12, 15], [11.25, 15], [10.5, 15], [9, 15]],
  [[12, 15], [12.75, 15], [13.5, 15], [15, 15]],
];

const MORPH_MS = 420;
const REACH_MS = 420;
const PUSH_MS = 900;
const HIP: P = [11.5, 15];
/** คนยืนเต็มตัวขยายเท่านี้ — หัว r=3 × 1.45 ≈ หัวของไอคอน (r=4) */
const GROW = 1.45;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const smooth = (k: number) => k * k * (3 - 2 * k);

const straight = (from: P, joint: P, to: P): Limb => [from, mix(from, joint, 0.5), joint, to];

function leg(step: number): Limb {
  const swing = 0.6 * Math.sin(step);
  // เข่างอเฉพาะจังหวะยกเท้าก้าวไปข้างหน้า
  const bend = swing - 0.75 * Math.max(0, Math.cos(step));
  const knee: P = [HIP[0] + 3.7 * Math.sin(swing), HIP[1] + 3.7 * Math.cos(swing)];
  return straight(HIP, knee, [knee[0] + 3.7 * Math.sin(bend), knee[1] + 3.7 * Math.cos(bend)]);
}

/** reach 0 = แกว่งแขนตอนเดิน · 1 = สองมือจับรถเข็น (ซ้อนกันสนิทเป็นเส้นเดียว เหลื่อมกันจะดูหนากว่าเส้นอื่น) */
function arm(step: number, reach: number): Limb {
  const shoulder: P = [12.6, 10];
  const swingElbow: P = [shoulder[0] + 2.2 * Math.sin(step), shoulder[1] + 3];
  const swingHand: P = [swingElbow[0] + 2.4 * Math.sin(step) + 0.6, swingElbow[1] + 2.2];
  return straight(shoulder, mix(swingElbow, [16, 12.2], reach), mix(swingHand, [21, 9.6], reach));
}

const line = ([a, c, j, e]: Limb) => `M${a}Q${c} ${j}L${e}`;

export function walkCartOut() {
  const person = document.querySelector<HTMLElement>('[data-profile-icon]');
  const cart = document.querySelector<HTMLElement>('[data-cart-target]');
  // จอใหญ่ซ่อนไอคอนโปรไฟล์ = ไม่มีใครมาเข็น
  if (!person?.offsetWidth || !cart || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.querySelector('[data-cart-walk]')) return;

  const from = person.querySelector('svg')!.getBoundingClientRect();
  const cartBox = cart.getBoundingClientRect();
  const cartIcon = cart.querySelector('svg')!.getBoundingClientRect();

  const walker = document.createElement('div');
  walker.setAttribute('aria-hidden', 'true');
  walker.dataset.cartWalk = '';
  walker.className = 'pointer-events-none fixed z-[70] text-ink';
  Object.assign(walker.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  walker.innerHTML =
    '<svg viewBox="0 0 24 24" width="100%" height="100%" overflow="visible" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path/><path/><path/><path/><path/><circle/></svg>';
  const figure = walker.querySelector('svg')!;
  const [back, front, armBack, armFront, torso, head] = walker.querySelectorAll('svg > *');

  const pushed = cart.cloneNode(true) as HTMLElement;
  pushed.removeAttribute('data-cart-target');
  pushed.setAttribute('aria-hidden', 'true');
  pushed.classList.add('pointer-events-none');
  pushed.classList.remove('relative');
  Object.assign(pushed.style, { position: 'fixed', zIndex: '70', left: `${cartBox.left}px`, top: `${cartBox.top}px`, width: `${cartBox.width}px`, height: `${cartBox.height}px` });

  document.body.append(pushed, walker);
  person.style.visibility = 'hidden';
  cart.style.visibility = 'hidden';

  // เท้า (y=22.4) ต้องอยู่แนวเดียวกับล้อ (y=22 ของไอคอนรถ) ไม่งั้นตัวที่ขยายจะยืนจมต่ำกว่ารถ
  const lift = cartIcon.top + (22 / 24) * cartIcon.height - (from.top + ((12 + (22.4 - 12) * GROW) / 24) * from.height);
  // มือ (x=21 ใน viewBox, ขยายรอบกึ่งกลาง) แตะที่จับรถเข็น (x=3 ของไอคอน)
  const hand = 12 + (21 - 12) * GROW;
  const reachX = cartIcon.left + (3 / 24) * cartIcon.width - (hand / 24) * from.width - from.left;
  const exitX = window.innerWidth - Math.min(from.left + reachX, cartBox.left) + 8;
  const stride = from.width * 0.6;
  const start = performance.now();

  const frame = (now: number) => {
    const t = now - start;
    const m = smooth(Math.min(1, t / MORPH_MS));
    const walk = Math.min(1, Math.max(0, (t - MORPH_MS) / REACH_MS));
    const push = Math.min(1, Math.max(0, (t - MORPH_MS - REACH_MS) / PUSH_MS));
    // ออกแรงดันช่วงต้นช้า แล้วเร่งจนพ้นจอ
    const shove = exitX * push * push;
    const x = reachX * walk + shove;
    const step = (x / stride) * Math.PI;
    const reach = smooth(Math.max(0, (walk - 0.5) / 0.5));
    const lean = smooth(Math.min(1, push * 4)) * 1.2;
    const scale = lerp(1, GROW, m);

    const pose = [leg(step), leg(step + Math.PI), arm(step + Math.PI, reach), arm(step, reach)];
    [back, front, armBack, armFront].forEach((el, i) => {
      el.setAttribute('d', line(pose[i].map((p, n) => mix(REST[i][n], p, m)) as Limb));
    });
    torso.setAttribute('d', `M${mix([12, 15], [12.6 + lean, 9], m)}L${mix([12, 15], HIP, m)}`);
    const [hx, hy] = mix([12, 7], [13.2 + lean * 1.6, 5], m);
    head.setAttribute('cx', String(hx));
    head.setAttribute('cy', String(hy));
    head.setAttribute('r', String(lerp(4, 3, m)));
    figure.style.scale = String(scale);
    figure.setAttribute('stroke-width', String(2 / scale));
    walker.style.translate = `${x}px ${lift * m}px`;
    pushed.style.translate = `${shove}px 0`;

    if (push < 1) {
      requestAnimationFrame(frame);
      return;
    }
    walker.remove();
    pushed.remove();
    // ของจริงบน header ค่อย ๆ กลับมา
    for (const el of [person, cart]) {
      el.style.removeProperty('visibility');
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 250, fill: 'backwards' });
    }
  };
  frame(start);
}
