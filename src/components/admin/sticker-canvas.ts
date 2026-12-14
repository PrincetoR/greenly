import type { StickerBlock } from '@/lib/assistant';
import type { MediaTone } from '@/lib/theme';
import { isStickerStyle, STICKER_STYLES, type StickerStyle } from '@/lib/sticker-styles';
import type { StampCorner, StickerDesign } from '@/lib/types';
import { mixWhite, THUMB_GLYPH, thumbLayout } from '@/lib/sticker-art';

/**
 * วาดสติกเกอร์จากตัวอย่างในหน้าออกแบบเป็น PNG จริง (พี่ต่อ 2026-12-14: ตัวอย่างใช้ได้จริงในบางกรณี)
 * ใช้ canvas ไม่ใช่ SVG → รูป เพราะ SVG ที่เปิดเป็นรูปมองไม่เห็นฟอนต์ของหน้า ตัวไทยจะกลายเป็นฟอนต์ระบบ
 * ตัวอย่างบนจอแสดงภาพจากฟังก์ชันนี้ตรง ๆ — เห็นอะไรได้อย่างนั้น
 * รูปทรงชุดเดียวกับ `components/sticker-svg.tsx` (สติกเกอร์ออกแบบในระบบ) — แก้รูปทรงต้องแก้ทั้งสองที่
 * แถบใช้ `blocks` (สีรายช่อง) · แบบอื่นใช้ `main` (สีเด่นของโทน) · ริบบิ้น/ป้ายราคา/คูปองหันตาม `corner`
 */
export async function renderSticker(style: StickerStyle, blocks: StickerBlock[], main: MediaTone, corner: StampCorner): Promise<string> {
  const family = getComputedStyle(document.body).fontFamily;
  const lines = blocks.map((b) => b.text).filter(Boolean);
  if (lines.length) await document.fonts.load(`700 84px ${family}`, lines.join('')).catch(() => undefined);
  return stickerCanvas(style, blocks, main, corner)?.toDataURL('image/png') ?? '';
}

/**
 * วาดสติกเกอร์ลง canvas (ฟอนต์ต้องโหลดไว้แล้ว) — ใช้ทั้งหน้าออกแบบสติ๊กเกอร์ และป้ายบนภาพโฆษณา (ad-canvas)
 * ป้ายโฆษณาจึงหน้าตาเดียวกับสติกเกอร์ แก้รูปทรงที่นี่ที่เดียว
 */
