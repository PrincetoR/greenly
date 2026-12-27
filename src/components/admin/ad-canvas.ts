import { AD_KINDS, adSize, badgeParts, couponParts, FREE_POPUP, parseHeadline, type AdBackground, type AdBadgeStyle, type AdKind, type AdLayout, type AdText, type PopupShape } from '@/lib/ad-designs';
import { sizedImageUrl } from '@/lib/image-url';
import { mediaTone } from '@/lib/theme';
import { stickerCanvas } from '@/components/admin/sticker-canvas';
import { STICKER_STYLES } from '@/lib/sticker-styles';

/**
 * วาดภาพโฆษณาในเบราว์เซอร์ — พอร์ตจาก scripts/make-banners.mjs (ภาพชุดที่พี่ต่อชอบ 2026-12-14) ให้หน้าตาเดียวกัน
 * รูปสินค้าโหลดผ่าน /_next/image (origin เดียวกัน canvas อ่านพิกเซลได้) แล้วตัดพื้นขาวด้วย flood fill จากขอบรูป
 */
export interface AdPalette {
  bg: string;
  mid: string;
  ring: string;
  accent: string;
  badge: string;
  ink: string;
}

export interface AdDrawInput {
  kind: AdKind;
  shape: PopupShape;
  layout: AdLayout;
  background?: AdBackground;
  /** รูปทรงป้าย — ไม่ใส่ = วงกลม */
  badgeStyle?: AdBadgeStyle;
  text: AdText;
  palette: AdPalette;
  /** รูปสินค้า (ตามลำดับที่เลือก) */
  images: string[];
}

const SUB_INK = '#2f5a61';
const SHADOW = 'rgba(13,116,124,0.18)';

/* ---------- รูปสินค้า: ตัดพื้นขาว (แคชตาม URL) ---------- */

const cutCache = new Map<string, Promise<HTMLCanvasElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img.decode().then(() => img);
}

