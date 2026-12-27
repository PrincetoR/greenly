import { createElement, type CSSProperties, type ReactNode } from 'react';
import type { CategoryIconName } from '@/lib/types';
import { ICON_NODES } from '@/lib/catalog/category-icon-data';
import { ICON_MOTIONS } from './category-icon-motions';

/**
 * ไอคอนแบบขยับ (แผงข้าง และหมวดหมู่หน้าแรก) "ตามรูป" (พี่ต่อ: หม้อก็เปิดปิดฝา) — แยกชิ้นส่วนของไอคอนเพื่อให้ขยับทีละชิ้น
 * เส้นยกมาจาก lucide (ISC) หน้าตาตอนนิ่งจึงเหมือนไอคอนเดิม · ท่า (keyframes) อยู่ใน app/side-icons.css
 *
 * `m(ท่า, จุดหมุน, ดีเลย์)` = ชิ้นที่ขยับ · พิกัดจุดหมุนเป็นหน่วยของ viewBox 24×24
 * `hidden` = ชิ้นเสริมที่เห็นเฉพาะตอนขยับ (ไอน้ำ เศษคุกกี้ ฯลฯ)
 */
const m = (motion: string, origin = '12px 12px', delay = 0, hidden = false) => ({
  className: hidden ? 'si si-hidden' : 'si',
  style: { '--m': `si-${motion}`, transformOrigin: origin, animationDelay: `calc(${delay}s - var(--si-offset, 0s))` } as CSSProperties,
});

/** เส้นที่ค่อย ๆ ถูกเขียนใหม่ — pathLength=1 ให้ท่า draw ใช้ได้กับเส้นทุกความยาว */
const draw = (delay = 0) => ({ ...m('draw', '12px 12px', delay), pathLength: 1 });

const WHEAT = [
  'M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z',
  'M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z',
  'M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z',
  'M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z',
  'M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z',
  'M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z',
];

const BOX = (
  <>
    <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
    <path d="M12 22V12" />
    <polyline points="3.29 7 12 12 20.71 7" />
  </>
);

