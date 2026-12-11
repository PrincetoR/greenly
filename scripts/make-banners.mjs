// สร้างภาพโฆษณาหน้าแรก (สไลด์/ภาพขวา/ป๊อปอัป) เป็น JPG ใน public/seed — พี่ต่อ 2026-12-11
// รัน: node scripts/make-banners.mjs [โฟลเดอร์ปลายทาง] [ชื่อภาพ,คั่นจุลภาค]
// ต้องมีรูปสินค้าใน public/uploads/giffarine (npm run giffarine:import) + Chrome ในเครื่อง + เน็ต (ฟอนต์ IBM Plex Sans Thai)
// ห้ามใส่รางวัล/ชวนไปซื้อช่องทางอื่น · ไฟล์ /seed ถูกแคช 1 วัน แก้ภาพที่ deploy แล้วให้เปลี่ยนชื่อไฟล์
// ข้อความไทยอยู่ในภาพเลย (หน้าเว็บไม่วาดทับแล้ว — พี่ต่อ 2026-12-11) · ไม่มีป้ายเล็กเหนือหัวเรื่อง
// สีพาสเทลอ่อนหลายโทน (พี่ต่อ 2026-12-11: สีเดียวน่าเบื่อ · พื้นเข้ม/วงชมพูบนพื้นฟ้าไม่สวย · ชมพู ม่วง อ่อน ๆ ได้ ขอให้เข้าธีม)
// แต่ละภาพใช้โทนเดียวทั้งภาพ (พื้น วง คลื่น แท่น ป้าย คำเน้น) → TONES · บางภาพสลับสินค้าซ้าย/ข้อความขวา (mirror)
// ภาพขวา 800×400: ตัวหนังสือใหญ่พอให้อ่านได้บนมือถือ (ช่องกว้าง ~170px = ย่อเหลือ 1/5)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path0 from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path0.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || path0.join(__dirname, '../public/seed');
const ONLY = process.argv[3];
const UP = path0.join(__dirname, '../public/uploads/giffarine'); // ได้จาก npm run giffarine:import
const IMG = (sku) => 'data:image/jpeg;base64,' + fs.readFileSync(`${UP}/${sku}-N1_01.jpg`).toString('base64');

const C = { aqua: '#85CFD1', deep: '#4AAEB3', brand: '#0D747C', pink: '#FF8399', pinkSoft: '#FFE4EA', ink: '#1D3B41', bg: '#F8FDFD', line: '#E3F1F2' };

const font = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@500;600;700&display=block" rel="stylesheet">`;

const base = (w, h, body, extraCss = '') => `<!doctype html><html><head><meta charset="utf-8">${font}<style>
*{box-sizing:border-box;margin:0}
html,body{width:${w}px;height:${h}px;overflow:hidden;font-family:'IBM Plex Sans Thai',sans-serif;color:${C.ink}}
.stage{position:relative;width:${w}px;height:${h}px;overflow:hidden}
.abs{position:absolute}
.prod{position:absolute;visibility:hidden}
canvas.prod{visibility:visible;filter:drop-shadow(0 18px 18px rgba(13,116,124,.18))}
.shadow{position:absolute;border-radius:50%;background:radial-gradient(closest-side, rgba(13,116,124,.28), rgba(13,116,124,0));}
${extraCss}
</style></head><body><div class="stage">${body}</div>${CUTOUT}</body></html>`;

/**
 * โทนพาสเทล: bg = สีปลายไล่ (อ่อนมาก) · ring = วง/คลื่น/ขอบแท่น · accent = คำเน้น/ป้าย (เข้มพอให้ตัวขาวบนป้ายอ่านได้)
 * aqua = สีหลักของเว็บ · อื่น ๆ เป็นพาสเทลที่สว่างเท่ากันให้เข้ากัน
 */