/** พื้นขาวที่ต่อกับขอบรูป → โปร่ง ขอบนุ่ม แล้วครอปเหลือเฉพาะสินค้า (เกณฑ์เดียวกับสคริปต์ภาพชุดเดิม) */
async function cutout(src: string): Promise<HTMLCanvasElement | null> {
  const img = await loadImage(sizedImageUrl(src, 'card')).catch(() => null);
  if (!img) return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h);
  const a = d.data;
  const far = (i: number) => 765 - (a[i] + a[i + 1] + a[i + 2]);
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop()!;
    if (seen[p] || far(p * 4) > 42) continue;
    seen[p] = 1;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let p = 0; p < w * h; p++) {
    if (seen[p]) a[p * 4 + 3] = Math.min(255, Math.round(far(p * 4) * 6));
    if (a[p * 4 + 3] > 40) {
      const x = p % w;
      const y = (p / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  g.putImageData(d, 0, 0);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

function cutoutCached(src: string) {
  let hit = cutCache.get(src);
  if (!hit) {
    hit = cutout(src).catch(() => null);
    cutCache.set(src, hit);
  }
  return hit;
}

/* ---------- ชิ้นส่วนภาพ ---------- */

type Ctx = CanvasRenderingContext2D;

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** พื้นไล่จากเกือบขาว (ฝั่งข้อความ) ไปพาสเทล (ฝั่งสินค้า) + วงซ้อนหลังสินค้า + ฟอง + คลื่นล่าง — `sea()` ของสคริปต์ */
function sea(ctx: Ctx, w: number, h: number, p: AdPalette, { cx = 0.7, cy = 0.45, r = 0.42, mirror = false, center = false } = {}) {
  const g = mirror ? ctx.createLinearGradient(w, 0, 0, 0) : ctx.createLinearGradient(0, 0, w, 0);
  if (center) {
    // ข้อความกลาง: ขาวตรงกลาง พาสเทลสองข้างที่สินค้าอยู่
    g.addColorStop(0, p.bg);
    g.addColorStop(0.24, p.mid);
    g.addColorStop(0.5, '#fcfefe');
    g.addColorStop(0.76, p.mid);
    g.addColorStop(1, p.bg);
  } else {
    g.addColorStop(0, '#fcfefe');
    g.addColorStop(0.28, '#fcfefe');
    g.addColorStop(0.52, p.mid);
    g.addColorStop(1, p.bg);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const R = h * r;
  const k = h / 800;
  const rings = center ? [cx, 1 - cx] : [cx];
  ctx.save();
  for (const x of rings) {
    const X = x * w;
    const Y = cy * h;
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = p.ring;
    circle(ctx, X, Y, R);
    ctx.fill();
    ctx.strokeStyle = p.ring;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(2, 3 * k);
    circle(ctx, X, Y, R * 1.22);
    ctx.stroke();
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = Math.max(1.5, 2 * k);
    circle(ctx, X, Y, R * 1.45);
    ctx.stroke();
  }
  const bubbles = [[0.52, 0.16, 10], [0.57, 0.3, 6], [0.93, 0.12, 14], [0.97, 0.36, 7], [0.46, 0.08, 5], [0.88, 0.78, 9], [0.62, 0.86, 6]];
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(2, 3 * k);
  for (const [x, y, s] of bubbles) {
    const bx = mirror ? 1 - x : x;
    circle(ctx, bx * w + s * k, y * h + s * k, s * k);
    ctx.stroke();
  }
  // คลื่น 2 ชั้น (path เดียวกับ SVG viewBox 1600×176 ของสคริปต์ ยืดเต็มกว้าง สูง 22%)
  const wh = h * 0.22;
  const sx = w / 1600;
  const sy = wh / 176;
  const top = h - wh;
  const wave = (pts: number[][], alpha: number) => {
    const P = pts.map(([x, y]) => [x * sx, top + y * sy]);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.ring;
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    ctx.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]);
    ctx.bezierCurveTo(P[4][0], P[4][1], P[5][0], P[5][1], P[6][0], P[6][1]);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  };
  wave([[0, 96], [260, 40], [520, 150], [820, 104], [1120, 58], [1380, 40], [1600, 92]], 0.24);
  wave([[0, 132], [300, 92], [560, 176], [900, 136], [1240, 96], [1400, 100], [1600, 128]], 0.32);
  ctx.restore();
}

interface BackdropAt {
  cx?: number;
  cy?: number;
  r?: number;
  mirror?: boolean;
  center?: boolean;
}

/** พื้นไล่สีแบบเดียวกับ sea (ขาวฝั่งข้อความ → พาสเทลฝั่งสินค้า) */
function fadeFill(ctx: Ctx, w: number, h: number, p: AdPalette, mirror: boolean, center: boolean, to = p.bg) {
  const g = mirror ? ctx.createLinearGradient(w, 0, 0, 0) : ctx.createLinearGradient(0, 0, w, 0);
  if (center) {
    g.addColorStop(0, to);
    g.addColorStop(0.24, p.mid);
    g.addColorStop(0.5, '#fcfefe');
    g.addColorStop(0.76, p.mid);
    g.addColorStop(1, to);
  } else {
    g.addColorStop(0, '#fcfefe');
    g.addColorStop(0.28, '#fcfefe');
    g.addColorStop(0.52, p.mid);
    g.addColorStop(1, to);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** สี่เหลี่ยมหัวโค้งครึ่งวงกลม จรดขอบล่าง */
function archPath(ctx: Ctx, x: number, top: number, half: number, bottom: number) {
  ctx.beginPath();
  ctx.moveTo(x - half, bottom);
  ctx.lineTo(x - half, top + half);
  ctx.arc(x, top + half, half, Math.PI, 0);
  ctx.lineTo(x + half, bottom);
  ctx.closePath();
}

/** สุ่มแบบคงที่ต่อลาย — วาดใหม่ทุกครั้งที่พิมพ์ ลายต้องไม่กระโดด */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** #rrggbb → rgba (ไล่โปร่งใน gradient) · สีรูปแบบอื่นคืนเดิม */
function withAlpha(hex: string, a: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** ประกายดาวสี่แฉก (ขอบเว้าเข้าหาจุดกลาง) */
function sparklePath(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.closePath();
}

/** รูปทรงปิดโค้งมนผ่านจุดรอบศูนย์กลาง (ก้อนโค้ง) — ต่อจุดกึ่งกลางด้วยเส้นโค้ง */
function blobPath(ctx: Ctx, x: number, y: number, R: number, radii: number[], turn = 0) {
  const pts = radii.map((m, i) => {
    const t = turn + (i / radii.length) * Math.PI * 2;
    return [x + Math.cos(t) * R * m, y + Math.sin(t) * R * m * 0.92];
  });
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.beginPath();
  const start = mid(pts[pts.length - 1], pts[0]);
  ctx.moveTo(start[0], start[1]);
  pts.forEach((pt, i) => {
    const m = mid(pt, pts[(i + 1) % pts.length]);
    ctx.quadraticCurveTo(pt[0], pt[1], m[0], m[1]);
  });
  ctx.closePath();
}

/**
 * ลายที่เพิ่ม (พี่ต่อ 2026-12-27 "พื้นหลังหลาย ๆ ลาย") — ทุกลายชัดรอบสินค้าแล้วจางออก ฝั่งข้อความสะอาด เหมือนลายจุด
 * ลายกระจาย (ใบไม้/กระดาษสี/ประกาย) ไม่วางทับสินค้าและไม่เข้าฝั่งข้อความเลย
 */
function pattern(bg: AdBackground, ctx: Ctx, w: number, h: number, p: AdPalette, spots: number[], cy: number, R: number, k: number, mirror: boolean, center: boolean) {
  fadeFill(ctx, w, h, p, mirror, center);
  const u = Math.max(k, 0.6);
  const Y = cy * h;
  const dist = (x: number, y: number) => Math.min(...spots.map((sx) => Math.hypot(x - sx * w, y - Y)));
  const near = (x: number, y: number, reach = 2.3) => Math.max(0, 1 - dist(x, y) / (R * reach));
  // ฝั่งข้อความ: 0 = ห้ามวาง → 1 = ห่างข้อความพอ (ไล่จางช่วง 10% ของกว้าง ไม่เป็นเส้นตัดแข็ง)
  const clear = (x: number) => {
    const t = center ? (Math.abs(x - w / 2) - w * 0.2) / (w * 0.1) : mirror ? (w * 0.52 - x) / (w * 0.1) : (x - w * 0.48) / (w * 0.1);
    return Math.min(1, Math.max(0, t));
  };
  // ตัวสินค้า (กลางวง สูงจากแท่นขึ้นไป) + แท่นวางรูปวงรีกว้าง — ลายกระจายวางรอบได้ แต่ไม่ทับสองส่วนนี้
  const onProduct = (x: number, y: number) =>
    spots.some((sx) => {
      const dx = Math.abs(x - sx * w);
      return (dx < R * 0.62 && y > Y - R * 0.98) || (dx < R * 1.15 && y > Y + R * 0.5);
    });
  // วงจางหลังสินค้าให้สินค้าเด่น (ก้อนโค้ง/แสงแผ่มีหลังสินค้าของตัวเอง)
  if (bg !== 'blob' && bg !== 'sunburst') {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = p.ring;
    for (const x of spots) {
      circle(ctx, x * w, Y, R);
      ctx.fill();
    }
  }
  ctx.lineCap = 'butt';
  switch (bg) {
    case 'stripes': {
      // เส้นเฉียงเป็นท่อนสั้นต่อกัน แต่ละท่อนจางตามระยะของตัวเอง (ปลายตัดตรงต่อกันพอดี ไม่มีรอยซ้อน)
      const step = 36 * u;
      const seg = 20 * u;
      ctx.lineWidth = 9 * u;
      ctx.strokeStyle = p.ring;
      for (let c = -h; c < w; c += step) {
        for (let y = 0; y < h; y += seg) {
          const x = c + y;
          if (x < -seg || x > w) continue;
          const a = 0.55 * near(x + seg / 2, y + seg / 2);
          if (a <= 0.03) continue;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + seg, y + seg);
          ctx.stroke();
        }
      }
      break;
    }
    case 'grid': {
      const step = 44 * u;
      ctx.lineWidth = 2.5 * u;
      ctx.strokeStyle = p.ring;
      for (let y = 0; y <= h; y += step) {
        for (let x = 0; x <= w; x += step) {
          const a = 0.7 * near(x, y);
          if (a <= 0.03) continue;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y);
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + step);
          ctx.stroke();
        }
      }
      break;
    }
    case 'checker': {
      const step = 40 * u;
      ctx.fillStyle = p.ring;
      for (let j = 0; j * step < h; j++) {
        for (let i = 0; i * step < w; i++) {
          if ((i + j) % 2) continue;
          const a = 0.38 * near(i * step + step / 2, j * step + step / 2);
          if (a <= 0.03) continue;
          ctx.globalAlpha = a;
          ctx.fillRect(i * step, j * step, step, step);
        }
      }
      break;
    }
    case 'waves': {
      const gap = 46 * u;
      const amp = 10 * u;
      const len = 130 * u;
      const seg = 10 * u;
      ctx.lineWidth = 4 * u;
      ctx.lineCap = 'round';
      ctx.strokeStyle = p.ring;
      const yAt = (x: number, base: number) => base + Math.sin((x / len) * Math.PI * 2) * amp;
      for (let base = gap / 2; base < h; base += gap) {
        for (let x = 0; x < w; x += seg) {
          const a = 0.6 * near(x + seg / 2, base);
          if (a <= 0.03) continue;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(x, yAt(x, base));
          ctx.lineTo(x + seg, yAt(x + seg, base));
          ctx.stroke();
        }
      }
      break;
    }
    case 'sunburst': {
      const reach = R * 2.05;
      const n = 28;
      for (const sx of spots) {
        const X = sx * w;
        const g = ctx.createRadialGradient(X, Y, R * 0.2, X, Y, reach);
        g.addColorStop(0, withAlpha(p.ring, 0.5));
        g.addColorStop(0.55, withAlpha(p.ring, 0.22));
        g.addColorStop(1, withAlpha(p.ring, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        for (let i = 0; i < n; i += 2) {
          const a0 = (i / n) * Math.PI * 2;
          const a1 = ((i + 1) / n) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(X, Y);
          ctx.arc(X, Y, reach, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = p.bg;
        circle(ctx, X, Y, R * 0.95);
        ctx.fill();
      }
      break;
    }
    case 'blob': {
      const shape = [1.12, 0.94, 1.06, 0.88, 1.14, 0.98, 0.9, 1.04];
      for (const sx of spots) {
        const X = sx * w;
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.bg;
        blobPath(ctx, X, Y, R * 1.08, shape);
        ctx.fill();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = p.ring;
        ctx.lineWidth = Math.max(2, 3 * k);
        blobPath(ctx, X + R * 0.1, Y - R * 0.06, R * 1.22, shape, 0.35);
        ctx.stroke();
        const out = center ? (sx < 0.5 ? -1 : 1) : mirror ? -1 : 1;
        ctx.fillStyle = p.ring;
        for (const [dx, dy, s] of [[1.42, -0.55, 10], [1.58, -0.28, 6], [1.36, 0.7, 7]]) {
          circle(ctx, X + out * R * dx, Y + dy * R, s * u);
          ctx.fill();
        }
      }
      break;
    }
    default: {
      // ลายกระจาย: สุ่มคงที่ทั้งภาพ แล้วเก็บเฉพาะชิ้นที่อยู่รอบสินค้า (ไม่ทับสินค้า ไม่เข้าฝั่งข้อความ)
      const rnd = seeded(bg === 'leaves' ? 11 : bg === 'confetti' ? 23 : 37);
      const tries = bg === 'leaves' ? 260 : 340;
      const colors = bg === 'leaves' ? [p.ring] : [p.ring, p.accent];
      for (let i = 0; i < tries; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const turn = rnd() * Math.PI * 2;
        const size = rnd();
        const pick = rnd();
        if (onProduct(x, y)) continue;
        const a = Math.min(1, 1.5 * near(x, y, 2.8)) * clear(x) * (bg === 'leaves' ? 0.7 : 0.85);
        if (a <= 0.08) continue;
        ctx.globalAlpha = a * (colors[Math.floor(pick * colors.length)] === p.accent ? 0.7 : 1);
        ctx.fillStyle = colors[Math.floor(pick * colors.length)];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        if (bg === 'leaves') {
          const s = (20 + size * 22) * u;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.quadraticCurveTo(0, -s * 0.62, s, 0);
          ctx.quadraticCurveTo(0, s * 0.62, -s, 0);
          ctx.fill();
          ctx.globalAlpha = a * 0.9;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.2, 2 * k);
          ctx.beginPath();
          ctx.moveTo(-s * 0.75, 0);
          ctx.lineTo(s * 0.8, 0);
          ctx.stroke();
        } else if (bg === 'confetti') {
          const s = (8 + size * 8) * u;
          const kind = Math.floor(pick * 1000) % 3;
          ctx.beginPath();
          if (kind === 0) ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
          else if (kind === 1) ctx.roundRect(-s * 1.4, -s * 0.45, s * 2.8, s * 0.9, s * 0.3);
          else {
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.95, s * 0.7);
            ctx.lineTo(-s * 0.95, s * 0.7);
            ctx.closePath();
          }
          ctx.fill();
        } else {
          // ประกาย: ใหญ่บ้าง เล็กบ้าง · บางชิ้นเป็นจุดกลมเล็ก
          if (size < 0.3) {
            circle(ctx, 0, 0, 5 * u);
          } else {
            sparklePath(ctx, 0, 0, (12 + size * 24) * u);
          }
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** พื้นหลังตามแบบที่เลือก — ทุกแบบอิงจุดเดียวกัน (ตำแหน่งสินค้า cx/cy/r) จึงสลับแบบได้โดยไม่ต้องจัดของใหม่ */
function backdrop(bg: AdBackground | undefined, ctx: Ctx, w: number, h: number, p: AdPalette, at: BackdropAt = {}) {
  const { cx = 0.7, cy = 0.45, r = 0.42, mirror = false, center = false } = at;
  if (!bg || bg === 'sea') return sea(ctx, w, h, p, at);
  const R = h * r;
  const k = h / 800;
  const spots = center ? [cx, 1 - cx] : [cx];
  ctx.save();
  if (bg === 'plain' || bg === 'dots') {
    fadeFill(ctx, w, h, p, mirror, center);
    for (const x of spots) {
      ctx.globalAlpha = bg === 'plain' ? 0.24 : 0.18;
      ctx.fillStyle = p.ring;
      circle(ctx, x * w, cy * h, R * (bg === 'plain' ? 1.12 : 1));
      ctx.fill();
    }
    if (bg === 'dots') {
      // จุดเข้มใกล้สินค้าแล้วจางออก · ระยะจุดไม่เล็กเกินในภาพเล็ก
      const step = 30 * Math.max(k, 0.6);
      const dot = 3.6 * Math.max(k, 0.6);
      ctx.fillStyle = p.ring;
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const d = Math.min(...spots.map((sx) => Math.hypot(x - sx * w, y - cy * h)));
          const a = 0.6 * (1 - d / (R * 2.3));
          if (a <= 0.03) continue;
          ctx.globalAlpha = a;
          circle(ctx, x, y, dot);
          ctx.fill();
        }
      }
    }
  } else if (bg === 'arch') {
    fadeFill(ctx, w, h, p, mirror, center, p.mid);
    for (const x of spots) {
      const X = x * w;
      const half = R * 1.02;
      const top = Math.max(h * 0.08, cy * h - R * 1.05);
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.bg;
      archPath(ctx, X, top, half, h);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = p.ring;
      ctx.lineWidth = Math.max(2, 3 * k);
      const gap = 26 * Math.max(k, 0.6);
      archPath(ctx, X, top - gap, half + gap, h + 4);
      ctx.stroke();
      // จุดกลมเล็กข้างซุ้ม — ฝั่งที่หันออกจากข้อความ
      const out = center ? (x < 0.5 ? -1 : 1) : mirror ? -1 : 1;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = p.ring;
      for (const [dx, dy, s] of [[1.32, 0.05, 9], [1.48, 0.32, 6], [1.22, 0.62, 5]]) {
        circle(ctx, X + out * half * dx, top + half + dy * R, s * Math.max(k, 0.6));
        ctx.fill();
      }
    }
  } else if (bg !== 'split') {
    pattern(bg, ctx, w, h, p, spots, cy, R, k, mirror, center);
  } else {
    // split: ฝั่งข้อความขาวนวล ฝั่งสินค้าสีทึบ ตัดด้วยเส้นเฉียง + แถบบางขนาน
    ctx.fillStyle = '#fcfefe';
    ctx.fillRect(0, 0, w, h);
    // ข้อความกลาง: รอยแบ่งชันกว่าและชิดสินค้ากว่า ไม่ให้แถบเฉียงพาดหัวเรื่อง
    const lean = h * (center ? 0.06 : 0.1);
    const band = 12 * Math.max(k, 0.6);
    const gap = 20 * Math.max(k, 0.6);
    for (const x of spots) {
      const toLeft = center ? x < 0.5 : mirror;
      const edge = x * w + (toLeft ? 1 : -1) * R * (center ? 0.6 : 1.15);
      const slab = (off: number) => {
        ctx.beginPath();
        if (toLeft) {
          ctx.moveTo(0, 0);
          ctx.lineTo(edge + lean + off, 0);
          ctx.lineTo(edge - lean + off, h);
          ctx.lineTo(0, h);
        } else {
          ctx.moveTo(w, 0);
          ctx.lineTo(edge + lean - off, 0);
          ctx.lineTo(edge - lean - off, h);
          ctx.lineTo(w, h);
        }
        ctx.closePath();
      };
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = p.ring;
      slab(gap + band);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fcfefe';
      slab(gap);
      ctx.fill();
      ctx.fillStyle = p.bg;
      slab(0);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * ตัวอย่างลายพื้นหลังเล็ก ๆ (ตัวเลือกพื้นหลัง) — วาดแบบสไลด์ข้อความซ้ายขนาดจริงแล้วย่อ ลายจึงเหมือนภาพจริง
 * canvas ควรสัดส่วน 11:8 (ช่วงที่ตัดมา)
 */
export function drawBackdropSwatch(canvas: HTMLCanvasElement, bg: AdBackground, p: AdPalette) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // ตัดเฉพาะฝั่งสินค้า x 500–1600 — ฝั่งข้อความขาวล้วนไม่บอกว่าเป็นลายอะไร
  const sx = canvas.width / 1100;
  ctx.setTransform(sx, 0, 0, canvas.height / 800, -500 * sx, 0);
  backdrop(bg, ctx, 1600, 800, p, { cx: 0.745 });
}

/** แท่นวางสินค้าสีขาว ขอบตามโทน — สินค้ายืนบนขอบบนของแท่น */
function podium(ctx: Ctx, cx: number, top: number, rx: number, ry: number, depth: number, edge: string) {
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, '#f0f3f4');
  g.addColorStop(0.45, '#ffffff');
  g.addColorStop(1, '#e6ebed');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - rx, top);
  ctx.lineTo(cx - rx, top + depth);
  ctx.ellipse(cx, top + depth, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, top);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, top, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/** สินค้า 1 ชิ้น: เงาวงรีใต้ฐาน + รูป (สูง hp · กว้างตามสัดส่วน ไม่เกิน maxW) */
function product(ctx: Ctx, img: HTMLCanvasElement, x: number, base: number, hp: number, maxW: number, k: number) {
  let H = hp;
  let W = (H * img.width) / img.height;
  if (W > maxW) {
    W = maxW;
    H = (W * img.height) / img.width;
  }
  const sw = H * 0.64;
  const sh = H * 0.09;
  const g = ctx.createRadialGradient(x, base + sh / 2 - H * 0.04, 0, x, base + sh / 2 - H * 0.04, sw / 2);
  g.addColorStop(0, 'rgba(13,116,124,0.28)');
  g.addColorStop(1, 'rgba(13,116,124,0)');
  ctx.save();
  ctx.translate(0, 0);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, base + sh / 2 - H * 0.04, sw / 2, sh / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = 18 * k;
  ctx.shadowOffsetY = 18 * k;
  ctx.drawImage(img, x - W / 2, base - H, W, H);
  ctx.restore();
}

/**
 * ชั้นวางสินค้า: แท่น + สินค้า n ชิ้น (ตัวกลางสูงสุด ซ้อนหน้า) — 4 ชิ้นตำแหน่ง/ขนาดเดียวกับ `shelf()` ของสคริปต์ ย่อขยายด้วย s
 */
function shelf(ctx: Ctx, imgs: HTMLCanvasElement[], { cx, top, rx, ry, depth, s, edge, k }: { cx: number; top: number; rx: number; ry: number; depth: number; s: number; edge: string; k: number }) {
  podium(ctx, cx, top, rx, ry, depth, edge);
  const n = imgs.length;
  const LAYOUT: Record<number, { x: number[]; h: number[]; z: number[] }> = {
    1: { x: [0], h: [400], z: [1] },
    2: { x: [-95, 95], h: [380, 340], z: [2, 1] },
    3: { x: [-150, 0, 150], h: [320, 390, 330], z: [1, 3, 2] },
    4: { x: [-225, -78, 78, 222], h: [300, 380, 340, 285], z: [2, 4, 3, 2] },
    5: { x: [-272, -140, 0, 140, 270], h: [285, 350, 400, 345, 280], z: [1, 3, 5, 4, 2] },
  };
  const L = LAYOUT[Math.min(5, n)];
  if (!L) return;
  const order = L.z.map((z, i) => [z, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  // กว้างสุดต่อชิ้น — ซองกว้างซ้อนกันได้แบบภาพชุดเดิม แต่ไม่บังชิ้นข้าง ๆ จนเกือบมิด
  const gap = n === 1 ? 420 : n === 2 ? 320 : n === 5 ? 205 : 250;
  for (const i of order) product(ctx, imgs[i], cx + L.x[i] * s, top + 8 * s, L.h[i] * s, gap * s, k);
}

/* ---------- ข้อความ ---------- */

function setFont(ctx: Ctx, family: string, weight: number, px: number) {
  ctx.font = `${weight} ${px}px ${family}`;
}

/**
 * หัวเรื่อง 2 สี + บรรทัดรอง + ชิป — แบบ `copy()` ของสคริปต์ · ย่อทั้งชุดตามสัดส่วนจนกว้างไม่เกิน maxW
 * align center = จัดกลางที่ x · ไม่งั้นชิดซ้ายที่ x · y = กึ่งกลางแนวตั้งของทั้งก้อน
 */
function copy(ctx: Ctx, family: string, text: AdText, p: AdPalette, { x, y, size, subSize, maxW, align = 'left', chipBorder }: { x: number; y: number; size: number; subSize: number; maxW: number; align?: 'left' | 'center'; chipBorder: number }) {
  const head = parseHeadline(text.headline);
  const sub = text.sub.replace(/\s+/g, ' ').trim();
  const chip = text.chip.replace(/\s+/g, ' ').trim();
  const measure = (scale: number) => {
    const S = size * scale;
    const B = subSize * scale;
    let width = 0;
    setFont(ctx, family, 700, S);
    for (const line of head) width = Math.max(width, line.reduce((n, part) => n + ctx.measureText(part.text).width, 0));
    setFont(ctx, family, 500, B);
    if (sub) width = Math.max(width, ctx.measureText(sub).width);
    setFont(ctx, family, 600, B * 0.88);
    if (chip) width = Math.max(width, ctx.measureText(chip).width + B * 1.24 + chipBorder * 2);
    return width;
  };
  let scale = 1;
  const w0 = measure(1);
  if (w0 > maxW) scale = maxW / w0;
  const S = size * scale;
  const B = subSize * scale;
  const lineH = S * 1.16;
  const subGap = S * 0.18;
  const subH = B * 1.35;
  const chipGap = S * 0.3;
  const chipH = B * 0.88 * 1.2 + B * 0.52 + chipBorder * 2;
  const total = head.length * lineH + (sub ? subGap + subH : 0) + (chip ? chipGap + chipH : 0);
  let top = y - total / 2;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (const line of head) {
    setFont(ctx, family, 700, S);
    const lw = line.reduce((n, part) => n + ctx.measureText(part.text).width, 0);
    let cx = align === 'center' ? x - lw / 2 : x;
    for (const part of line) {
      ctx.fillStyle = part.hi ? p.accent : p.ink;
      ctx.fillText(part.text, cx, top + lineH / 2);
      cx += ctx.measureText(part.text).width;
    }
    top += lineH;
  }
  if (sub) {
    top += subGap;
    setFont(ctx, family, 500, B);
    ctx.fillStyle = SUB_INK;
    const sw = ctx.measureText(sub).width;
    ctx.fillText(sub, align === 'center' ? x - sw / 2 : x, top + subH / 2);
    top += subH;
  }
  if (chip) {
    top += chipGap;
    setFont(ctx, family, 600, B * 0.88);
    const cw = ctx.measureText(chip).width + B * 1.24 + chipBorder * 2;
    const left = align === 'center' ? x - cw / 2 : x;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = chipBorder;
    ctx.beginPath();
    ctx.roundRect(left + chipBorder / 2, top + chipBorder / 2, cw - chipBorder, chipH - chipBorder, chipH / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.ink;
    ctx.fillText(chip, left + chipBorder + B * 0.62, top + chipH / 2);
  }
}

/** ป้ายส่วนลดวงกลมแบน (ไม่ไล่เฉด/ไม่มีเงา) เอียงเล็กน้อย */
/**
 * ป้ายบนภาพ — (x, y) จุดกึ่งกลาง · d ขนาดวงกลม · แบบอื่นวาดด้วยตัววาดสติกเกอร์แล้วย่อให้หนักตาพอ ๆ กับวงกลม
 * ริบบิ้นห้อยเริ่มจากขอบบน `hang` (ภาพยาวโดนครอปบนล่าง 100 → ต่อตัวริบบิ้นทึบจากขอบภาพลงมาถึงจุดเริ่ม ดาว/ข้อความอยู่ในกรอบปลอดภัย)
 */
type Bounds = { x0: number; x1: number; y0: number };

function badge(ctx: Ctx, family: string, input: AdDrawInput, x0: number, y0: number, d: number, rot = -8, hang: { edge: number; start: number } = { edge: 0, start: 0 }, box?: Bounds) {
  const parts = badgeParts(input.text.badge);
  if (!parts) return;
  // ป้ายแบนยาว/ใหญ่กว่าวงกลมล้นขอบภาพหรือกรอบที่โดนครอปได้ → เลื่อนเข้ามาให้ทั้งป้ายอยู่ในกรอบ (วงกลมตำแหน่งเดิมอยู่ในกรอบอยู่แล้ว)
  const b = box ?? { x0: 8, x1: ctx.canvas.width - 8, y0: 8 };
  const inside = (w: number, h: number, deg = rot) => {
    const a = (Math.abs(deg) * Math.PI) / 180;
    const hw = (w * Math.cos(a) + h * Math.sin(a)) / 2;
    const hh = (w * Math.sin(a) + h * Math.cos(a)) / 2;
    return { x: Math.min(Math.max(x0, b.x0 + hw), b.x1 - hw), y: Math.max(y0, b.y0 + hh) };
  };
  const color = input.palette.badge;
  const style = input.badgeStyle ?? 'circle';
  if (style === 'coupon') {
    const c = couponParts(input.text.badge);
    if (!c) return;
    // ขนาดเทียบภาพเล็กชุดเดิม (ตั๋วกว้าง 270 เมื่อวงกลม 104) · ไม่ล้นพื้นที่สินค้าเมื่อป้ายขยายใหญ่
    const w = Math.min(d * 2.3, ctx.canvas.width * 0.42);
    const img = ticket(family, w, c, input.palette);
    const { x, y } = inside(w, w * 0.46);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.shadowColor = SHADOW;
    ctx.shadowBlur = w * 0.046;
    ctx.shadowOffsetY = w * 0.037;
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
    return;
  }
  if (style !== 'circle') {
    const lines = parts.top ? [parts.top, parts.big] : [parts.big];
    const blocks = (style === 'price-tag' ? [lines.join(' ')] : lines).map((text) => ({ text, bg: color, fg: '#ffffff', icon: color }));
    // ป้ายราคา/คูปองหันปลายแหลม/ขอบหยักออกหาขอบภาพที่ใกล้ (ป้ายฝั่งขวา = ปลายชี้ขวา)
    const right = x0 > ctx.canvas.width / 2;
    const img = stickerCanvas(style, blocks, { ...mediaTone(color), onSolid: '#ffffff' }, right ? 'top-left' : 'top-right');
    if (!img) return;
    // ริบบิ้นห้อยมีขอบโปร่งใสซ้ายขวา (`side`) — ขนาดเทียบกับตัวริบบิ้นจริง
    const { pad, side = 0 } = STICKER_STYLES[style];
    const body = img.width - 2 * (pad + side);
    if (style === 'hang-ribbon') {
      const w = d * 0.78;
      const k = w / body;
      const h = img.height * k;
      const x = Math.min(Math.max(x0, b.x0 + w / 2), b.x1 - w / 2);
      if (hang.start > hang.edge) {
        ctx.fillStyle = color;
        ctx.fillRect(x - w / 2, hang.edge, w, hang.start - hang.edge + 1);
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 3 * k;
        ctx.setLineDash([10 * k, 8 * k]);
        ctx.beginPath();
        for (const sx of [x - w / 2 + 16 * k, x + w / 2 - 16 * k]) {
          ctx.moveTo(sx, hang.edge);
          ctx.lineTo(sx, hang.start);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.drawImage(img, x - w / 2 - side * k, hang.start, img.width * k, h);
      return;
    }
    // ขนาดตัวป้าย (ไม่รวมขอบโปร่งใส) เทียบวงกลม d — แบนยาวต้องกว้างกว่าให้ตัวหนังสืออ่านได้
    const w = d * (style === 'price-tag' ? 1.6 : style === 'rosette' ? 1.15 : 1.1);
    const k = w / body;
    const { x, y } = inside(w, (img.height - 2 * pad) * k);
    // เหรียญรางวัลจัดที่จุดกลางวง (หางห้อยลงข้างล่าง) · แบบอื่นจัดกลางภาพ
    const cy = style === 'rosette' ? (pad + body / 2) * k : (img.height * k) / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.drawImage(img, (-img.width * k) / 2, -cy, img.width * k, img.height * k);
    ctx.restore();
    return;
  }
  // วงกลมหมุนแล้วขนาดเท่าเดิม
  const { x, y } = inside(d, d, 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.fillStyle = color;
  circle(ctx, 0, 0, d / 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fit = (weight: number, px: number, t: string, maxW: number) => {
    setFont(ctx, family, weight, px);
    const w = ctx.measureText(t).width;
    if (w > maxW) setFont(ctx, family, weight, (px * maxW) / w);
  };
  if (parts.top) {
    fit(600, d * 0.15, parts.top, d * 0.62);
    ctx.fillText(parts.top, 0, -d * 0.19);
    fit(700, d * 0.34, parts.big, d * 0.76);
    ctx.fillText(parts.big, 0, d * 0.08);
  } else {
    fit(700, d * 0.34, parts.big, d * 0.76);
    ctx.fillText(parts.big, 0, 0);
  }
  ctx.restore();
}

/**
 * คูปองรูปตั๋ว 2 สี — แบบภาพเล็ก "ลูกค้าใหม่ ลด ฿100" (`ticket()` ใน scripts/make-banners.mjs · พี่ต่อ 2026-12-14)
 * ซ้ายสีป้าย ตัวขาว · ขวาพื้นขาว ตัวสีป้าย ("ลด / 50%") · รอยปรุเส้นประ ปลายเว้าครึ่งวงกลม (เจาะใน canvas แยก ไม่เจาะภาพหลัก)
 */
function ticket(family: string, w: number, c: { left: string; right: string }, p: AdPalette): HTMLCanvasElement {
  const h = w * 0.46;
  // สองฝั่งแบ่งครึ่ง · ไม่มีข้อความฝั่งขวา = ฝั่งสีกว้าง ขวาเป็นต้นตั๋วแคบ ๆ
  const left = c.right ? w * 0.5 : w * 0.74;
  const notch = h * 0.13;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const ctx = canvas.getContext('2d')!;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, h * 0.1);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = p.badge;
  ctx.fillRect(0, 0, left, h);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  for (const cy of [0, h]) {
    ctx.beginPath();
    ctx.arc(left, cy, notch, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = p.badge;
  ctx.lineWidth = Math.max(2, h * 0.018);
  ctx.setLineDash([h * 0.05, h * 0.04]);
  ctx.beginPath();
  ctx.moveTo(left, notch + h * 0.03);
  ctx.lineTo(left, h - notch - h * 0.03);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fit = (weight: number, px: number, t: string, maxW: number) => {
    setFont(ctx, family, weight, px);
    const tw = ctx.measureText(t).width;
    if (tw > maxW) setFont(ctx, family, weight, (px * maxW) / tw);
  };
  // ตัวใหญ่ที่สุดที่พอดีแต่ละฝั่ง — ซ้ายตัวขาวบนสี · ขวาตัวสีป้ายบนขาว (พี่ต่อ 2026-12-14 "ลด / 50%")
  ctx.fillStyle = '#ffffff';
  fit(700, h * 0.42, c.left, left * 0.8);
  ctx.fillText(c.left, left / 2, h / 2);
  if (c.right) {
    const rw = w - left;
    ctx.fillStyle = p.badge;
    fit(700, h * 0.42, c.right, rw * 0.8);
    ctx.fillText(c.right, left + rw / 2, h / 2);
  }
  return canvas;
}

/** กรอบปลอดภัยของภาพยาว (จอมือถือตัดข้าง · คอมเต็มแถวตัดบนล่าง) เว้นเข้ามาอีก 4 — ป้ายวงกลมตำแหน่งเดิมอยู่ในกรอบนี้พอดี ไม่ขยับ */
const safeBox = (kind: 'slide'): Bounds => {
  const s = AD_KINDS[kind].safe;
  return { x0: s.x0 + 4, x1: s.x1 - 4, y0: s.y0 + 4 };
};

/* ---------- ประกอบภาพตามชนิด ---------- */

function drawLong(ctx: Ctx, f: string, input: AdDrawInput, imgs: HTMLCanvasElement[]) {
  const { layout, text, palette: p } = input;
  const W = 1600;
  const H = 800;
  const k = 1;
  if (layout === 'center') {
    backdrop(input.background, ctx, W, H, p, { cx: 0.19, cy: 0.5, r: 0.36, center: true });
    const left = imgs.slice(0, Math.ceil(imgs.length / 2));
    const right = imgs.slice(left.length);
    // ข้างละ 3 ชิ้น (สินค้า 5–6) กว้างเกินแท่นจนชนบรรทัดรองตรงกลาง → ย่อทั้งกลุ่มและขยับออกขอบ
    const s = left.length >= 3 ? 0.78 : 0.92;
    const off = left.length >= 3 ? 20 : 0;
    if (left.length) shelf(ctx, left, { cx: 300 - off, top: 668, rx: 200, ry: 40, depth: 90, s, edge: p.ring, k });
    if (right.length) shelf(ctx, right, { cx: 1300 + off, top: 668, rx: 200, ry: 40, depth: 90, s, edge: p.ring, k });
    copy(ctx, f, text, p, { x: 800, y: 380, size: 116, subSize: 44, maxW: 560, align: 'center', chipBorder: 4 });
    if (imgs.length) badge(ctx, f, input, 1420, 190, 170, -8, { edge: 0, start: AD_KINDS.slide.safe.y0 - 10 }, safeBox('slide'));
    else badge(ctx, f, input, 1300, 400, 300, -8, { edge: 0, start: AD_KINDS.slide.safe.y0 - 10 }, safeBox('slide'));
    return;
  }
  const mirror = layout === 'right';
  backdrop(input.background, ctx, W, H, p, { cx: mirror ? 0.26 : 0.745, mirror });
  if (imgs.length) shelf(ctx, imgs, { cx: mirror ? 425 : 1190, top: 668, rx: 330, ry: 52, depth: 100, s: 1, edge: p.ring, k });
  copy(ctx, f, text, p, { x: mirror ? 800 : 130, y: 390, size: 120, subSize: 46, maxW: mirror ? 690 : 700, chipBorder: 4 });
  if (imgs.length) badge(ctx, f, input, mirror ? 205 : 1398, 200, 190, mirror ? 8 : -8, { edge: 0, start: AD_KINDS.slide.safe.y0 - 10 }, safeBox('slide'));
  // ไม่ได้เลือกสินค้า = ป้ายใหญ่แทนที่สินค้า (พี่ต่อ 2026-12-14) ภาพไม่โล่งครึ่งหนึ่ง
  else badge(ctx, f, input, mirror ? 425 : 1190, 400, 380, mirror ? 8 : -8, { edge: 0, start: AD_KINDS.slide.safe.y0 - 10 }, safeBox('slide'));
}

function drawSide(ctx: Ctx, f: string, input: AdDrawInput, imgs: HTMLCanvasElement[]) {
  const { layout, text, palette: p } = input;
  const mirror = layout === 'right';
  backdrop(input.background, ctx, 800, 400, p, { cx: mirror ? 0.24 : 0.76, cy: 0.42, r: 0.44, mirror });
  // ครึ่งละ 400 — ภาพเดียวบนคอมครอปเหลือ ≈388 จึงให้ของแต่ละฝั่งอยู่ในครึ่งของตัวเอง ไม่คร่อมเส้นกลาง
  if (imgs.length) shelf(ctx, imgs, { cx: mirror ? 195 : 605, top: 318, rx: 150, ry: 24, depth: 70, s: 0.46, edge: p.ring, k: 0.5 });
  copy(ctx, f, text, p, { x: mirror ? 440 : 40, y: 200, size: 68, subSize: 30, maxW: 330, chipBorder: 3 });
  if (imgs.length) badge(ctx, f, input, mirror ? 62 : 738, 66, 104, mirror ? 8 : -8);
  else badge(ctx, f, input, mirror ? 195 : 605, 200, 220, mirror ? 8 : -8);
}

function drawPopup(ctx: Ctx, f: string, input: AdDrawInput, imgs: HTMLCanvasElement[]) {
  const { layout, text, palette: p } = input;
  const mirror = layout === 'right';
  backdrop(input.background, ctx, 1600, 600, p, { cx: mirror ? 0.16 : 0.84, cy: 0.5, r: 0.5, mirror });
  if (imgs.length) shelf(ctx, imgs, { cx: mirror ? 260 : 1340, top: 492, rx: 220, ry: 32, depth: 90, s: 0.74, edge: p.ring, k: 0.75 });
  copy(ctx, f, text, p, { x: mirror ? 640 : 110, y: 300, size: 100, subSize: 40, maxW: 820, chipBorder: 4 });
  if (imgs.length) badge(ctx, f, input, mirror ? 560 : 1040, 150, 180, mirror ? 8 : -8);
  else badge(ctx, f, input, mirror ? 260 : 1340, 300, 300, mirror ? 8 : -8);
}

/** ป๊อปอัปอิสระ: การ์ดมุมมน (พื้นพาสเทล) บนพื้นโปร่ง · สินค้ายืนล้นขอบบนการ์ด · ป้ายทับขอบการ์ด */
function drawFreePopup(ctx: Ctx, f: string, input: AdDrawInput, imgs: HTMLCanvasElement[]) {
  const { layout, text, palette: p } = input;
  const mirror = layout === 'right';
  const { x, y, w, h, r } = FREE_POPUP.card;
  ctx.save();
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.translate(x, y);
  backdrop(input.background, ctx, w, h, p, { cx: mirror ? 0.27 : 0.73, cy: 0.48, r: 0.46, mirror });
  // แท่นอยู่ในการ์ด (ตัดตามขอบการ์ด)
  if (imgs.length) podium(ctx, mirror ? 300 : w - 300, h - 120, 250, 36, 140, p.ring);
  ctx.restore();
  if (imgs.length) {
    const cx = x + (mirror ? 300 : w - 300);
    const base = y + h - 112;
    const set = imgs.slice(0, 5);
    // ชิ้นกลาง/สูงสุดวาดทีหลัง (อยู่หน้า) · ล้นขอบบนการ์ดแบบเดิม
    const FREE: Record<number, { x: number[]; h: number[]; z: number[] }> = {
      1: { x: [0], h: [560], z: [1] },
      2: { x: [-100, 100], h: [560, 500], z: [2, 1] },
      3: { x: [-165, 0, 165], h: [470, 600, 500], z: [1, 3, 2] },
      4: { x: [-185, -62, 62, 185], h: [460, 590, 540, 470], z: [1, 4, 3, 2] },
      5: { x: [-190, -95, 0, 95, 190], h: [420, 510, 600, 520, 430], z: [1, 3, 5, 4, 2] },
    };
    const L = FREE[set.length];
    const order = L.z.map((z, i) => [z, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    // 4–5 ชิ้นบีบเข้าหากลาง ไม่ให้ชิ้นซ้ายสุดล้ำไปทับหัวเรื่อง (ขอบซ้ายกลุ่ม ≈ x 560 ของการ์ด)
    const wide = set.length === 1 ? 460 : set.length <= 3 ? 200 : set.length === 4 ? 150 : 140;
    for (const i of order) product(ctx, set[i], cx + L.x[i], base, L.h[i], wide, 1);
  }
  copy(ctx, f, text, p, { x: mirror ? x + 600 : x + 70, y: y + h * 0.5, size: 92, subSize: 36, maxW: 460, chipBorder: 4 });
  // ริบบิ้นห้อยจากขอบการ์ดจะทับหัวเรื่อง → ยกขึ้นพ้นขอบการ์ดแบบป้ายวงกลมที่ลอยทับมุม
  // ป้ายแบบอื่นสูงกว่าวงกลม (หางเหรียญรางวัล) — ยกขึ้นอีกไม่ให้แตะหัวเรื่อง
  const lift = (input.badgeStyle ?? 'circle') === 'circle' ? 0 : 40;
  if (imgs.length) badge(ctx, f, input, mirror ? x + w - 90 : x + 90, y + 10 - lift, 190, mirror ? 8 : -8, { edge: y - 150, start: y - 150 });
  else badge(ctx, f, input, x + (mirror ? 300 : w - 300), y + h * 0.5, 340, mirror ? 8 : -8, { edge: y, start: y });
}

/** วาดภาพโฆษณา → data URL (webp ถ้าเบราว์เซอร์เข้ารหัสได้ · ไม่งั้น jpeg / ป๊อปอัปอิสระ png) */
export async function renderAd(input: AdDrawInput): Promise<string> {
  const { width, height } = adSize(input.kind, input.shape);
  const family = getComputedStyle(document.body).fontFamily;
  const sample = [input.text.headline, input.text.sub, input.text.chip, input.text.badge].join(' ');
  await Promise.all([500, 600, 700].map((wt) => document.fonts.load(`${wt} 40px ${family}`, sample || 'ก').catch(() => undefined)));
  const imgs = (await Promise.all(input.images.slice(0, AD_KINDS[input.kind].products).map(cutoutCached))).filter((c): c is HTMLCanvasElement => Boolean(c));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  const free = input.kind === 'popup' && input.shape === 'free';
  if (input.kind === 'side') drawSide(ctx, family, input, imgs);
  else if (input.kind === 'popup') (free ? drawFreePopup : drawPopup)(ctx, family, input, imgs);
  else drawLong(ctx, family, input, imgs);
  const webp = canvas.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL(free ? 'image/png' : 'image/jpeg', 0.9);
}

/**
 * รูปสินค้ารวมภาพเดียว (พื้นขาว มีหมายเลข) แล้วคัดลอกลงคลิปบอร์ด — ไปกด ⌘V ในแชท AI ได้เลย ไม่ต้องดาวน์โหลดทีละรูป (พี่ต่อ 2026-12-14)
 * Safari ต้องส่ง Promise เข้า ClipboardItem ในจังหวะคลิกเดียวกัน
 */
export async function copyProductSheet(images: string[]): Promise<void> {
  const make = async () => {
    const list = (await Promise.all(images.map((src) => loadImage(sizedImageUrl(src, 'card')).catch(() => null)))).filter((i): i is HTMLImageElement => Boolean(i));
    if (!list.length) throw new Error('no images');
    const cell = 520;
    const cols = Math.min(4, list.length);
    const rows = Math.ceil(list.length / cols);
    const canvas = document.createElement('canvas');
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const family = getComputedStyle(document.body).fontFamily;
    list.forEach((img, i) => {
      const cx = (i % cols) * cell;
      const cy = Math.floor(i / cols) * cell;
      const s = Math.min((cell - 60) / img.naturalWidth, (cell - 60) / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.drawImage(img, cx + (cell - w) / 2, cy + (cell - h) / 2, w, h);
      ctx.fillStyle = '#1d3b41';
      circle(ctx, cx + 34, cy + 34, 22);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 24px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx + 34, cy + 35);
    });
    return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
  };
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': make() })]);
}
