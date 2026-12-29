import type { CategoryIconName } from '@/lib/types';
import type { IconNode } from '@/lib/catalog/category-icon-data';

/**
 * ท่าขยับของไอคอนหมวดหมู่ที่ไม่ได้วาดแยกชิ้นใน side-icons.tsx (พี่ต่อ 2026-12-10: เลือกได้ 100 แบบ ชี้แล้วต้องขยับ)
 * ขยับ "ตามรูป" ทีละชิ้นเหมือนตัวที่วาดเอง — ห้ามขยับทั้งก้อนแบบเดียวกันทุกตัว · ท่า (keyframes) อยู่ใน app/side-icons.css
 *
 * p: key = เลขชิ้นใน ICON_NODES ("2" ชิ้นเดียว · "0,1,2" = จับกลุ่มขยับด้วยกัน ชิ้นในกลุ่มยังมีท่าของตัวเองซ้อนได้)
 *    ค่า = "ท่า@จุดหมุน+ดีเลย์" · จุดหมุน c b t l r bl br tl tr = ขอบกรอบของชิ้นนั้นเอง หรือ "12px 12px" = พิกัด viewBox
 * x: ชิ้นเสริมที่เห็นเฉพาะตอนขยับ (ไอน้ำ ประกาย หยดน้ำ) — ท่าต้องมี opacity ในตัว ไม่งั้นมองไม่เห็น
 */
export interface IconMotion {
  p: Record<string, string>;
  x?: [IconNode[number][0], Record<string, string | number>, string][];
}

const stagger = (ids: number[], motion: string, step: number, start = 0) => Object.fromEntries(ids.map((id, i) => [String(id), `${motion}+${(start + i * step).toFixed(2)}`]));