const TONES = {
  aqua: { bg: '#C4E8E9', mid: '#E8F6F6', ring: C.aqua, accent: C.deep },
  pink: { bg: '#FFDCE4', mid: '#FFF1F4', ring: '#FFAFC0', accent: '#EC7590' },
  lavender: { bg: '#E3DAF7', mid: '#F4F0FC', ring: '#C3B2EE', accent: '#8F76D6' },
  peach: { bg: '#FFE2CF', mid: '#FFF3EA', ring: '#FFC39E', accent: '#EC8A55' },
};

/** พื้นไล่จากเกือบขาว (ฝั่งข้อความ) ไปพาสเทล (ฝั่งสินค้า) + วงซ้อนหลังสินค้าโทนเดียวกัน + คลื่นล่าง + ฟองน้ำ · mirror = สินค้าอยู่ซ้าย */
function sea(w, h, { tone = 'aqua', cx = 0.7, cy = 0.45, r = 0.42, mirror = false } = {}) {
  const T = TONES[tone];
  const ring = T.ring;
  const R = Math.round(h * r);
  const bx = (x) => (mirror ? 1 - x : x);
  const bubbles = [
    [0.52, 0.16, 10], [0.57, 0.3, 6], [0.93, 0.12, 14], [0.97, 0.36, 7], [0.46, 0.08, 5], [0.88, 0.78, 9], [0.62, 0.86, 6],
  ].map(([x, y, sz]) => `<div class="abs" style="left:${bx(x) * w}px;top:${y * h}px;width:${sz * 2 * (h / 800)}px;height:${sz * 2 * (h / 800)}px;border-radius:50%;border:${Math.max(2, 3 * h / 800)}px solid ${ring};opacity:.5"></div>`).join('');
  return `
  <div class="abs" style="inset:0;background:linear-gradient(${mirror ? 260 : 100}deg, #FCFEFE 0%, #FCFEFE 28%, ${T.mid} 52%, ${T.bg} 100%)"></div>
  <div class="abs" style="left:${cx * w - R}px;top:${cy * h - R}px;width:${R * 2}px;height:${R * 2}px;border-radius:50%;background:${ring};opacity:.26"></div>
  <div class="abs" style="left:${cx * w - R * 1.22}px;top:${cy * h - R * 1.22}px;width:${R * 2.44}px;height:${R * 2.44}px;border-radius:50%;border:${Math.max(2, 3 * h / 800)}px solid ${ring};opacity:.35"></div>
  <div class="abs" style="left:${cx * w - R * 1.45}px;top:${cy * h - R * 1.45}px;width:${R * 2.9}px;height:${R * 2.9}px;border-radius:50%;border:${Math.max(1.5, 2 * h / 800)}px solid ${ring};opacity:.22"></div>
  ${bubbles}
  <svg class="abs" style="left:0;bottom:0" width="${w}" height="${h * 0.22}" viewBox="0 0 1600 176" preserveAspectRatio="none">
    <path d="M0 96 C 260 40, 520 150, 820 104 S 1380 40, 1600 92 L1600 176 L0 176 Z" fill="${ring}" opacity=".24"/>
    <path d="M0 132 C 300 92, 560 176, 900 136 S 1400 100, 1600 128 L1600 176 L0 176 Z" fill="${ring}" opacity=".32"/>
  </svg>`;
}

/** แท่นวางสินค้าสีขาว ขอบ aqua — สินค้ายืนบนขอบบนของแท่น */
function podium(cx, top, rx, ry, depth, edge = C.aqua) {
  return `
  <div class="abs" style="left:${cx - rx}px;top:${top}px;width:${rx * 2}px;height:${depth + ry}px;border-radius:0 0 ${rx}px ${rx}px / 0 0 ${ry}px ${ry}px;background:linear-gradient(90deg,#F0F3F4,#ffffff 45%,#E6EBED)"></div>
  <div class="abs" style="left:${cx - rx}px;top:${top - ry}px;width:${rx * 2}px;height:${ry * 2}px;border-radius:50%;background:#fff;border:3px solid ${edge}"></div>`;
}

