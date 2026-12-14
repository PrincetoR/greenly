import type { CSSProperties, ReactNode } from 'react';
import { STICKER_STYLES } from '@/lib/sticker-styles';
import { mixWhite, THUMB_GLYPH, thumbLayout, type StickerArt } from '@/lib/sticker-art';
import type { StampCorner } from '@/lib/types';

/**
 * สติกเกอร์ออกแบบในระบบ วาดเป็น SVG ในหน้า (พี่ต่อ 2026-12-14) — ใช้ได้ทั้ง server และ client
 * รูปทรงลอกจาก `components/admin/sticker-canvas.ts` (ภาพ PNG ของหน้าออกแบบ) — แก้รูปทรงต้องแก้ทั้งสองที่
 * SVG ในหน้าใช้ฟอนต์ของเว็บได้ (ต่างจาก SVG ที่เปิดเป็นรูป) · ฝั่ง server วัดความกว้างตัวอักษรไม่ได้ จึงประมาณจากตัวอักษร
 * แล้วบังคับความกว้างจริงด้วย textLength — ประมาณคลาดนิดหน่อยตัวหนังสือแค่ยืด/หดไม่กี่ % ไม่ล้นกรอบ
 */

/** ความสูงข้อความไทยต่อขนาดฟอนต์ (วรรณยุกต์บนสุดถึงสระล่าง) — เท่าที่ canvas วัดจาก "ปู่ส่งฟรีฎุ" ของ IBM Plex Sans Thai ตัวหนา */
const LINE_H = 1.3;
/** สระบน/ล่าง วรรณยุกต์ ไม้หันอากาศ — ซ้อนบนตัวก่อนหน้า ไม่กินความกว้าง */
const MARK = /[ัิ-ฺ็-๎]/;