export const ICON_MOTIONS: Partial<Record<CategoryIconName, IconMotion>> = {
  // ---------- อาหารและเครื่องดื่ม ----------
  milk: { p: { '0,1,2': 'tip@b', '2': 'slosh@c+.15' } }, // เอียงขวดรินนม น้ำข้างในกระเพื่อม
  wine: { p: { '1,2,3': 'tilt@b', '1': 'slosh@c+.1' } }, // แกว่งแก้ว ไวน์หมุนวน
  'glass-water': { p: { '0,1': 'squish@b', '1': 'slosh@c+.1' } },
  citrus: { p: { '0,1,2,3': 'spin@c', '2': 'draw+.3', '3': 'draw+.4' } }, // ฝานส้มหมุน กลีบถูกวาดใหม่
  grape: { p: { '0': 'stem@bl', ...stagger([1, 5, 4, 3, 2, 6, 7, 8], 'pop@c', 0.06, 0.1) } }, // ลูกองุ่นพองทีละลูกจากขั้ว
  banana: { p: { '0,1': 'tilt@b', '0': 'draw+.2' } },
  salad: { p: { '1': 'squish@b+.3', '2': 'hop@b', '3': 'hop@b+.1', '4': 'hop@b+.2' } }, // ผักเด้งในชาม
  soup: { p: { '0,1': 'squish@b+.2', '2': 'stem@bl', '5': 'steam@b', '4': 'steam@b+.25', '3': 'steam@b+.5' } }, // ไอร้อนลอย ช้อนคน
  sandwich: { p: { '0': 'hop@b', '4': 'squish@c+.25', '1,2,3': 'squish@t+.3' } }, // ขนมปังแผ่นบนเด้ง ไส้ยุบ
  pizza: { p: { '0,1,2,3,4': 'tilt@bl', '0': 'pop@c+.2', '1': 'pop@c+.35' } },
  croissant: { p: { '0,1,2,3,4': 'hop@b', '2': 'stem@bl+.2', '3': 'stem@tr+.2' } },
  'cake-slice': { p: { '3': 'fall@c', '0': 'draw+.25', '1': 'draw+.4' } }, // เชอร์รีเด้งบนเค้ก ชั้นครีมถูกวาด
  'ice-cream-cone': { p: { '1,2': 'squish@b', '0': 'tilt@t+.1' } },
  candy: { p: { '0,1,3': 'tilt@c', '2': 'flap@bl', '4': 'flap@tr' } }, // บิดห่อลูกอม ปลายห่อสะบัด
  popcorn: {
    p: { '0': 'hop@b', '1,2,3': 'squish@b+.25' },
    x: [
      ['circle', { cx: 8, cy: 3, r: 1 }, 'crumb-up+.1'],
      ['circle', { cx: 16, cy: 2, r: 1 }, 'crumb-out+.2'],
    ],
  }, // ข้าวโพดแตกกระเด็นออกจากถัง
  egg: { p: { '0': 'tilt@b' }, x: [['path', { d: 'M7 13l2.5 1.5 2-2 2.5 2 2.5-1.5' }, 'crack+.15']] }, // ไข่โยก เปลือกร้าว
  fish: { p: { '0,1,2,3,4,5': 'swim@c', '3': 'flutter@r', '4': 'stem@bl+.1', '5': 'stem@tl+.1' } }, // ว่าย หางโบก ครีบขยับ
  beef: { p: { '0,1,2': 'squish@b', '2': 'pop@c+.2' } },
  drumstick: { p: { '0,1': 'swing@tr', '0': 'squish@c+.2' } },
  bean: { p: { '0,1': 'tilt@c', '1': 'draw+.2' } },
  nut: { p: { '0,2': 'hop@b', '0': 'stem@b+.1', '1': 'squish@t+.2' } }, // ฝาเมล็ดเด้งขึ้น ขั้วส่าย
  donut: { p: { '0,1': 'spin@c', '1': 'pop@c+.3' } },
  'chef-hat': { p: { '0,1': 'squish@b', '1': 'draw+.3' } },

  // ---------- สุขภาพ ----------
  'heart-pulse': { p: { '0': 'beat@c', '1': 'draw' } }, // หัวใจเต้น เส้นชีพจรวิ่ง
  stethoscope: { p: { '3,4': 'tilt@tl', '4': 'pop@c+.25', '0,1': 'pop@b+.4' } },
  syringe: { p: { '0,1': 'push@c', '3': 'draw+.2' }, x: [['path', { d: 'M2.5 21.5h.01' }, 'grain+.35']] }, // กดก้านฉีด ยาหยดจากปลายเข็ม
  tablets: { p: { '0,3': 'hop@b', '1,2': 'hop@b+.3', '3': 'draw+.15', '2': 'draw+.45' } }, // เม็ดยาเด้งสลับกัน
  thermometer: { p: { '0': 'squish@b+.4' }, x: [['path', { d: 'M12 16V9' }, 'fill-up@b']] }, // ปรอทขึ้น
  bandage: { p: { '4,5,6': 'tilt@c', ...stagger([0, 2, 3, 1], 'pop@c', 0.1, 0.1) } },
  activity: { p: { '0': 'draw' } },
  brain: { p: { '2,3,4,5,6,7': 'pop@c', '0': 'draw+.15', '1': 'draw+.3' } }, // สมองพอง ร่องกลางถูกวาด
  bone: { p: { '0': 'swing@c' } },
  eye: { p: { '0,1': 'wink@c', '1': 'look@c' } }, // กะพริบตา ตาดำกลอกซ้ายขวา
  'hand-heart': { p: { '1': 'beat@c', '0,2,3': 'squish@bl+.2' } },
  'shield-plus': { p: { '0': 'squish@b', '1,2': 'flare@c+.15' } }, // บวกหมุนวาบในโล่
  // ---------- ความงาม ----------
  flower: { p: { '1,2,3,4,5,6,7,8,9': 'spin@c', '0': 'pop@c+.2' } }, // กลีบหมุน เกสรพอง
  'flower-2': { p: { '0,1': 'swing@b', '3': 'flutter@bl', '4': 'flutter@br+.15' } },
  gem: { p: { '0,1,2': 'tilt@b', '0': 'draw+.2' }, x: [['path', { d: 'M20 2v3M18.5 3.5h3' }, 'twinkle+.25']] },
  crown: { p: { '0': 'hop@b', '1': 'draw+.3' }, x: [['path', { d: 'M12 0v2M11 1h2' }, 'twinkle+.35']] },
  brush: { p: { '0,1,2': 'swing@tr' }, x: [['path', { d: 'M8 22.5c2-1 4-1 6 0' }, 'ink+.3']] }, // ปัดแปรง ทิ้งรอยสี
  palette: { p: { '0': 'tilt@c', ...stagger([1, 2, 3, 4], 'pop@c', 0.1, 0.15) } }, // จุดสีพองทีละจุด
  glasses: { p: { '0,1,2,3,4': 'hop@b', '3': 'stem@br+.1', '4': 'stem@bl+.1' }, x: [['path', { d: 'M5 13l2-2' }, 'glow+.3']] },
  sun: { p: { '1,2,3,4,5,6,7,8': 'spin@c', '0': 'pop@c+.15' } }, // รัศมีหมุน ดวงพอง
  moon: {
    p: { '0': 'tilt@c' },
    x: [
      ['path', { d: 'M19 2v3M17.5 3.5h3' }, 'twinkle+.1'],
      ['path', { d: 'M22 8h.01' }, 'twinkle+.4'],
    ],
  },
  star: { p: { '0': 'twinkle@c' } },
  feather: { p: { '0,2': 'flutter@bl', '1': 'draw+.2' } },
  bath: {
    p: { '1,2,3,4': 'squish@b', '0': 'stem@br+.1' },
    x: [
      ['circle', { cx: 14, cy: 8, r: 1 }, 'puff+.1'],
      ['circle', { cx: 17.5, cy: 6, r: 1.2 }, 'puff+.3'],
    ],
  }, // ฟองลอยจากอ่าง
  'shower-head': { p: { '0,1,2': 'tilt@tl', ...stagger([5, 4, 6, 3, 8, 7, 9], 'drip@c', 0.08) } }, // หัวฝักบัวส่าย น้ำหยดทีละเม็ด
  hand: { p: { '0,1,2,3': 'wave@b', '0': 'stem@b+.15', '2': 'stem@b+.25' } }, // โบกมือ
  footprints: { p: { '0,3': 'hop@b', '1,2': 'hop@b+.4' } }, // ก้าวเท้าสลับ
  'wand-sparkles': { p: { '0,1': 'swing@bl', '2,5': 'twinkle@c+.2', '3,6': 'twinkle@c+.35', '4,7': 'twinkle@c+.5' } }, // โบกไม้ ประกายตามทีละจุด

  // ---------- บ้านและสวน ----------
  sofa: { p: { '0,1,2,3,4': 'squish@b', '4': 'draw+.2' } },
  lamp: {
    p: { '1': 'swing@t', '0': 'draw+.2' },
    x: [
      ['path', { d: 'M7 14l-1.5 2.5' }, 'glow+.15'],
      ['path', { d: 'M17 14l1.5 2.5' }, 'glow+.15'],
    ],
  }, // โป๊ะไฟแกว่ง แสงส่อง
  bed: {
    p: { '1,2,3': 'squish@b' },
    x: [
      ['path', { d: 'M14 1h3l-3 3h3' }, 'puff+.1'],
      ['path', { d: 'M19 4h2l-2 2h2' }, 'puff+.4'],
    ],
  }, // Zz ลอยขึ้น
  'washing-machine': { p: { '0,1,2,3,4': 'shake@b', '4': 'spin@c' } }, // เครื่องสั่น น้ำในถังหมุน
  lightbulb: {
    p: { '0': 'squish@b', '1': 'draw+.2', '2': 'draw+.3' },
    x: [
      ['path', { d: 'M3 8H1.5' }, 'glow'],
      ['path', { d: 'M22.5 8H21' }, 'glow'],
      ['path', { d: 'M5 1.5l1 1' }, 'glow+.1'],
      ['path', { d: 'M19 1.5l-1 1' }, 'glow+.1'],
    ],
  }, // หลอดสว่าง แสงกระจาย
  fan: { p: { '0': 'spin@12px 12px' } },
  'trash-2': { p: { '3,4': 'lid@l', '0': 'draw+.3', '1': 'draw+.4' } }, // ฝาถังเปิดปิด
  sprout: { p: { '0': 'stem@b', '1': 'flap@r+.15' } }, // ต้นกล้าแตกใบ
  'tree-pine': { p: { '0': 'tilt@b' } },
  shovel: {
    p: { '0,1,2': 'push@c' },
    x: [
      ['circle', { cx: 4, cy: 20, r: 0.8 }, 'crumb-up+.3'],
      ['circle', { cx: 6, cy: 21, r: 0.8 }, 'crumb-out+.35'],
    ],
  }, // ขุดดิน ดินกระเด็น
  tractor: {
    p: { '0,1,2,3,4,5,6,7,8': 'rumble@b' },
    x: [
      ['circle', { cx: 18, cy: 3, r: 1 }, 'puff'],
      ['circle', { cx: 19, cy: 1, r: 1.3 }, 'puff+.3'],
    ],
  }, // รถสั่น ควันพ่น
  bug: { p: { '0,1,10': 'rumble@c', '3,4,5': 'flutter@l', '6,7,8': 'flutter@r+.1', '2': 'stem@bl', '9': 'stem@br' } }, // ขาไต่ หนวดกระดิก
  dog: { p: { '0,1,2,3,4': 'tilt@b', '1': 'wink@c+.3', '3': 'wink@c+.3', '0': 'pop@c+.15' } }, // เอียงหัว กะพริบตา
  cat: { p: { '0,1,2,3': 'tilt@b', '1': 'wink@c+.25', '2': 'wink@c+.25' } },
  'paw-print': { p: { '3': 'squish@b', ...stagger([0, 1, 2], 'pop@c', 0.1, 0.15) } }, // อุ้งเท้ากด นิ้วพองทีละนิ้ว
  bird: { p: { '0,1,2,3,4,5': 'hop@b', '5': 'flap@tr', '2': 'pop@l+.2' } }, // นกเด้ง กระพือปีก

  // ---------- อุปกรณ์และอื่น ๆ ----------
  smartphone: {
    p: { '0': 'shake@c', '1': 'pop@c+.2' },
    x: [
      ['path', { d: 'M2 9v6' }, 'glow'],
      ['path', { d: 'M22 9v6' }, 'glow+.05'],
    ],
  }, // มือถือสั่น
  laptop: { p: { '0': 'squish@b', '1': 'draw+.2' } },
  headphones: { p: { '0': 'squish@b' }, x: [['path', { d: 'M13 4v4.5M13 4l2.5 1' }, 'puff+.15']] }, // ตัวโน้ตลอยจากหูฟัง
  camera: { p: { '0': 'squish@b+.15', '1': 'pop@c' }, x: [['path', { d: 'M18 3.5l1.5-1.5' }, 'glow+.1']] }, // เลนส์ซูม แฟลชวาบ
  watch: { p: { '0': 'gear@12px 12px', '1': 'stem@b', '2': 'stem@t' } }, // เข็มหมุน
  'gamepad-2': { p: { '0,1': 'flare@c', '2': 'pop@c+.2', '3': 'pop@c+.35' } },
  // หนังสือเด้งอย่างเดียว (พี่ต่อ 2026-12-30: เดิมพลิกหน้ากระดาษ — เส้นแบน 2 มิติพอมีหน้ากระดาษพลิกแล้วดูแปลก · ลองบรรทัดตัวหนังสือเขียนขึ้นแล้วไม่เอา อย่าใส่กลับทั้งคู่)
  'book-open': { p: { '0,1': 'hop@b' } },
  pencil: { p: { '0,1': 'swing@bl' }, x: [['path', { d: 'M5 22h7' }, 'ink+.2']] }, // เขียนแล้วมีเส้นตาม
  music: { p: { '0,1,2': 'tilt@b', '1': 'hop@b+.1', '2': 'hop@b+.3' } }, // ตัวโน้ตเต้นตามจังหวะ
};