/** วางสินค้า: x = กึ่งกลาง, base = เส้นที่ก้นสินค้าแตะแท่น, h = ความสูงตัวสินค้า (หลังตัดพื้นขาวแล้ว) */
function product(sku, x, base, h, { z = 1, rot = 0 } = {}) {
  return `<div class="shadow" style="left:${x - h * 0.32}px;top:${base - h * 0.04}px;width:${h * 0.64}px;height:${h * 0.09}px;z-index:${z}"></div>
  <img class="prod" data-x="${x}" data-base="${base}" data-h="${h}" data-rot="${rot}" src="${IMG(sku)}" style="z-index:${z + 1}">`;
}

/** ตัดพื้นขาว: flood fill จากขอบรูป (สีใกล้ขาว) → โปร่ง ขอบนุ่ม แล้วครอปเหลือเฉพาะสินค้า */
const CUTOUT = `<script>
async function cutAll(){
  const imgs=[...document.querySelectorAll('img.prod')];
  await Promise.all(imgs.map(i=>i.decode()));
  for(const img of imgs){
    const w=img.naturalWidth,h=img.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,w,h),a=d.data;
    const far=(i)=>{const r=a[i],gg=a[i+1],b=a[i+2];return 255*3-(r+gg+b)};
    const seen=new Uint8Array(w*h),stack=[];
    for(let x=0;x<w;x++){stack.push(x,(h-1)*w+x)}for(let y=0;y<h;y++){stack.push(y*w,y*w+w-1)}
    while(stack.length){const p=stack.pop();if(seen[p])continue;const i=p*4;if(far(i)>42)continue;seen[p]=1;
      const x=p%w,y=(p/w)|0;if(x>0)stack.push(p-1);if(x<w-1)stack.push(p+1);if(y>0)stack.push(p-w);if(y<h-1)stack.push(p+w)}
    for(let p=0;p<w*h;p++){if(seen[p]){const f=far(p*4);a[p*4+3]=Math.min(255,Math.round(f*6))}}
    g.putImageData(d,0,0);
    let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(a[(y*w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    const cw=x1-x0+1,ch=y1-y0+1,o=document.createElement('canvas');o.width=cw;o.height=ch;o.getContext('2d').drawImage(c,x0,y0,cw,ch,0,0,cw,ch);
    const H=+img.dataset.h,W=H*cw/ch;o.className='prod';o.style.cssText=img.style.cssText+';left:'+(img.dataset.x-W/2)+'px;top:'+(img.dataset.base-H)+'px;width:'+W+'px;height:'+H+'px;transform:rotate('+img.dataset.rot+'deg)';
    img.replaceWith(o);
  }
  document.body.dataset.ready='1';
}
cutAll();
<\/script>`;

/** ป้ายส่วนลดวงกลมแบน (ไม่ไล่เฉด/ไม่มีเงา ตามกฎสีเว็บ) */
function badge(x, y, d, top, big, { bg = C.aqua, fg = '#fff', rot = -8, bigSize = 0.36, topSize = 0.13 } = {}) {
  return `<div class="abs" style="left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;border-radius:50%;background:${bg};color:${fg};display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(${rot}deg);z-index:20;line-height:1">
    <div style="font-size:${d * topSize}px;font-weight:600">${top}</div>
    <div style="font-size:${d * bigSize}px;font-weight:700;letter-spacing:-.02em;margin-top:${d * 0.02}px">${big}</div>
  </div>`;
}

const W = 1600, H = 800;