const ICONS: Record<string, ReactNode> = {
  // ---------- หมวดหมู่สินค้า ----------
  // ช่องขวาบนเด้งออกจากตาราง หมุนเป็นข้าวหลามตัด แล้วกลับเข้าที่
  grid: (
    <>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" {...m('tile', '17.5px 6.5px')} />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </>
  ),
  // หลอดดูดขึ้นลง น้ำในแก้วกระเพื่อม
  'cup-soda': (
    <>
      <path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8" />
      <path d="M5 8h14" />
      <path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0" {...m('slosh', '12px 15px')} />
      <path d="m12 8 1-6h2" {...m('straw', '12px 8px')} />
    </>
  ),
  // ไอร้อนลอยขึ้นทีละเส้น
  coffee: (
    <>
      <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
      <path d="M6 2v2" {...m('steam', '6px 4px')} />
      <path d="M10 2v2" {...m('steam', '10px 4px', 0.3)} />
      <path d="M14 2v2" {...m('steam', '14px 4px', 0.6)} />
    </>
  ),
  // เมล็ดงอกจากก้านทีละคู่ จากโคนขึ้นยอด — จุดหมุนคือจุดที่เมล็ดติดก้าน จึงไม่ขยายทับกัน
  wheat: (
    <>
      <path d="M2 22 16 8" />
      <path d={WHEAT[0]} {...m('sprout-1', '5px 19px')} />
      <path d={WHEAT[3]} {...m('sprout-1', '5px 19px')} />
      <path d={WHEAT[1]} {...m('sprout-2', '9px 15px')} />
      <path d={WHEAT[4]} {...m('sprout-2', '9px 15px')} />
      <path d={WHEAT[2]} {...m('sprout-3', '13px 11px')} />
      <path d={WHEAT[5]} {...m('sprout-3', '13px 11px')} />
      <path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z" {...m('sprout-4', '16px 8px')} />
    </>
  ),
  // โดนกัด แล้วเศษกระเด็น
  cookie: (
    <>
      <g {...m('munch')}>
        <path d="M11.496 2c.324-.016.558.292.529.615a4 4 0 004.235 4.368.713.713 0 01.758.757 4 4 0 004.366 4.237c.323-.03.63.204.614.527a10 10 0 01-2.915 6.566A1 1 0 114.93 4.918 10 10 0 0111.496 2" />
        <path d="M11 17h.01M12 12h.01M16 16h.01M7 14h.01M9 8h.01" />
      </g>
      <path d="M16 3h.01" {...m('crumb-up', '16px 3px')} />
      <path d="M21 4h.01" {...m('crumb-out', '21px 4px', 0.1)} />
      <path d="M21 8h.01" {...m('crumb-down', '21px 8px', 0.2)} />
    </>
  ),
  apple: (
    <>
      <path d="M12 6.528V3a1 1 0 0 1 1-1h0" {...m('stem', '12px 6.5px')} />
      <path d="M12 3c1-2 3.5-2 4.5-1-1 2-3.500 2-4.500 1" {...m('stem', '12px 3px', 0.1, true)} />
      <path d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21" {...m('squish', '12px 22px')} />
    </>
  ),
  // ลูกเชอร์รีแกว่งสลับกัน ใบกระพือ
  cherry: (
    <>
      <path d="M7 14c3.22-2.91 4.29-8.75 5-12 1.66 2.38 4.94 9 5 12" />
      <path d="M2 17a5 5 0 0 0 10 0c0-2.76-2.5-5-5-3-2.5-2-5 .24-5 3Z" {...m('dangle', '7px 14px')} />
      <path d="M12 17a5 5 0 0 0 10 0c0-2.76-2.5-5-5-3-2.5-2-5 .24-5 3Z" {...m('dangle', '17px 14px', 0.5)} />
      <path d="M22 9c-4.29 0-7.14-2.33-10-7 5.71 0 10 4.67 10 7Z" {...m('flap', '12px 2px')} />
    </>
  ),
  // ดึงแครอตขึ้น ใบส่าย
  carrot: (
    <g {...m('pull')}>
      <path d="M15 16a1 1 0 0 0-7-7q-4 4-5.987 12.385a.5.5 0 0 0 .602.602Q11 20 15 16l-3-3" />
      <path d="m8 15-2.58-2.58" />
      <path d="M15 9q4 4 7 0-3-4-7 0 4-4 0-7-4 3 0 7" {...m('stem', '15px 9px')} />
    </g>
  ),
  // แคปซูลแยกครึ่ง เม็ดยาร่วง
  pill: (
    <>
      <path d="M8.5 8.5 3.5 13.5a4.95 4.95 0 1 0 7 7l5-5Z" {...m('capsule-low')} />
      <path d="m15.5 15.5 5-5a4.95 4.95 0 1 0-7-7l-5 5Z" {...m('capsule-high')} />
      <path d="M11 13h.01" {...m('grain', '11px 13px', 0, true)} />
      <path d="M13 11h.01" {...m('grain', '13px 11px', 0.12, true)} />
      <path d="M13.500 13.500h.01" {...m('grain', '13.5px 13.5px', 0.22, true)} />
    </>
  ),
  // เปิดปิดฝาหม้อ พอเปิดมีไอพุ่ง
  'cooking-pot': (
    <>
      <path d="M2 12h20" />
      <path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" />
      <g {...m('lid', '4px 8px')}>
        <path d="m4 8 16-4" />
        <path d="m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8" />
      </g>
      <path d="M9 10V8" {...m('puff', '9px 9px', 0, true)} />
      <path d="M13 10V7.500" {...m('puff', '13px 9px', 0.15, true)} />
      <path d="M17 10V8.500" {...m('puff', '17px 9px', 0.3, true)} />
    </>
  ),
  // ช้อนส้อมเคาะกัน
  utensils: (
    <>
      <g {...m('clink-left', '7px 22px')}>
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
        <path d="M7 2v20" />
      </g>
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" {...m('clink-right', '21px 22px')} />
    </>
  ),
  leaf: (
    <g {...m('flutter', '2px 21px')}>
      <path d="M11 20a10 10 0 0010-10 25.9 25.9 0 00-1.04-7.281 1 1 0 00-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0011 20" />
      <path d="M2 21a5 5 0 012.911-4.544C7.613 15.212 8.351 15.24 11 13" />
    </g>
  ),
  // ดาวใหญ่หมุนวาบ ดาวเล็กกะพริบสลับ
  sparkles: (
    <>
      <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" {...m('flare')} />
      <g {...m('twinkle', '20px 4px', 0.3)}>
        <path d="M20 2v4" />
        <path d="M22 4h-4" />
      </g>
      <circle cx="4" cy="20" r="2" {...m('twinkle', '4px 20px', 0.8)} />
    </>
  ),
  heart: <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" {...m('beat')} />,
  // ฝากล่องของขวัญเด้งเปิด
  gift: (
    <>
      <path d="M12 11v10" />
      <path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" />
      <g {...m('unwrap', '3px 11px')}>
        <path d="M12 7v4" />
        <path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5" />
        <rect x="3" y="7" width="18" height="4" rx="1" />
      </g>
      <path d="M12 10h.01" {...m('crumb-up', '12px 10px', 0, true)} />
      <path d="M16 10h.01" {...m('crumb-out', '16px 10px', 0.1, true)} />
    </>
  ),
  // ของหย่อนลงถุง
  'shopping-bag': (
    <>
      <circle cx="12" cy="3" r="1.500" {...m('drop-in', '12px 3px', 0, true)} />
      <g {...m('squish', '12px 22px', 0.35)}>
        <path d="M3.103 6.034h17.794" />
        <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
        <path d="M16 10a4 4 0 0 1-8 0" {...m('handle', '12px 10px')} />
      </g>
    </>
  ),
  // สินค้าบนแถบเมนูล่าง — ถุงย่อแล้วเด้ง ของพุ่งออกมาสามชิ้นแล้วร่วงกลับลงถุง (แยกจาก shopping-bag ของแผงหมวด)
  'tab-products': (
    <>
      <path d="M12 10.5 9.6 8.200a1.600 1.600 0 0 1 2.400-2.100 1.600 1.600 0 0 1 2.400 2.100z" fill="currentColor" strokeWidth="1" {...m('goods-left', '12px 8px', 0, true)} />
      <path d="M12 4.500q.600 2.900 3.500 3.500-2.900.600-3.500 3.500-.600-2.900-3.500-3.500 2.900-.600 3.500-3.500z" fill="currentColor" strokeWidth="1" {...m('goods-top', '12px 8px', 0, true)} />
      <rect width="4.500" height="4.500" x="9.750" y="5.750" rx="1" fill="currentColor" strokeWidth="1" {...m('goods-right', '12px 8px', 0, true)} />
      <g {...m('bag-burst', '12px 22px')}>
        <path d="M3.103 6.034h17.794" />
        <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
        <path d="M16 10a4 4 0 0 1-8 0" {...m('bag-handle', '12px 10px')} />
      </g>
    </>
  ),
  package: (
    <g {...m('hop', '12px 22px')}>
      {BOX}
      <path d="m7.5 4.27 9 5.15" {...draw(0.3)} />
    </g>
  ),
  shirt: <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" {...m('hang', '12px 2px')} />,
  // กะพริบตา
  baby: (
    <g {...m('tilt')}>
      <path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" />
      <path d="M9 12h.01" {...m('blink', '9px 12px')} />
      <path d="M15 12h.01" {...m('blink', '15px 12px')} />
      <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" {...m('smile', '12px 16px')} />
    </g>
  ),
  // ยกเวท
  dumbbell: (
    <g {...m('rep')}>
      <path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z" />
      <path d="m2.5 21.5 1.4-1.4" />
      <path d="m20.1 3.9 1.4-1.4" />
      <path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z" />
      <path d="m9.6 14.4 4.8-4.8" />
    </g>
  ),
  // หลังคาเด้งลอยแล้วตกลงมาทับจนบ้านยุบ ฝุ่นกระจาย ประตูวาดใหม่ (เส้นเดียวของ lucide แยกเป็นหลังคา+ผนัง)
  home: (
    <>
      <g {...m('home-land', '12px 21px')}>
        <path d="M3 10v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9" />
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" {...m('home-door')} pathLength={1} />
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10" {...m('home-roof', '12px 10px')} />
      </g>
      <path d="M0 21h-1.5" {...m('dust-left', '0px 21px', 0, true)} />
      <path d="M24 21h1.5" {...m('dust-right', '24px 21px', 0, true)} />
    </>
  ),
  // หยดเล็กเด้งขึ้นลง หยดใหญ่พองเต้น (อาบน้ำและดูแลผิวกาย)
  droplets: (
    <>
      <path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" {...m('fall', '7px 11px')} />
      <path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" {...m('squish', '15px 21px', 0.25)} />
    </>
  ),
  // ละอองฉีดออกทีละจุดจากหัวสเปรย์ (น้ำหอม)
  'spray-can': (
    <>
      <path d="M11 7h.01" {...m('twinkle', '11px 7px')} />
      <path d="M7 5h.01" {...m('twinkle', '7px 5px', 0.12)} />
      <path d="M7 9h.01" {...m('twinkle', '7px 9px', 0.12)} />
      <path d="M3 3h.01" {...m('twinkle', '3px 3px', 0.24)} />
      <path d="M3 7h.01" {...m('twinkle', '3px 7px', 0.24)} />
      <path d="M3 11h.01" {...m('twinkle', '3px 11px', 0.24)} />
      <rect width="4" height="4" x="15" y="5" />
      <path d="m19 9 2 2v10c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V11l2-2" />
      <path d="m13 14 8-2" />
      <path d="m13 19 8-2" />
    </>
  ),
  // ใบบนหุบ-อ้าแบบตัดผม (เส้นผม)
  scissors: (
    <>
      <g {...m('swing', '12px 12px')}>
        <circle cx="6" cy="6" r="3" />
        <path d="M8.12 8.12 12 12" />
        <path d="M14.8 14.8 20 20" />
      </g>
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.12 15.88" />
    </>
  ),
  // ยิ้มกว้างแล้วกะพริบตา (ช่องปาก)
  smile: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" {...m('smile', '12px 15px')} />
      <path d="M9 9h.01" {...m('blink', '9px 9px')} />
      <path d="M15 9h.01" {...m('blink', '15px 9px')} />
    </>
  ),

  // ---------- เมนูหลังบ้าน ----------
  // กราฟพุ่ง (พี่ต่อ 2026-12-10) — เส้นยอดขายถูกลากขึ้นใหม่ พอถึงยอดหัวลูกศรพุ่งเด้งออก
  dashboard: (
    <>
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="m7 15 4-4 3 3 6-7" {...draw()} />
      <path d="M15 7h5v5" {...m('shoot', '20px 7px', 0.85)} />
    </>
  ),
  // กล่องกระโดด เส้นเทปถูกวาดใหม่ — ท่าเดียวกับไอคอนหมวด "แพ็กเกจ" (พี่ต่อ 2026-12-10)
  products: (
    <g {...m('hop', '12px 22px')}>
      {BOX}
      <path d="m7.5 4.27 9 5.15" {...draw(0.3)} />
    </g>
  ),
  // เปิดแฟ้ม กระดาษโผล่
  categories: (
    <>
      <path d="M4 20a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
      <path d="M9 12V8.500h8V12" {...m('paper', '13px 12px', 0, true)} />
      <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4" {...m('folder', '12px 20px')} />
    </>
  ),
  // กรอบรูป ตราเล็กที่มุมล่างขวาถูกกดประทับลงมา — ตราเป็นวงเส้น ไม่ถมทึบ ให้เข้ากับไอคอนเส้นตัวอื่น (พี่ต่อ 2026-12-10)
  stamps: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <circle cx="15.5" cy="15.5" r="2.5" {...m('stamp', '15.5px 15.5px')} />
    </>
  ),
  // ป้ายราคาแกว่งจากรูร้อยเชือก
  promotions: (
    <g {...m('swing', '7.5px 7.5px')}>
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </g>
  ),
  // โฆษณา = โทรโข่ง (พี่ต่อ 2026-12-11 ขอไอคอนใหม่) — ปากโข่งเชิดขึ้นตะโกน คลื่นเสียงสองวงโผล่ไล่กันหน้าปาก
  // เส้นจาก lucide megaphone เลื่อนซ้าย 1.5 ให้มีที่วางคลื่นเสียง
  homepage: (
    <>
      <g {...m('shout', '6.5px 12px')}>
        <path d="M9.5 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 19.5 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 9.5 14h-6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M4.5 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 8.5 14" />
        <path d="M6.5 6v8" />
      </g>
      <path d="M21 7.8a3 3 0 0 1 0 4.4" {...m('shout-wave', '21px 10px', 0.1, true)} />
      <path d="M22.6 6a5 5 0 0 1 0 8" {...m('shout-wave', '22.6px 10px', 0.25, true)} />
    </>
  ),
  // ใบเสร็จพิมพ์ออกมา
  orders: (
    <g {...m('print', '12px 2px')}>
      <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />
      <path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" {...draw(0.4)} />
      <path d="M12 17V7" {...draw(0.6)} />
    </g>
  ),
  // รถวิ่ง ล้อหมุน มีเส้นลม
  shipping: (
    <>
      <g {...m('rumble')}>
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
        <path d="M15 18H9" />
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      </g>
      {[7, 17].map((x) => (
        <g key={x}>
          <circle cx={x} cy="18" r="2" />
          <path d={`M${x} 16.300v1.200`} {...m('wheel', `${x}px 18px`)} />
        </g>
      ))}
      <path d="M-1 8h3" {...m('wind', '0px 8px', 0, true)} />
      <path d="M-2 12h3" {...m('wind', '0px 12px', 0.25, true)} />
    </>
  ),
  // รูดบัตร
  payments: (
    <g {...m('swipe')}>
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
      <path d="M6 14h2" {...m('chip', '6px 14px')} />
    </g>
  ),
  // กระเป๋าเงินขยับรับเงิน
  accounting: (
    <g {...m('pop')}>
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </g>
  ),
  // ลูกศรหล่นเข้าถาด
  'money-in': (
    <>
      <g {...m('fall')}>
        <path d="M12 3v11" />
        <path d="m7 10 5 5 5-5" />
      </g>
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </>
  ),
  // ลูกศรพุ่งออกจากถาด
  'money-out': (
    <>
      <g {...m('rise')}>
        <path d="M12 15V4" />
        <path d="m7 8 5-5 5 5" />
      </g>
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </>
  ),
  // สองคนผงกหัวทักกัน
  users: (
    <>
      <g {...m('greet')}>
        <circle cx="9" cy="7" r="4" />
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      </g>
      <g {...m('greet', '12px 12px', 0.5)}>
        <path d="M16 3.128a4 4 0 0 1 0 7.744" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </g>
    </>
  ),
  // โปรไฟล์บน header มือถือ — หัวพองเป็นหน้าเต็มวง ยิ้ม แล้วหดกลับเป็นคน (พี่ต่อ 2026-12-09: ไม่ต้องขยิบตา) (หน้าตาเห็นเฉพาะตอนขยับ)
  profile: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" {...m('me-body', '12px 21px')} />
      <circle cx="12" cy="7" r="4" {...m('me-head', '12px 7px')} />
      <path d="M8.75 10h.01" {...m('me-eye', '8.75px 10px', 0, true)} />
      <path d="M15.25 10h.01" {...m('me-eye', '15.25px 10px', 0, true)} />
      <path d="M7.8 14.2q4.2 4 8.4 0" {...m('me-smile', '12px 15px', 0, true)} pathLength={1} />
    </>
  ),
  // เฟืองหมุน
  settings: (
    <>
      <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" {...m('gear')} />
      <circle cx="12" cy="12" r="3" {...m('pop')} />
    </>
  ),
};