/** ความกว้างโดยประมาณเป็นเท่าของขนาดฟอนต์ (ตัวหนา) */
function em(t: string): number {
  let w = 0;
  for (const ch of t) {
    if (MARK.test(ch)) continue;
    if (ch === ' ') w += 0.26;
    else if (/[0-9]/.test(ch)) w += 0.58;
    else if (/[฀-๿]/.test(ch)) w += 0.6;
    else if (/[.,:;!|'’]/.test(ch)) w += 0.28;
    else if (/[%@#&MWmw]/.test(ch)) w += 0.86;
    else if (/[A-Z]/.test(ch)) w += 0.66;
    else w += 0.54;
  }
  return w;
}

type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${round(x)},${round(y)}`).join(' ');
const round = (n: number) => Math.round(n * 10) / 10;

/** ตัวใหญ่สุดที่พอดีกล่อง w × h — คืนขนาดฟอนต์และความกว้างที่บังคับ */
function fit(t: string, w: number, h: number): { px: number; len: number } {
  const e = Math.max(em(t), 0.1);
  const px = Math.max(8, Math.min(h / LINE_H, w / e));
  return { px, len: Math.min(w, e * px) };
}

function Text({ t, x, y, box, fill, rotate }: { t: string; x: number; y: number; box: { px: number; len: number }; fill: string; rotate?: number }) {
  return (
    <text
      x={round(x)}
      y={round(y)}
      fontSize={round(box.px)}
      fontWeight={700}
      textAnchor="middle"
      dominantBaseline="central"
      textLength={round(box.len)}
      lengthAdjust="spacingAndGlyphs"
      fill={fill}
      transform={rotate ? `rotate(${rotate} ${round(x)} ${round(y)})` : undefined}
    >
      {t}
    </text>
  );
}

/** 1–2 บรรทัดซ้อนกันกลางกล่อง — บรรทัดแรกใหญ่กว่า (58:42) เหมือนภาพ PNG ของหน้าออกแบบ */
function Lines({ lines, cx, cy, w, h, fill }: { lines: string[]; cx: number; cy: number; w: number; h: number; fill: string }) {
  if (!lines.length) return null;
  if (lines.length === 1) return <Text t={lines[0]} x={cx} y={cy} box={fit(lines[0], w, h)} fill={fill} />;
  const gap = h * 0.06;
  const boxes = [fit(lines[0], w, (h - gap) * 0.58), fit(lines[1], w, (h - gap) * 0.42)];
  const hs = boxes.map((b) => b.px * LINE_H);
  const top = cy - (hs[0] + gap + hs[1]) / 2;
  return (
    <>
      <Text t={lines[0]} x={cx} y={top + hs[0] / 2} box={boxes[0]} fill={fill} />
      <Text t={lines[1]} x={cx} y={top + hs[0] + gap + hs[1] / 2} box={boxes[1]} fill={fill} />
    </>
  );
}

const Seam = ({ p, stroke, opacity = 0.6, width = 3 }: { p: Pt[]; stroke: string; opacity?: number; width?: number }) => (
  <polyline points={pts(p)} fill="none" stroke={stroke} strokeOpacity={opacity} strokeWidth={width} strokeDasharray="10 8" />
);

function shape(art: StickerArt, corner: StampCorner, W: number, H: number): ReactNode {
  const { main, blocks } = art;
  const lines = blocks.map((b) => b.text).filter(Boolean);
  const [v, h] = corner.split('-');
  const right = h === 'right';
  const bottom = v === 'bottom';
  // วาดแบบมุมซ้ายบนแล้วกลับด้านตามมุมจริง (ตัวหนังสือไม่กลับด้าน)
  const fx = (x: number) => (right ? W - x : x);
  const fy = (y: number) => (bottom ? H - y : y);

  switch (art.style) {
    case 'strip': {
      const slant = 44;
      const n = blocks.length;
      const edge = (k: number, top: boolean) => (k <= 0 ? 0 : k >= n ? W : (k * W) / n + (top ? slant / 2 : -slant / 2));
      return blocks.map((b, i) => {
        const cuts = (i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0);
        return (
          <g key={i}>
            <polygon points={pts([[edge(i, true), 0], [edge(i + 1, true), 0], [edge(i + 1, false), H], [edge(i, false), H]])} fill={b.bg} />
            {b.text && <Text t={b.text} x={((i + 0.5) * W) / n} y={H / 2} box={fit(b.text, W / n - cuts * slant - 32, H - 32)} fill={b.fg} />}
          </g>
        );
      });
    }
    case 'rosette': {
      const R = W / 2;
      const cy = R;
      const tail = (x0: number, x1: number) => {
        const y0 = cy;
        const y1 = H - 4;
        const len = Math.hypot(x1 - x0, y1 - y0);
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const half = W * 0.13;
        const px = -uy * half;
        const py = ux * half;
        return pts([[x0 + px, y0 + py], [x0 - px, y0 - py], [x1 - px, y1 - py], [x1 - ux * half * 0.9, y1 - uy * half * 0.9], [x1 + px, y1 + py]]);
      };
      const pleats = 36;
      const light = mixWhite(main.solid, 0.45) ?? main.soft;
      const at = (a: number, r: number): Pt => [W / 2 + r * Math.cos(a), cy + r * Math.sin(a)];
      return (
        <>
          <polygon points={tail(W / 2 - 20, W * 0.25)} fill={main.ink} />
          <polygon points={tail(W / 2 + 20, W * 0.75)} fill={main.ink} />
          {Array.from({ length: pleats }, (_, k) => {
            const a0 = (k / pleats) * Math.PI * 2;
            const a1 = ((k + 1) / pleats) * Math.PI * 2;
            return <polygon key={k} points={pts([[W / 2, cy], at(a0, R * 0.93), at((a0 + a1) / 2, R), at(a1, R * 0.93)])} fill={k % 2 ? main.solid : light} />;
          })}
          <circle cx={W / 2} cy={cy} r={R * 0.66} fill="#ffffff" />
          <circle cx={W / 2} cy={cy} r={R * 0.57} fill="none" stroke={main.solid} strokeWidth={5} />
          <Lines lines={lines} cx={W / 2} cy={cy} w={R * 0.86} h={R * 0.74} fill={main.ink} />
        </>
      );
    }
    case 'seal': {
      const wave: Pt[] = [];
      for (let i = 0; i < 240; i++) {
        const t = (i / 240) * Math.PI * 2;
        const r = W / 2 - 12 + 12 * Math.cos(24 * t);
        wave.push([W / 2 + r * Math.cos(t), H / 2 + r * Math.sin(t)]);
      }
      return (
        <>
          <polygon points={pts(wave)} fill={main.solid} />
          <circle cx={W / 2} cy={H / 2} r={W * 0.38} fill="none" stroke={main.onSolid} strokeWidth={6} />
          <Lines lines={lines} cx={W / 2} cy={H / 2} w={W * 0.57} h={W * 0.49} fill={main.onSolid} />
        </>
      );
    }
    case 'corner-ribbon': {
      const a = 150;
      const b = 300;
      const c = (a + b) / 2;
      const th = ((b - a) / Math.SQRT2) * 0.74;
      return (
        <>
          <polygon points={pts([[fx(a), fy(0)], [fx(b), fy(0)], [fx(0), fy(b)], [fx(0), fy(a)]])} fill={main.solid} />
          {[a + 12 * Math.SQRT2, b - 12 * Math.SQRT2].map((k) => (
            <Seam key={k} p={[[fx(k), fy(0)], [fx(0), fy(k)]]} stroke={main.onSolid} />
          ))}
          {/* อ่านจากซ้ายไปขวาเสมอ: มุมซ้ายบน/ขวาล่าง เอียงขึ้น · ขวาบน/ซ้ายล่าง เอียงลง */}
          {lines[0] && <Text t={lines[0]} x={fx(c / 2)} y={fy(c / 2)} box={fit(lines[0], c * Math.SQRT2 - th - 24, th)} fill={main.onSolid} rotate={right === bottom ? -45 : 45} />}
        </>
      );
    }
    case 'hang-ribbon': {
      const notch = 84;
      const inset = 16;
      // ตะเข็บขนานขอบหาง V: เลื่อนเส้นขอบเข้าด้านใน `inset` แล้วหาจุดตัดกับเส้นข้างและเส้นกลาง
      const len = Math.hypot(W / 2, notch);
      const nx = -notch / len;
      const ny = -(W / 2) / len;
      const onTail = (x: number) => H + inset * ny - ((x - inset * nx) / (W / 2)) * notch;
      const starY = 64;
      const star = (cx: number, cy: number, outer: number) =>
        pts(
          Array.from({ length: 10 }, (_, i): Pt => {
            const r = i % 2 ? outer * 0.43 : outer;
            const t = -Math.PI / 2 + (i * Math.PI) / 5;
            return [cx + r * Math.cos(t), fy(cy + r * Math.sin(t))];
          }),
        );
      const top = starY + 46;
      const end = H - notch - 30;
      return (
        <>
          <polygon points={pts([[0, fy(0)], [W, fy(0)], [W, fy(H)], [W / 2, fy(H - notch)], [0, fy(H)]])} fill={main.solid} />
          <Seam p={[[inset, fy(0)], [inset, fy(onTail(inset))], [W / 2, fy(onTail(W / 2))], [W - inset, fy(onTail(inset))], [W - inset, fy(0)]]} stroke={main.onSolid} />
          <polygon points={star(W / 2 - 52, starY + 8, 19)} fill={main.onSolid} />
          <polygon points={star(W / 2, starY, 26)} fill={main.onSolid} />
          <polygon points={star(W / 2 + 52, starY + 8, 19)} fill={main.onSolid} />
          <Lines lines={lines} cx={W / 2} cy={fy((top + end) / 2)} w={W - 2 * inset - 28} h={(end - top) * 0.9} fill={main.onSolid} />
        </>
      );
    }
    case 'price-tag': {
      const tip = 80;
      const outline: Pt[] = [[fx(0), 0], [fx(W - tip), 0], [fx(W), H / 2], [fx(W - tip), H], [fx(0), H]];
      // รูร้อยเชือกเจาะทะลุ (เห็นรูปสินค้าผ่านรู) — วงกลมซ้อนใน path เดียวแบบ evenodd
      const hx = fx(W - tip + 10);
      const hole = `M${round(hx - 13)},${H / 2} a13,13 0 1,0 26,0 a13,13 0 1,0 -26,0`;
      const w = W - tip - 40;
      return (
        <>
          <path d={`M${pts(outline).replaceAll(' ', ' L')} Z ${hole}`} fill={main.solid} fillRule="evenodd" />
          <Seam p={[[fx(0), 14], [fx(W - tip - 6), 14], [fx(W - 20), H / 2], [fx(W - tip - 6), H - 14], [fx(0), H - 14]]} stroke={main.onSolid} />
          {lines[0] && <Text t={lines[0]} x={fx(20 + w / 2)} y={H / 2} box={fit(lines[0], w, H - 56)} fill={main.onSolid} />}
        </>
      );
    }
    case 'coupon': {
      const teeth = 8;
      const depth = 24;
      const r = 16;
      const small = W * 0.31;
      // ช่องเล็ก (ข้อความแรก) อยู่ซ้ายเสมอ — อ่านซ้ายไปขวาได้ทั้งติดขอบซ้ายและขวา
      const cut = right ? depth + small : small;
      // ขอบบน/ล่างมีรอยเว้าครึ่งวงกลมตรงรอยปรุ (เจาะทะลุ ไม่ใช่สีขาว)
      const notch = (from: number, to: number, y: number, inward: 1 | -1) => {
        const dir = Math.sign(to - from);
        const sweep = dir > 0 === inward < 0 ? 1 : 0;
        return `L${round(cut - dir * r)},${y} A${r},${r} 0 0,${sweep} ${round(cut + dir * r)},${y} L${round(to)},${y}`;
      };
      const toothPts: Pt[] = Array.from({ length: teeth + 1 }, (_, i) => [fx(i % 2 ? W : W - depth), (i * H) / teeth]);
      const d = [`M${round(fx(0))},0`, notch(fx(0), fx(W - depth), 0, 1), ...toothPts.slice(1).map(([x, y]) => `L${round(x)},${round(y)}`), notch(fx(W - depth), fx(0), H, -1), 'Z'].join(' ');
      const [first, second] = lines.length > 1 ? lines : [undefined, lines[0]];
      const end = right ? W : W - depth;
      return (
        <>
          <path d={d} fill={main.solid} />
          <Seam p={[[cut, 24], [cut, H - 24]]} stroke={main.onSolid} opacity={1} width={4} />
          {first && <Text t={first} x={cut - small / 2} y={H / 2} box={fit(first, small - 32, (H - 40) * 0.8)} fill={main.onSolid} />}
          {second && <Text t={second} x={(cut + end) / 2} y={H / 2} box={fit(second, end - cut - 32, H - 40)} fill={main.onSolid} />}
        </>
      );
    }
    case 'thumb': {
      const t = thumbLayout(W, H);
      return (
        <>
          <g transform={`translate(${round(t.gx)} ${round(t.gy)}) scale(${round(t.scale * 100) / 100})`} fill={main.solid}>
            <path d={THUMB_GLYPH.hand} />
            <path d={THUMB_GLYPH.cuff} />
          </g>
          {lines[0] && <Text t={lines[0]} x={W / 2} y={t.textY} box={fit(lines[0], t.textW, t.textH)} fill={main.ink} />}
        </>
      );
    }
    case 'plain':
      return <Lines lines={lines} cx={W / 2} cy={H / 2} w={W - 24} h={H - 20} fill={main.ink} />;
  }
}

/** ภาพสติกเกอร์ขนาดตามสเปกของแบบ (viewBox) — ความกว้างจริงคุมจากภายนอก สูงตามสัดส่วน */
export function StickerSvg({ art, corner, className, style }: { art: StickerArt; corner: StampCorner; className?: string; style?: CSSProperties }) {
  const { width, height, pad, side = 0 } = STICKER_STYLES[art.style];
  const x = pad + side;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden className={className} style={style}>
      <g transform={x || pad ? `translate(${x} ${pad})` : undefined}>{shape(art, corner, width - 2 * x, height - 2 * pad)}</g>
    </svg>
  );
}