export function stickerCanvas(style: StickerStyle, blocks: StickerBlock[], main: MediaTone, corner: StampCorner): HTMLCanvasElement | null {
  const family = getComputedStyle(document.body).fontFamily;
  const lines = blocks.map((b) => b.text).filter(Boolean);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = (px: number) => `700 ${px}px ${family}`;
  const { width, height, pad, side = 0 } = STICKER_STYLES[style];
  // ตั้งขนาด canvas ก่อนตั้งค่าตัวอักษร — เปลี่ยน width/height ล้าง state ของ context (textAlign กลับเป็นชิดซ้าย)
  canvas.width = width;
  canvas.height = height;
  // ขอบโปร่งใสรอบตัวป้าย = ระยะห่างจากขอบรูปสินค้า (สติกเกอร์วางชิดขอบเสมอ) · วาดตัวป้ายในกรอบ W × H ข้างใน
  // `side` = ขอบโปร่งใสซ้ายขวาเพิ่ม (ริบบิ้นห้อยไม่ชิดขอบข้าง)
  ctx.translate(pad + side, pad);
  const W = width - 2 * (pad + side);
  const H = height - 2 * pad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // ความสูงบรรทัดวัดจากคำที่มีทั้งวรรณยุกต์บนสุดและสระล่าง — ทุกช่องได้ตัวใหญ่เท่ากันถ้าความกว้างพอ และสระไม่ถูกตัดขอบ
  ctx.font = font(100);
  const ref = ctx.measureText('ปู่ส่งฟรีฎุ');
  const lineH = (ref.actualBoundingBoxAscent + ref.actualBoundingBoxDescent) / 100;
  /**
   * ตัวใหญ่สุดที่พอดีกล่อง (พี่ต่อ 2026-12-14: ใหญ่ได้อีก · ข้อความยาวย่อให้พอดีแต่ละช่อง)
   * เริ่มจากเต็มความสูง แล้วย่อทีละ 2px จนกว้างพอ — แต่ละช่อง/บรรทัดคิดของตัวเอง
   */
  const fit = (t: string, width: number, height: number) => {
    let px = Math.floor(height / lineH);
    ctx.font = font(px);
    while (px > 12 && ctx.measureText(t).width > width) ctx.font = font((px -= 2));
    return px;
  };
  // กึ่งกลางแนวตั้งตามรูปตัวอักษรจริงของข้อความนั้น ("12.12" ไม่มีสระบน จะไม่ห้อยต่ำ)
  const drawCentered = (t: string, x: number, cy: number) => {
    const m = ctx.measureText(t);
    ctx.fillText(t, x, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  /** 1–2 บรรทัดซ้อนกันกลางกล่อง — บรรทัดแรกใหญ่กว่า (58:42) เว้น 12% ของความสูงบรรทัด */
  const drawLines = (cx: number, cy: number, w: number, h: number) => {
    if (lines.length === 1) {
      fit(lines[0], w, h);
      drawCentered(lines[0], cx, cy);
      return;
    }
    if (!lines.length) return;
    const gap = h * 0.06;
    const px = [fit(lines[0], w, (h - gap) * 0.58), fit(lines[1], w, (h - gap) * 0.42)];
    const hs = px.map((x) => x * lineH);
    let top = cy - (hs[0] + gap + hs[1]) / 2;
    lines.slice(0, 2).forEach((t, i) => {
      ctx.font = font(px[i]);
      drawCentered(t, cx, top + hs[i] / 2);
      top += hs[i] + gap;
    });
  };
  const polygon = (pts: [number, number][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  /** เจาะรูทะลุ (โปร่งใส ไม่ใช่สีขาว — เห็นรูปสินค้าผ่านรู) */
  const punch = (shape: () => void) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    shape();
    ctx.fill();
    ctx.restore();
  };
  /** เส้นประสีตัวอักษร — ตะเข็บโปร่ง 60% / รอยปรุทึบ */
  const dashed = (pts: [number, number][], alpha = 0.6, width = 3) => {
    ctx.save();
    ctx.strokeStyle = main.onSolid;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
  };
  const [v, h] = corner.split('-');
  const right = h === 'right';
  const bottom = v === 'bottom';
  // วาดรูปทรงแบบมุมซ้ายบนแล้วกลับด้านตามมุมจริง (ตัวหนังสือวาดทีหลังไม่กลับด้าน)
  const fx = (x: number) => (right ? W - x : x);
  const fy = (y: number) => (bottom ? H - y : y);

  switch (style) {
    case 'strip': {
      const slant = 44;
      const n = blocks.length;
      // รอยต่อเฉียงแบบสติกเกอร์ 12.12 — บนเยื้องขวา ล่างเยื้องซ้าย ขอบนอกสุดตรง
      const edge = (k: number, top: boolean) => (k <= 0 ? 0 : k >= n ? W : (k * W) / n + (top ? slant / 2 : -slant / 2));
      blocks.forEach((b, i) => {
        polygon([[edge(i, true), 0], [edge(i + 1, true), 0], [edge(i + 1, false), H], [edge(i, false), H]], b.bg);
        if (!b.text) return;
        ctx.fillStyle = b.fg;
        // กว้างใช้ได้ = ช่องหักรอยเฉียง (ช่องกลางเสียสองข้าง) และเว้นขอบ · สูงเว้นบนล่างข้างละ 16
        const cuts = (i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0);
        fit(b.text, W / n - cuts * slant - 32, H - 32);
        drawCentered(b.text, ((i + 0.5) * W) / n, H / 2);
      });
      break;
    }
    case 'rosette': {
      // โบว์รางวัล (พี่ต่อ 2026-12-14 แบบวงเรียบไม่สวย): หางริบบิ้น 2 แฉกปลาย V อยู่หลัง · ขอบจีบผ้า
      // ตรงกลางเป็นวงขาว + วงแหวนบางสีเด่น ตัวหนังสือสีเข้ม — แบนสีเรียบ ไม่มีเงา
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
        polygon([[x0 + px, y0 + py], [x0 - px, y0 - py], [x1 - px, y1 - py], [x1 - ux * half * 0.9, y1 - uy * half * 0.9], [x1 + px, y1 + py]], main.ink);
      };
      tail(W / 2 - 20, W * 0.25);
      tail(W / 2 + 20, W * 0.75);
      // ขอบจีบผ้า (พี่ต่อเลือก 2026-12-14 จาก 4 แบบ · ลองหยักมนและหยักแหลมแบบตราแล้วไม่สวย): 36 กลีบสลับสีหลัก/สีหลักผสมขาว ปลายแหลมเล็ก
      const pleats = 36;
      const light = mixWhite(main.solid, 0.45) ?? main.soft;
      for (let k = 0; k < pleats; k++) {
        const a0 = (k / pleats) * Math.PI * 2;
        const a1 = ((k + 1) / pleats) * Math.PI * 2;
        const am = (a0 + a1) / 2;
        const at = (a: number, r: number): [number, number] => [W / 2 + r * Math.cos(a), cy + r * Math.sin(a)];
        polygon([[W / 2, cy], at(a0, R * 0.93), at(am, R), at(a1, R * 0.93)], k % 2 ? main.solid : light);
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(W / 2, cy, R * 0.66, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = main.solid;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(W / 2, cy, R * 0.57, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = main.ink;
      drawLines(W / 2, cy, R * 0.86, R * 0.74);
      break;
    }
    case 'seal': {
      // ขอบหยักเป็นคลื่น 24 ลูกรอบวง + วงแหวนเส้นบางด้านใน แบบตรารับรอง
      const pts: [number, number][] = [];
      for (let i = 0; i < 360; i++) {
        const t = (i / 360) * Math.PI * 2;
        const r = W / 2 - 12 + 12 * Math.cos(24 * t);
        pts.push([W / 2 + r * Math.cos(t), H / 2 + r * Math.sin(t)]);
      }
      polygon(pts, main.solid);
      ctx.strokeStyle = main.onSolid;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, W * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = main.onSolid;
      drawLines(W / 2, H / 2, W * 0.57, W * 0.49);
      break;
    }
    case 'corner-ribbon': {
      // แถบระหว่างเส้นเฉียง x+y=a กับ x+y=b — ปลายชนขอบบนและขอบข้างของมุมพอดี
      // แถบหนาราว 1 ใน 4 ของด้าน วางห่างมุมพอให้แถบยาว — ตัวหนังสือได้ที่กว้างพอ อ่านออกบนการ์ดมือถือ
      const a = 150;
      const b = 300;
      polygon([[fx(a), fy(0)], [fx(b), fy(0)], [fx(0), fy(b)], [fx(0), fy(a)]], main.solid);
      // รอยเย็บเส้นประขนานขอบแถบทั้งสองข้าง (พี่ต่อ 2026-12-14) — เส้น x+y=c เลื่อนเข้าในแถบ 12px ตั้งฉาก
      for (const c of [a + 12 * Math.SQRT2, b - 12 * Math.SQRT2]) dashed([[fx(c), fy(0)], [fx(0), fy(c)]]);
      const c = (a + b) / 2;
      const band = (b - a) / Math.SQRT2;
      const th = band * 0.74;
      ctx.save();
      ctx.translate(fx(c / 2), fy(c / 2));
      // อ่านจากซ้ายไปขวาเสมอ: มุมซ้ายบน/ขวาล่าง เอียงขึ้น · ขวาบน/ซ้ายล่าง เอียงลง
      ctx.rotate(right === bottom ? -Math.PI / 4 : Math.PI / 4);
      ctx.fillStyle = main.onSolid;
      // ด้านที่ใกล้มุมสั้นกว่าเส้นกลาง — ความกว้างที่ใช้ได้หักครึ่งความสูงตัวอักษรทั้งสองปลาย
      fit(lines[0] ?? '', c * Math.SQRT2 - th - 24, th);
      if (lines[0]) drawCentered(lines[0], 0, 0);
      ctx.restore();
      break;
    }
    case 'hang-ribbon': {
      // ริบบิ้นรางวัลแบบที่คั่นหนังสือ (พี่ต่อ 2026-12-14: แบบสี่เหลี่ยมเปล่าไม่สวย)
      // หาง V ลึก · ตะเข็บเส้นประขนานขอบด้านใน · ดาวใกล้ปลายที่ชนขอบ · ข้อความกลางช่วงที่เหลือ — แบนสีเรียบทั้งหมด
      const notch = 84;
      const inset = 16;
      polygon([[0, fy(0)], [W, fy(0)], [W, fy(H)], [W / 2, fy(H - notch)], [0, fy(H)]], main.solid);
      // ตะเข็บขนานขอบหาง V: เลื่อนเส้นขอบเข้าด้านใน `inset` แล้วหาจุดตัดกับเส้นข้างและเส้นกลาง
      const len = Math.hypot(W / 2, notch);
      const nx = -notch / len;
      const ny = -(W / 2) / len;
      const onTail = (x: number) => {
        const t = (x - inset * nx) / (W / 2);
        return H + inset * ny - t * notch;
      };
      ctx.save();
      ctx.strokeStyle = main.onSolid;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(inset, fy(0));
      ctx.lineTo(inset, fy(onTail(inset)));
      ctx.lineTo(W / 2, fy(onTail(W / 2)));
      ctx.lineTo(W - inset, fy(onTail(inset)));
      ctx.lineTo(W - inset, fy(0));
      ctx.stroke();
      ctx.restore();
      // ดาว 5 แฉก 3 ดวง (พี่ต่อ 2026-12-14) — ดวงกลางใหญ่และสูงกว่าเป็นโค้งแบบรางวัล
      const starY = 64;
      const star = (cx: number, cy: number, outer: number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? outer * 0.43 : outer;
          const t = -Math.PI / 2 + (i * Math.PI) / 5;
          pts.push([cx + r * Math.cos(t), fy(cy + r * Math.sin(t))]);
        }
        polygon(pts, main.onSolid);
      };
      star(W / 2 - 52, starY + 8, 19);
      star(W / 2, starY, 26);
      star(W / 2 + 52, starY + 8, 19);
      ctx.fillStyle = main.onSolid;
      const top = starY + 46;
      const end = H - notch - 30;
      const mid = (top + end) / 2;
      drawLines(W / 2, fy(mid), W - 2 * inset - 28, (end - top) * 0.9);
      break;
    }
    case 'price-tag': {
      // ป้ายราคา (พี่ต่อเลือก 2026-12-14): ปลายแหลมมีรูร้อยเชือกเจาะทะลุ + ตะเข็บเส้นประรอบป้าย
      const tip = 80;
      polygon([[fx(0), 0], [fx(W - tip), 0], [fx(W), H / 2], [fx(W - tip), H], [fx(0), H]], main.solid);
      punch(() => ctx.arc(fx(W - tip + 10), H / 2, 13, 0, Math.PI * 2));
      dashed([[fx(0), 14], [fx(W - tip - 6), 14], [fx(W - 20), H / 2], [fx(W - tip - 6), H - 14], [fx(0), H - 14]]);
      ctx.fillStyle = main.onSolid;
      const w = W - tip - 40;
      fit(lines[0] ?? '', w, H - 56);
      if (lines[0]) drawCentered(lines[0], fx(20 + w / 2), H / 2);
      break;
    }
    case 'coupon': {
      // คูปอง (พี่ต่อเลือก 2026-12-14): ด้านในหยักแบบกระดาษฉีก · รอยปรุแบ่ง 2 ช่อง ปลายเจาะครึ่งวงกลม
      const teeth = 8;
      const depth = 24;
      const pts: [number, number][] = [[fx(0), 0], [fx(W - depth), 0]];
      for (let i = 0; i <= teeth; i++) pts.push([fx(i % 2 ? W : W - depth), (i * H) / teeth]);
      pts.push([fx(0), H]);
      polygon(pts, main.solid);
      // ช่องเล็ก (ข้อความแรก) อยู่ซ้ายเสมอ ไม่กลับด้านตามขอบ — อ่านซ้ายไปขวาได้ "ลด 50%" ทั้งติดขอบซ้ายและขวา
      const small = W * 0.31;
      const cut = right ? depth + small : small;
      punch(() => ctx.arc(cut, 0, 16, 0, Math.PI * 2));
      punch(() => ctx.arc(cut, H, 16, 0, Math.PI * 2));
      dashed([[cut, 24], [cut, H - 24]], 1, 4);
      ctx.fillStyle = main.onSolid;
      const [first, second] = lines.length > 1 ? lines : [undefined, lines[0]];
      const end = right ? W : W - depth;
      if (first) {
        fit(first, small - 32, (H - 40) * 0.8);
        drawCentered(first, cut - small / 2, H / 2);
      }
      if (second) {
        fit(second, end - cut - 32, H - 40);
        drawCentered(second, (cut + end) / 2, H / 2);
      }
      break;
    }
    case 'thumb': {
      // มือยกนิ้วทึบสีเด่น ไม่มีวงกลม (พี่ต่อ 2026-12-14) + ข้อความสีเข้มใต้มือ — รูปทรงตรงกับ sticker-svg.tsx
      const t = thumbLayout(W, H);
      ctx.save();
      ctx.translate(t.gx, t.gy);
      ctx.scale(t.scale, t.scale);
      ctx.fillStyle = main.solid;
      ctx.fill(new Path2D(THUMB_GLYPH.hand));
      ctx.fill(new Path2D(THUMB_GLYPH.cuff));
      ctx.restore();
      ctx.fillStyle = main.ink;
      if (lines[0]) {
        fit(lines[0], t.textW, t.textH);
        drawCentered(lines[0], W / 2, t.textY);
      }
      break;
    }
    case 'plain':
      ctx.fillStyle = main.ink;
      drawLines(W / 2, H / 2, W - 24, H - 20);
      break;
  }
  return canvas;
}

/** ส่งร่างจากหน้าออกแบบไปหน้าเพิ่มสติกเกอร์ — เก็บในแท็บนี้เท่านั้น ยังไม่อัปโหลดจนกว่าจะกดเพิ่มสติกเกอร์ */
export interface StampDraft {
  name: string;
  image: string;
  corner: StampCorner;
  /** % ความกว้างรูป (ป้ายติดมุม) — ตรงกับตัวอย่างบนการ์ดในหน้าออกแบบ */
  size: number;
  /** แบบที่ออกแบบ — ฟอร์มบันทึกเป็นสติกเกอร์วาดสด (ไม่อัปโหลด `image`) · ตั้งค่าแบบอยู่ที่หน้าออกแบบที่เดียว (พี่ต่อ 2026-12-14) */
  design?: StickerDesign;
  /** แก้แบบของสติกเกอร์ที่มีอยู่ (เปิดหน้าออกแบบจากหน้าแก้ไข) — ร่างใช้ได้กับสติกเกอร์ตัวนี้เท่านั้น */
  stampId?: string;
}

export const STAMP_DRAFT_KEY = 'stamp-draft';

export function parseStampDraft(raw: string | null): StampDraft | null {
  try {
    const d = JSON.parse(raw ?? 'null') as Partial<StampDraft> | null;
    return d && typeof d.name === 'string' && typeof d.image === 'string' && d.image.startsWith('data:image/png;base64,') && typeof d.corner === 'string'
      ? { ...(d as StampDraft), size: typeof d.size === 'number' ? d.size : 24, design: isDraftDesign(d.design) ? d.design : undefined, stampId: typeof d.stampId === 'string' ? d.stampId : undefined }
      : null;
  } catch {
    return null;
  }
}

const isDraftDesign = (d: unknown): d is StickerDesign => {
  const x = d as Partial<StickerDesign> | null | undefined;
  return Boolean(x && typeof x.style === 'string' && isStickerStyle(x.style) && typeof x.text === 'string' && typeof x.tone === 'string');
};