const ORIGIN: Record<string, string> = { c: 'center', b: 'bottom', t: 'top', l: 'left', r: 'right', bl: 'left bottom', br: 'right bottom', tl: 'left top', tr: 'right top' };
/** ท่าที่ไล่เขียนเส้น ต้องมี pathLength=1 ให้ใช้ได้กับเส้นทุกความยาว */
const DRAWN = new Set(['draw', 'ink', 'crack']);

/**
 * "ท่า@จุดหมุน+ดีเลย์" (category-icon-motions.ts) → props ของชิ้นที่ขยับ
 * จุดหมุนแบบตัวอักษรอิงกรอบของชิ้นนั้นเอง (fill-box) — ไม่ต้องคำนวณพิกัดทีละชิ้นเหมือนตัวที่วาดเอง
 */
function auto(spec: string, hidden = false) {
  const [, motion, origin = 'c', delay = '0'] = /^([\w-]+)(?:@([^+]+))?(?:\+([\d.]+))?$/.exec(spec) ?? [];
  const px = origin.includes('px');
  const base = m(motion, px ? origin : ORIGIN[origin], Number(delay), hidden);
  return { ...base, style: { ...base.style, ...(px ? {} : { transformBox: 'fill-box' as const }) }, ...(DRAWN.has(motion) ? { pathLength: 1 } : {}) };
}