/** คูปองรูปตั๋ว (แบน) — ซ้ายชมพู "฿100" ขวาขาวโค้ด มีรอยปรุและรอยเว้าครึ่งวงกลม */
function ticket(cx, cy, w, { rot = -6, left: leftBg = C.aqua } = {}) {
  const h = w * 0.46, left = w * 0.56, notch = h * 0.13;
  return `<div class="abs" style="left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);z-index:20;filter:drop-shadow(0 ${h * 0.08}px ${h * 0.1}px rgba(13,116,124,.18))">
    <div class="abs" style="inset:0;border-radius:${h * 0.1}px;overflow:hidden;display:flex;
      -webkit-mask:radial-gradient(circle ${notch}px at ${left}px 0,transparent 98%,#000) top/100% 51% no-repeat,radial-gradient(circle ${notch}px at ${left}px 100%,transparent 98%,#000) bottom/100% 51% no-repeat">
      <div style="width:${left}px;background:${leftBg};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1">
        <div style="font-size:${h * 0.14}px;font-weight:600">ส่วนลด</div>
        <div style="font-size:${h * 0.42}px;font-weight:700;letter-spacing:-.03em">฿100</div>
      </div>
      <div style="flex:1;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${h * 0.05}px;border-left:${Math.max(2, h * 0.018)}px dashed ${leftBg}">
        <div style="font-size:${h * 0.12}px;font-weight:600;color:${C.ink}">ใช้โค้ด</div>
        <div style="font-size:${h * 0.15}px;font-weight:700;letter-spacing:.06em;color:${C.ink};border:${Math.max(2, h * 0.014)}px dashed ${C.aqua};border-radius:${h * 0.05}px;padding:${h * 0.03}px ${h * 0.06}px">SAVE100</div>
      </div>
    </div>
  </div>`;
}

/**
 * ข้อความไทยชิดซ้าย: หัวเรื่องใหญ่ 2 บรรทัด (คำเน้นสี aqua-deep) · บรรทัดรอง · ชิปขอบ aqua (ไม่มีป้ายเล็กเหนือหัวเรื่อง — พี่ต่อไม่เอา)
 * ขนาดคิดเผื่อมือถือ: สไลด์ถูกย่อเหลือ ~0.27 เท่า → หัวเรื่อง 120 = 32px · บรรทัดรอง 46 = 12px
 */
function copy({ lines, sub, chip, x = 130, y = 390, size = 120, subSize = 46, tone = 'aqua', dark = false }) {
  const T = TONES[tone];
  const line = (l) => l.replace(/\*(.+?)\*/g, `<span style="color:${dark ? C.pinkSoft : T.accent}">$1</span>`);
  return `<div class="abs" style="left:${x}px;top:${y}px;transform:translateY(-50%);z-index:10;color:${dark ? '#fff' : C.ink}">
    ${lines.map((l) => `<div style="font-size:${size}px;font-weight:700;line-height:1.16;letter-spacing:-.01em;white-space:nowrap">${line(l)}</div>`).join('')}
    ${sub ? `<div style="margin-top:${size * 0.18}px;font-size:${subSize}px;font-weight:500;line-height:1.35;color:${dark ? '#F4FBFB' : '#2F5A61'};white-space:nowrap">${sub}</div>` : ''}
    ${chip ? `<div style="display:inline-block;margin-top:${size * 0.3}px;padding:${subSize * 0.26}px ${subSize * 0.62}px;border-radius:999px;background:#fff;border:4px solid ${dark ? '#fff' : T.ring};color:${dark ? C.brand : C.ink};font-size:${subSize * 0.88}px;font-weight:600">${chip}</div>` : ''}
  </div>`;
}

const shelf = (skus, { cx = 1190, top = 668, rx = 330, edge } = {}) => {
  // สินค้า 4 ชิ้นชิดขวา (ขอบขวาสุด ~1500 ยังอยู่ในส่วนที่มือถือเห็น) ใหญ่ขึ้นให้เต็มฝั่งขวา
  const xs = [cx - 225, cx - 78, cx + 78, cx + 222];
  const hs = [300, 380, 340, 285];
  const zs = [2, 4, 3, 2];
  return podium(cx, top, rx, 52, 100, edge) + skus.map((sku, i) => product(sku, xs[i], top + 8 + (i === 1 ? -4 : 0), hs[i], { z: zs[i] })).join('');
};