/** ไอคอนหมวดหมู่ที่ไม่ได้วาดแยกชิ้นใน ICONS — วาดจากเส้น lucide ชุดเดียวกับไอคอนนิ่ง แล้วใส่ท่าตามสเปก */
function autoIcon(name: CategoryIconName): ReactNode {
  const node = ICON_NODES[name];
  const spec = ICON_MOTIONS[name] ?? { p: {} };
  const group = new Map<number, string>();
  const own = new Map<number, string>();
  for (const [key, motion] of Object.entries(spec.p)) {
    const ids = key.split(',').map(Number);
    if (ids.length > 1) ids.forEach((i) => group.set(i, key));
    else own.set(ids[0], motion);
  }
  const part = (i: number) => {
    const [tag, attrs] = node[i];
    const motion = own.get(i);
    return createElement(tag, { key: i, ...attrs, ...(motion ? auto(motion) : {}) });
  };
  const done = new Set<string>();
  const out: ReactNode[] = [];
  node.forEach((_, i) => {
    const key = group.get(i);
    if (!key) return void out.push(part(i));
    if (done.has(key)) return;
    done.add(key);
    out.push(
      <g key={`g${key}`} {...auto(spec.p[key])}>
        {key.split(',').map((id) => part(Number(id)))}
      </g>,
    );
  });
  spec.x?.forEach(([tag, attrs, motion], j) => out.push(createElement(tag, { key: `x${j}`, ...attrs, ...auto(motion, true) })));
  return out;
}

/** เมนูที่ใช้ไอคอนหมวดหมู่ตัวเดียวกัน — บทความ = หนังสือเปิด (พี่ต่อ 2026-12-10: ลองกระดาษ ตัวหนังสือล้วน ปากกา แล้วไม่เอา) */
const SAME_AS: Record<string, CategoryIconName> = { articles: 'book-open', reviews: 'star', assistant: 'pencil', theme: 'palette' };

export function SideIcon({ name: asked }: { name: string }) {
  const name = SAME_AS[asked] ?? asked;
  const body = ICONS[name] ?? (name in ICON_NODES ? autoIcon(name as CategoryIconName) : ICONS['shopping-bag']);
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {body}
    </svg>
  );
}