/** ภาพขวา: หัวเรื่อง 2 บรรทัดใหญ่ซ้าย · ของฝั่งขวา */
function sideCopy(lines, sub, { dark = false, tone = 'aqua' } = {}) {
  const line = (l) => l.replace(/\*(.+?)\*/g, `<span style="color:${dark ? C.pinkSoft : TONES[tone].accent}">$1</span>`);
  return `<div class="abs" style="left:56px;top:200px;transform:translateY(-50%);z-index:10;color:${dark ? '#fff' : C.ink}">
    ${lines.map((l) => `<div style="font-size:68px;font-weight:700;line-height:1.15;white-space:nowrap">${line(l)}</div>`).join('')}
    ${sub ? `<div style="margin-top:10px;font-size:30px;font-weight:600;color:${dark ? '#F4FBFB' : '#2F5A61'}">${sub}</div>` : ''}
  </div>`;
}

// ป้าย/คูปองใช้สี accent ของโทนภาพนั้น (ตัวขาว)
const tag = (tone, more = {}) => ({ bg: TONES[tone].accent, ...more });
const ring = (tone) => TONES[tone].ring;
// ภาพขวา: แท่นเล็ก + สินค้า 3 ชิ้น
const sideShelf = (tone, [a, b, c]) => podium(615, 318, 150, 24, 70, ring(tone)) + product(a, 540, 324, 150, { z: 2 }) + product(b, 625, 322, 180, { z: 4 }) + product(c, 705, 326, 145, { z: 3 });
const sideSea = (tone) => sea(800, 400, { tone, cx: 0.76, cy: 0.42, r: 0.44 });

const banners = {
  // สไลด์ 5 ภาพ สลับโทน aqua · ลาเวนเดอร์ · aqua (กลับด้าน) · ชมพู · พีช (กลับด้าน)
  'hero-drinks-3': () => base(W, H, sea(W, H, { cx: 0.745 }) +
    copy({ lines: ['เครื่องดื่ม', '*สุขภาพ*'], sub: 'มัทฉะ โกโก้ มอลต์ ชงง่ายทุกเช้า', chip: 'ลดทันทีทุกรายการ' }) +
    shelf(['41813', '41820', '41818', '41810']) + badge(1398, 200, 190, 'ลดทันที', '20%', tag('pink'))),
  'hero-new-3': () => base(W, H, sea(W, H, { tone: 'lavender', cx: 0.745 }) +
    copy({ tone: 'lavender', lines: ['ของใหม่', '*ประจำสัปดาห์*'], sub: 'วิตามิน เซรั่ม และอีกหลายรายการ', chip: 'ส่งฟรีเมื่อครบ ฿1,000' }) +
    shelf(['41043', '84057', '41721', '83087'], { edge: ring('lavender') }) + badge(1398, 200, 180, 'NEW', 'ใหม่', tag('lavender', { bigSize: 0.3, topSize: 0.15 }))),
  'hero-wellness-3': () => base(W, H, sea(W, H, { cx: 0.26, mirror: true }) +
    copy({ x: 790, lines: ['ดูแลสุขภาพ', '*ได้ทุกวัน*'], sub: 'วิตามินซี น้ำมันปลา ส่งถึงบ้าน', chip: 'เก็บเงินปลายทางได้' }) +
    shelf(['40208', '40520', '82035', '83083'], { cx: 425 })),
  'hero-skin-3': () => base(W, H, sea(W, H, { tone: 'pink', cx: 0.745 }) +
    copy({ tone: 'pink', lines: ['ผิวชุ่มชื้น', '*สดใสทั้งวัน*'], sub: 'ไฮยา เซรั่ม ครีม และกันแดด', chip: 'เลือกชุดที่ใช่สำหรับผิวคุณ' }) +
    shelf(['84042', '84043', '84032', '84057'], { edge: ring('pink') }) + badge(1398, 200, 180, 'ใหม่', 'HYA', tag('pink', { bigSize: 0.3, topSize: 0.15 }))),
  'hero-snacks-3': () => base(W, H, sea(W, H, { tone: 'peach', cx: 0.26, mirror: true }) +
    copy({ tone: 'peach', x: 800, lines: ['ขนมสุขภาพ', '*ซื้อ 2 แถม 1*'], sub: 'ป๊อปคอร์น คุกกี้ ขนมกรอบ', chip: 'เลือกได้ทั้งหมวด' }) +
    shelf(['41576', '41577', '41575', '41567'], { cx: 425, edge: ring('peach') }) + badge(205, 200, 190, 'ซื้อ 2', 'แถม 1', tag('peach', { bigSize: 0.27, topSize: 0.17, rot: 8 }))),

  // ค่าตั้งต้น (ลำดับ 0 ในหลังบ้าน) — แสดงเต็มแถวเมื่อไม่มีสไลด์ใหญ่ · ไม่ใช่โฆษณา: ไม่มีป้ายส่วนลด/คูปอง · โทนสีหลักของธีม (พี่ต่อ 2026-12-11)
  // คอมเต็มแถว 8:3 (ตัดบนล่างละ 100) · มือถือ 16:9 (ตัดข้างละ 89) → ของสำคัญอยู่ในกรอบกลาง x 89–1511 · y 100–700 เหมือนสไลด์
  'hero-default-1': () => base(W, H, sea(W, H, { cx: 0.745 }) +
    copy({ lines: ['สุขภาพดี', '*เริ่มได้ทุกวัน*'], sub: 'อาหารเสริม เครื่องดื่ม ผิวพรรณ', chip: 'ส่งตรงถึงหน้าบ้านคุณ' }) +
    shelf(['40208', '41813', '84042', '41577'])),

  // ภาพขวา 4 ภาพ (เลื่อนขึ้นวน) — คนละโทน
  'side-freeship-3': () => base(800, 400, sideSea('aqua') + sideCopy(['*ส่งฟรี*', 'ครบ ฿1,000'], 'ทุกออเดอร์ทั่วไทย') + sideShelf('aqua', ['40520', '41577', '41818'])),
  'side-coupon-3': () => base(800, 400, sideSea('pink') + sideCopy(['ลูกค้าใหม่', 'ลด *฿100*'], 'ใช้โค้ด SAVE100', { tone: 'pink' }) + ticket(620, 205, 270, { rot: -7, left: TONES.pink.accent })),
  'side-cod-3': () => base(800, 400, sideSea('lavender') + sideCopy(['เก็บเงิน', '*ปลายทาง*'], 'ได้ของแล้วค่อยจ่าย', { tone: 'lavender' }) + sideShelf('lavender', ['83083', '40522', '41042'])),
  'side-best-3': () => base(800, 400, sideSea('peach') + sideCopy(['สินค้า', '*ขายดี*'], 'ที่ลูกค้าซื้อซ้ำบ่อย', { tone: 'peach' }) + sideShelf('peach', ['41813', '40711', '84043'])),

  // ป๊อปอัปต้อนรับ (แสดงเต็มภาพ ไม่ครอป)
  'popup-hello-3': () => base(1600, 600, sea(1600, 600, { tone: 'pink', cx: 0.84, cy: 0.5, r: 0.5 }) +
    copy({ tone: 'pink', lines: ['ยินดีต้อนรับ', 'ลด *฿100* ทันที'], sub: 'ใช้โค้ดตอนชำระเงินครั้งแรก', x: 110, y: 300, size: 100, subSize: 40 }) +
    podium(1385, 492, 200, 32, 90, ring('pink')) + product('41577', 1310, 498, 270, { z: 2 }) + product('41820', 1460, 500, 290, { z: 3 }) + ticket(1035, 300, 330, { rot: -6, left: TONES.pink.accent })),
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [name, html] of Object.entries(banners)) {
    if (ONLY && !ONLY.split(',').includes(name)) continue;
    const doc = html();
    const m = doc.match(/html,body\{width:(\d+)px;height:(\d+)px/);
    const p = await b.newPage({ viewport: { width: +m[1], height: +m[2] } });
    await p.setContent(doc, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForSelector('body[data-ready]', { timeout: 30000 });
    await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 });
    await p.close();
    console.log('ok', name);
  }
  await b.close();
})();
