/**
 * ล้าง DB แล้วใส่ข้อมูลสาธิตใหม่ทั้งหมด + รูป placeholder ใน public/seed/
 *   npm run seed
 * ระวัง: **ลบข้อมูลทุกตาราง** (ใช้เพื่อ reset demo/dev) — DB ที่ไม่ใช่ localhost ต้องใส่ --yes-wipe-remote ยืนยันเอง
 *
 * รันด้วย tsx จึง import โมดูลที่มี 'server-only' ไม่ได้ — เขียนผ่าน lib/db/collections.ts (ไม่มี server-only)
 *
 * ค่าเริ่มต้นสร้างประวัติออเดอร์ย้อนหลัง 24 เดือนให้แดชบอร์ดมีสถิติดู · `--no-history` = orders ว่าง (e2e ใช้ เพราะเทสต์นับออเดอร์)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { closeDb } from '../src/lib/db/client';
import { replaceCollection } from '../src/lib/db/collections';
import { env } from '../src/lib/env';
import path from 'node:path';
import { hashPassword } from '../src/lib/auth/password';
import type { Article, Category, Homepage, Order, Payment, Product, Promotion, Settings, Stamp, User } from '../src/lib/types';
import { CARRIERS } from '../src/lib/shipping/carriers';
import { beamFee, mockReference, type BeamChannelId } from '../src/lib/payments/beam';

const ROOT = process.cwd();
const SEED_IMG = path.join(ROOT, 'public', 'seed');

const now = new Date();
const WITH_HISTORY = !process.argv.includes('--no-history');
const iso = (d: Date) => d.toISOString();
const daysFromNow = (n: number) => new Date(now.getTime() + n * 86_400_000);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '-').replace(/^-|-$/g, '');

/* ---------- ตราบนรูป ----------
 * โลโก้ Giffarine ตามที่ลูกค้าบรีฟ (ค่าเริ่มต้น ใช้กับทุกสินค้า) — ไฟล์ต้นฉบับจากเว็บทางการ giffarine.com (โลโก้ขาวพื้นโปร่ง สำหรับ header สี)
 * เก็บคู่กันที่ public/seed/giffarine-logo-white.png · ไฟล์ที่ใช้จริง (stamp-giffarine-blue.png) = โลโก้เดิมเปลี่ยนเป็นสี #5C88DA ไม่มีพื้นหลัง (พี่ต่อสั่ง 2026-12-09)
 * เครื่องหมายการค้าเป็นของ Giffarine · ลูกค้าส่งไฟล์ของจริงมาแล้ว เปลี่ยนรูปที่หน้า /admin/stamps */
// ตัวเลือกเพิ่ม 3 แบบ (ไม่ใช้กับทุกสินค้า — เลือกรายสินค้า): ขาวล้วน · พื้นน้ำเงิน Giffarine ตัวหนังสือขาว · พื้นขาวตัวหนังสือน้ำเงิน
const stamps: Stamp[] = [
  { id: 's-giffarine', name: 'โลโก้ Giffarine', image: '/seed/stamp-giffarine-blue.png', corner: 'bottom-right', size: 24, applyAll: true, active: true, sortOrder: 10 },
  { id: 's-giffarine-white', name: 'โลโก้ Giffarine (สีขาว)', image: '/seed/stamp-giffarine-white.png', corner: 'bottom-right', size: 24, applyAll: false, active: true, sortOrder: 11 },
  { id: 's-giffarine-on-blue', name: 'โลโก้ Giffarine (พื้นน้ำเงิน ตัวหนังสือขาว)', image: '/seed/stamp-giffarine-on-blue.png', corner: 'bottom-right', size: 24, applyAll: false, active: true, sortOrder: 12 },
  { id: 's-giffarine-on-white', name: 'โลโก้ Giffarine (พื้นขาว ตัวหนังสือน้ำเงิน)', image: '/seed/stamp-giffarine-on-white.png', corner: 'bottom-right', size: 24, applyAll: false, active: true, sortOrder: 13 },
  // ตัวอย่างแถบโปรแบบ Shopee (12.12 · ส่งฟรี · ส่วนลด) เต็มแถวล่างของรูป — ให้ลูกค้าเห็นว่าใช้ทำแถบแคมเปญได้ (พี่ต่อ 2026-12-11)
  { id: 's-promo-1212', name: 'แถบโปร 12.12 ส่งฟรี ส่วนลด (ตัวอย่าง)', image: '/seed/stamp-promo-1212.png', corner: 'bottom-full', size: 24, applyAll: false, active: true, sortOrder: 50 },
];

/* ---------- categories ---------- */
// icon = ไอคอน lucide บนการ์ดหน้าแรก · withImage = สร้างรูป placeholder ให้ — ข้อมูลสาธิตใช้ไอคอนล้วน (พี่ต่อ: สวยกว่า) แต่ตั้งค่ายังอัปโหลดรูปได้
const categorySeed: { id: string; name: string; emoji: string; hue: number; icon: Category['icon']; withImage?: boolean }[] = [
  { id: 'c-drinks', name: 'เครื่องดื่มสุขภาพ', emoji: '🥤', hue: 150, icon: 'cup-soda' },
  { id: 'c-grains', name: 'ธัญพืชและถั่ว', emoji: '🌾', hue: 40, icon: 'wheat' },
  { id: 'c-snacks', name: 'ขนมเพื่อสุขภาพ', emoji: '🍪', hue: 20, icon: 'cookie' },
  { id: 'c-supplement', name: 'อาหารเสริม', emoji: '💊', hue: 200, icon: 'pill' },
  { id: 'c-kitchen', name: 'ของใช้ในครัว', emoji: '🍳', hue: 260, icon: 'cooking-pot' },
  { id: 'c-dried', name: 'ผลไม้อบแห้ง', emoji: '🍑', hue: 340, icon: 'cherry' },
  { id: 'c-tea', name: 'ชาและกาแฟ', emoji: '☕', hue: 25, icon: 'coffee' },
  { id: 'c-beauty', name: 'ความงามและผิว', emoji: '✨', hue: 300, icon: 'sparkles' },
];

const categories: Category[] = categorySeed.map((c, i) => ({
  id: c.id,
  slug: slugify(c.name),
  name: c.name,
  sortOrder: (i + 1) * 10,
  active: true,
  image: c.withImage ? `/seed/${c.id}.svg` : null,
  icon: c.icon,
}));

/* ---------- products ---------- */
type Seed = [name: string, baht: number, stock: number, desc: string, featured?: boolean];
const productSeed: Record<string, Seed[]> = {
  'c-drinks': [
    ['น้ำผักผลไม้สกัดเย็น 250 มล.', 89, 120, 'สกัดเย็นวันต่อวัน ไม่ใส่น้ำตาล ไม่ผ่านความร้อน คงคุณค่าวิตามินครบถ้วน', true],
    ['ชาเขียวมัทฉะออร์แกนิก 100 กรัม', 350, 40, 'มัทฉะเกรดพิธีชงชาจากอุจิ บดละเอียด สีเขียวสด กลิ่นหอมนุ่ม'],
    ['คอมบูชารสขิงมะนาว 330 มล.', 95, 80, 'เครื่องดื่มหมักชาธรรมชาติ มีโพรไบโอติกส์ ซ่าเบา ๆ สดชื่น', true],
    ['นมอัลมอนด์ไม่หวาน 1 ลิตร', 129, 60, 'อัลมอนด์แท้ 8% ไม่เติมน้ำตาล เหมาะกับคนแพ้แลคโตส'],
  ],
  'c-grains': [
    ['ข้าวโอ๊ตโรลด์ 1 กก.', 159, 90, 'โอ๊ตเต็มเมล็ดจากออสเตรเลีย ใยอาหารสูง ต้มหรือแช่ค้างคืนก็ได้', true],
    ['เมล็ดเจีย 500 กรัม', 220, 55, 'โอเมก้า 3 สูง เพิ่มความอิ่ม ใส่ในโยเกิร์ตหรือสมูทตี้'],
    ['อัลมอนด์อบธรรมชาติ 500 กรัม', 289, 70, 'อบแห้งไม่ใส่เกลือ ไม่ใส่น้ำมัน กรอบทุกเม็ด'],
    ['ควินัว 3 สี 500 กรัม', 245, 45, 'โปรตีนครบ 9 ชนิด ปราศจากกลูเตน หุงง่ายใน 15 นาที'],
  ],
  'c-snacks': [
    ['กราโนล่าน้ำผึ้งอัลมอนด์ 300 กรัม', 189, 100, 'อบกรอบด้วยน้ำผึ้งแท้ ไม่ใส่น้ำตาลทราย กินกับนมหรือโยเกิร์ต', true],
    ['สาหร่ายอบกรอบรสดั้งเดิม 6 ซอง', 99, 150, 'สาหร่ายเกาหลีอบด้วยน้ำมันมะกอก โซเดียมต่ำ'],
    ['โปรตีนบาร์ช็อกโกแลต 12 แท่ง', 420, 35, 'โปรตีน 20 กรัมต่อแท่ง น้ำตาลต่ำ อิ่มนานเหมาะหลังออกกำลังกาย'],
    ['ถั่วลูกไก่อบกรอบ 150 กรัม', 79, 130, 'อบไม่ทอด โปรตีนและใยอาหารสูง กินเล่นแทนขนมกรุบกรอบ'],
  ],
  'c-supplement': [
    ['วิตามินซี 1000 มก. 60 เม็ด', 390, 50, 'เสริมภูมิคุ้มกัน ดูดซึมดี ทานวันละ 1 เม็ดหลังอาหาร'],
    ['โพรไบโอติกส์ 10 สายพันธุ์ 30 แคปซูล', 690, 30, 'จุลินทรีย์ดี 10,000 ล้าน CFU ดูแลระบบย่อยและลำไส้', true],
    ['น้ำมันปลาโอเมก้า 3 90 แคปซูล', 850, 25, 'EPA/DHA เข้มข้น จากปลาน้ำลึกนอร์เวย์ ไม่มีกลิ่นคาว'],
    ['คอลลาเจนเปปไทด์ 200 กรัม', 590, 40, 'ละลายง่ายในน้ำเย็น ไม่มีกลิ่น ไม่มีรส 5,000 มก. ต่อช้อน'],
  ],
  'c-kitchen': [
    ['ขวดแก้วสมูทตี้พร้อมฝา 500 มล.', 149, 60, 'แก้วบอโรซิลิเกตทนร้อน-เย็น ฝาไม้ไผ่พร้อมหลอดสแตนเลส'],
    ['เครื่องชั่งอาหารดิจิทัล', 359, 20, 'ละเอียด 1 กรัม สูงสุด 5 กก. หน้าจอ LED ถอดล้างได้', true],
    ['กล่องถนอมอาหารแก้ว 3 ชิ้น', 490, 30, 'ฝาซิลิโคนล็อค 4 ด้าน เข้าไมโครเวฟและเตาอบได้'],
    ['หลอดสแตนเลสพร้อมแปรง 4 ชิ้น', 89, 200, 'ใช้ซ้ำได้ ลดขยะพลาสติก มาพร้อมถุงผ้าพกพา'],
  ],
  'c-dried': [
    ['มะม่วงอบแห้งไม่ใส่น้ำตาล 200 กรัม', 145, 80, 'มะม่วงน้ำดอกไม้สุกอบลมร้อน หวานธรรมชาติ ไม่เติมน้ำตาล', true],
    ['แครนเบอร์รี่อบแห้ง 250 กรัม', 165, 65, 'เปรี้ยวอมหวาน แหล่งสารต้านอนุมูลอิสระ ใส่สลัดหรือกราโนล่า'],
    ['กล้วยหอมอบกรอบ 100 กรัม', 59, 120, 'อบกรอบไม่ทอด ไม่ใส่น้ำมัน หวานจากผลไม้ล้วน'],
    ['ผลไม้รวมอบแห้ง 5 ชนิด 300 กรัม', 199, 50, 'มะม่วง สับปะรด มะละกอ แก้วมังกร กีวี ไม่ใส่สารกันบูด'],
  ],
  'c-tea': [
    ['ชาอู่หลงออร์แกนิก 20 ซอง', 159, 70, 'ใบชาเต็มใบจากดอยแม่สลอง หอมละมุน ชงร้อนหรือเย็นได้'],
    ['กาแฟดริปคั่วกลาง 10 ซอง', 219, 55, 'อาราบิก้าจากเชียงราย คั่วสดทุกสัปดาห์ ดริปแบ็กพร้อมชง', true],
    ['ชาขิงผสมมะนาว 15 ซอง', 129, 90, 'ขิงแก่สกัด อุ่นท้อง ไม่ใส่น้ำตาล ชงดื่มก่อนนอน'],
  ],
  'c-beauty': [
    ['เซรั่มวิตามินซี 30 มล.', 490, 40, 'วิตามินซีเข้มข้น 15% ผิวกระจ่างใส ไม่ระคายเคือง', true],
    ['สบู่ธรรมชาติน้ำมันมะพร้าว 100 กรัม', 89, 150, 'ทำมือ ไม่ใส่สารกันเสีย เหมาะกับผิวแพ้ง่าย'],
    ['ลิปบาล์มขี้ผึ้งแท้ 5 กรัม', 129, 120, 'ขี้ผึ้งธรรมชาติผสมน้ำมันอัลมอนด์ บำรุงริมฝีปากแห้งแตก'],
  ],
};

const products: Product[] = [];
let sku = 1;
for (const [categoryId, seeds] of Object.entries(productSeed)) {
  for (const [name, baht, stock, description, featured] of seeds) {
    const id = `p-${String(sku).padStart(3, '0')}`;
    // สินค้าที่สร้างก่อนมี createdAt เก่ากว่า เพื่อให้ "สินค้าใหม่" เรียงได้จริง · ทุกตัวเก่ากว่าประวัติออเดอร์ (24 เดือน)
    const createdAt = iso(daysFromNow(-(760 - sku * 4)));
    products.push({
      id,
      sku: `SKU-${String(sku).padStart(4, '0')}`,
      slug: slugify(`SKU-${String(sku).padStart(4, '0')}`),
      name,
      description,
      details: '',
      howToUse: '',
      categoryId,
      price: baht * 100,
      stock,
      // 6 ตัวแรกมี 3 รูป (มุมต่าง ๆ จำลองด้วยเฉดสีต่างกัน) ให้ปัดดูแกลเลอรีได้ (พี่ต่อขอเลื่อนดูรูปแบบ Shopee)
      stampIds: [],
      images: sku <= 6 ? [`/seed/${id}.svg`, `/seed/${id}-2.svg`, `/seed/${id}-3.svg`] : [`/seed/${id}.svg`],
      active: true,
      featured: Boolean(featured),
      createdAt,
      updatedAt: createdAt,
    });
    sku += 1;
  }
}

/* ---------- placeholder images ---------- */
function placeholderSvg(name: string, emoji: string, hue: number): string {
  const short = name.length > 22 ? `${name.slice(0, 22)}…` : name;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 55% 92%)"/>
      <stop offset="1" stop-color="hsl(${hue} 45% 78%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <circle cx="400" cy="340" r="190" fill="hsl(${hue} 50% 97% / .7)"/>
  <text x="400" y="400" font-size="220" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <text x="400" y="650" font-size="40" font-family="system-ui, sans-serif" font-weight="600"
        fill="hsl(${hue} 35% 25%)" text-anchor="middle">${short}</text>
</svg>
`;
}

/* ---------- promotions (สัมพันธ์กับวันที่รัน seed) ---------- */
const basePromo = { createdAt: iso(now), updatedAt: iso(now) };
const promotions: Promotion[] = [
  {
    id: 'promo-drinks20',
    name: 'ลด 20% เครื่องดื่มสุขภาพ',
    type: 'discount',
    active: true,
    startsAt: iso(daysFromNow(-1)),
    endsAt: iso(daysFromNow(14)),
    scope: { kind: 'categories', ids: ['c-drinks'] },
    discount: { mode: 'percent', value: 20 },
    coupon: null,
    bogo: null,
    limits: { totalUses: null, perProductQty: 5, perCustomer: null },
    ...basePromo,
  },
  {
    id: 'promo-save100',
    name: 'คูปอง SAVE100 ลดทันที 100 บาท',
    type: 'coupon',
    active: true,
    startsAt: iso(daysFromNow(-1)),
    endsAt: iso(daysFromNow(30)),
    scope: { kind: 'all', ids: [] },
    discount: { mode: 'fixed', value: 10000 },
    coupon: { code: 'SAVE100', minSubtotal: 50000, freeShipping: false },
    bogo: null,
    limits: { totalUses: 50, perProductQty: null, perCustomer: 1 },
    ...basePromo,
  },
  {
    id: 'promo-snack-b2g1',
    name: 'ขนมสุขภาพ ซื้อ 2 แถม 1',
    type: 'bogo',
    active: true,
    startsAt: iso(daysFromNow(-1)),
    endsAt: iso(daysFromNow(7)),
    scope: { kind: 'categories', ids: ['c-snacks'] },
    discount: null,
    coupon: null,
    bogo: { buyQty: 2, getQty: 1 },
    limits: { totalUses: null, perProductQty: null, perCustomer: 1 },
    ...basePromo,
  },
  {
    // คูปองลดเป็นบาท เฉพาะสินค้าที่ระบุ (พี่ต่อขอเพิ่ม) — ชาเขียวมัทฉะ p-002
    id: 'promo-matcha50',
    name: 'คูปอง MATCHA50 ลด 50 บาท มัทฉะ',
    type: 'coupon',
    active: true,
    startsAt: iso(daysFromNow(-1)),
    endsAt: iso(daysFromNow(21)),
    scope: { kind: 'products', ids: ['p-002'] },
    discount: { mode: 'fixed', value: 5000 },
    coupon: { code: 'MATCHA50', minSubtotal: null, freeShipping: false },
    bogo: null,
    limits: { totalUses: 100, perProductQty: null, perCustomer: 2 },
    ...basePromo,
  },
  {
    id: 'promo-upcoming',
    name: 'Flash Sale อาหารเสริม ลด 150 บาท',
    type: 'discount',
    active: true,
    startsAt: iso(daysFromNow(3)),
    endsAt: iso(daysFromNow(5)),
    scope: { kind: 'categories', ids: ['c-supplement'] },
    // ขั้นต่ำ ฿1,000 — สินค้าอาหารเสริมจริงมีราคาไม่ถึง ฿150 ลด ฿150 ทั้งหมวดจะเหลือ ฿0 (พี่ต่อ 2026-12-12)
    discount: { mode: 'fixed', value: 15000, minPrice: 100000 },
    coupon: null,
    bogo: null,
    limits: { totalUses: 20, perProductQty: 2, perCustomer: 1 },
    ...basePromo,
  },
  {
    id: 'promo-expired',
    name: 'ลด 10% ทั้งร้าน กลางเดือน',
    type: 'discount',
    active: true,
    startsAt: iso(daysFromNow(-30)),
    endsAt: iso(daysFromNow(-10)),
    scope: { kind: 'all', ids: [] },
    discount: { mode: 'percent', value: 10 },
    coupon: null,
    bogo: null,
    limits: { totalUses: null, perProductQty: null, perCustomer: null },
    ...basePromo,
  },
  // โปรในอดีต 2 ตัว — ประวัติออเดอร์อ้างถึง ให้แดชบอร์ดเทียบ "ก่อน/ระหว่างโปร" ได้
  {
    id: 'promo-past-coupon',
    name: 'คูปอง SUMMER50 ลด 50 บาท',
    type: 'coupon',
    active: true,
    startsAt: iso(daysFromNow(-150)),
    endsAt: iso(daysFromNow(-120)),
    scope: { kind: 'all', ids: [] },
    discount: { mode: 'fixed', value: 5000 },
    coupon: { code: 'SUMMER50', minSubtotal: 30000, freeShipping: false },
    bogo: null,
    limits: { totalUses: null, perProductQty: null, perCustomer: null },
    ...basePromo,
  },
  {
    id: 'promo-past-anniv',
    name: 'ครบรอบร้าน ลด 15% ธัญพืชและขนม',
    type: 'discount',
    active: true,
    startsAt: iso(daysFromNow(-275)),
    endsAt: iso(daysFromNow(-255)),
    scope: { kind: 'categories', ids: ['c-grains', 'c-snacks'] },
    discount: { mode: 'percent', value: 15 },
    coupon: null,
    bogo: null,
    limits: { totalUses: null, perProductQty: null, perCustomer: null },
    ...basePromo,
  },
];

/* ---------- ประวัติออเดอร์สาธิต 24 เดือน (deterministic — RNG seed คงที่ รันกี่ครั้งก็ได้ชุดเดิมเมื่อ now เท่ากัน) ---------- */
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const customers = [
  ['สมชาย ใจดี', '0812345678', '12/3 ถ.สุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110'],
  ['วราภรณ์ ศรีสุข', '0898765432', '99 หมู่ 4 ต.บางพลี อ.บางพลี สมุทรปราการ 10540'],
  ['ณัฐพล พงษ์พานิช', '0861112222', '45 ซ.ลาดพร้าว 71 เขตวังทองหลาง กรุงเทพฯ 10310'],
  ['พิมพ์ชนก ทองดี', '0923334444', '7/1 ถ.นิมมานเหมินท์ ต.สุเทพ อ.เมือง เชียงใหม่ 50200'],
  ['อรุณ แสงทอง', '0845556666', '210 ถ.มิตรภาพ ต.ในเมือง อ.เมือง ขอนแก่น 40000'],
  ['กมลวรรณ บุญมา', '0957778888', '88 ถ.ราชดำเนิน ต.ในเมือง อ.เมือง นครศรีธรรมราช 80000'],
  ['ธีรภัทร วงศ์สวัสดิ์', '0639990000', '15 ซ.รามคำแหง 24 เขตหัวหมาก กรุงเทพฯ 10240'],
  ['ศิริพร มั่นคง', '0871234567', '3/5 ถ.เพชรเกษม ต.หาดใหญ่ อ.หาดใหญ่ สงขลา 90110'],
  ['ปิยะ รักษ์ดี', '0819876543', '120 ถ.ศรีนครินทร์ เขตประเวศ กรุงเทพฯ 10250'],
  ['จิราพร แก้วใส', '0902468135', '56 หมู่ 2 ต.บ้านฉาง อ.บ้านฉาง ระยอง 21130'],
  ['วีระ ชัยชนะ', '0881357924', '9 ถ.พหลโยธิน ต.ปากเพรียว อ.เมือง สระบุรี 18000'],
  ['นภัสสร อินทร์แก้ว', '0651122334', '31 ซ.สุขุมวิท 101 เขตพระโขนง กรุงเทพฯ 10260'],
] as const;

/** น้ำหนักต่อหมวด — ให้หมวดเครื่องดื่ม/ขนมขายดี ของใช้ในครัวขายน้อย แดชบอร์ดจะได้เห็นความต่าง */
const categoryWeight: Record<string, number> = { 'c-drinks': 0.26, 'c-snacks': 0.2, 'c-grains': 0.16, 'c-dried': 0.1, 'c-supplement': 0.09, 'c-tea': 0.08, 'c-beauty': 0.06, 'c-kitchen': 0.05 };

/** ช่องทาง Beam ที่ลูกค้าสาธิตเลือก (น้ำหนักตามความนิยมในไทย) */
const beamChannelWeight: [BeamChannelId, number][] = [
  ['promptpay', 0.5],
  ['card', 0.2],
  ['mobile_banking', 0.14],
  ['truemoney', 0.07],
  ['shopeepay', 0.04],
  ['linepay', 0.03],
  ['installment', 0.02],
];
const RETURN_REASONS = ['ไม่มีผู้รับ ติดต่อไม่ได้', 'ที่อยู่ไม่ชัดเจน', 'ผู้รับปฏิเสธรับสินค้า', 'กล่องเสียหายระหว่างขนส่ง'];
const BOX_SIZES = ['A', 'B', 'C', 'D'];

/** ลำดับ [orders, payments] — payments เป็น ledger ฝั่ง Beam (mock) ที่อ้างถึงออเดอร์ */
function demoOrders(): { orders: Order[]; payments: Payment[] } {
  const payments: Payment[] = [];
  const rand = mulberry32(20260914);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const weightedProduct = () => {
    let r = rand();
    for (const [cid, w] of Object.entries(categoryWeight)) {
      if (r < w) return pick(products.filter((p) => p.categoryId === cid));
      r -= w;
    }
    return pick(products);
  };
  const past = promotions.filter((p) => new Date(p.startsAt) < now);
  const inScope = (p: Promotion, prod: Product) => p.scope.kind === 'all' || (p.scope.kind === 'categories' ? p.scope.ids.includes(prod.categoryId) : p.scope.ids.includes(prod.id));

  const orders: Order[] = [];
  const perDay = new Map<string, number>();
  const DAYS = 730;
  for (let i = -DAYS; i <= 0; i++) {
    const dayStart = daysFromNow(i);
    const progress = (i + DAYS) / DAYS;
    // ร้านโตขึ้นเรื่อย ๆ · เสาร์-อาทิตย์ขายดีกว่า · ช่วงมีโปรออเดอร์เพิ่ม (ให้ "ก่อน/ระหว่างโปร" ต่างกันจริง)
    let rate = 0.2 + 0.85 * progress;
    if ([0, 6].includes(dayStart.getDay())) rate *= 1.35;
    // โปรที่กำลังใช้อยู่ตอนนี้ไม่ให้ประวัติใช้ (quota ต้องว่างให้ลูกค้า/e2e) — ใช้เฉพาะโปรในอดีต
    const LIVE_NOW = ['promo-drinks20', 'promo-save100', 'promo-snack-b2g1', 'promo-matcha50'];
    const livePromos = past.filter((p) => new Date(p.startsAt) <= dayStart && new Date(p.endsAt) > dayStart && !LIVE_NOW.includes(p.id));
    if (livePromos.length) rate *= 1.6;
    let count = Math.floor(rate) + (rand() < rate % 1 ? 1 : 0) + (rand() < 0.12 ? 1 : 0);
    if (i === 0) count = Math.min(count, 2);

    for (let n = 0; n < count; n++) {
      const createdAt = new Date(dayStart.getTime());
      createdAt.setHours(8 + Math.floor(rand() * 14), Math.floor(rand() * 60), Math.floor(rand() * 60), 0);
      if (createdAt > now) createdAt.setTime(now.getTime() - 60_000 * (n + 1));
      const [name, phone, address] = pick(customers);
      const chosen = new Map<string, Product>();
      const lineCount = rand() < 0.5 ? 1 : rand() < 0.7 ? 2 : 3;
      while (chosen.size < lineCount) {
        const p = weightedProduct();
        chosen.set(p.id, p);
      }
      const promo = livePromos.length && rand() < 0.65 ? pick(livePromos) : null;
      const lines: Order['lines'] = [];
      const usages: Order['promotionUsages'] = [];
      let subtotal = 0;
      for (const p of chosen.values()) {
        const qty = rand() < 0.65 ? 1 : rand() < 0.7 ? 2 : 3;
        const full = p.price * qty;
        subtotal += full;
        let discount = 0;
        let promotionId: string | null = null;
        if (promo && promo.type === 'discount' && promo.discount && inScope(promo, p)) {
          discount = promo.discount.mode === 'percent' ? Math.round((full * promo.discount.value) / 100) : Math.min(full, promo.discount.value * qty);
          promotionId = promo.id;
          usages.push({ promotionId: promo.id, productId: p.id, qty });
        }
        lines.push({ productId: p.id, name: p.name, image: p.images[0] ?? null, unitPrice: p.price, qty, discount, promotionId, isGift: false });
      }
      let couponCode: string | null = null;
      let discountTotal = lines.reduce((s, l) => s + l.discount, 0);
      if (promo && promo.type === 'coupon' && promo.coupon && promo.discount && subtotal >= (promo.coupon.minSubtotal ?? 0)) {
        couponCode = promo.coupon.code;
        discountTotal += Math.min(subtotal - discountTotal, promo.discount.value);
        usages.push({ promotionId: promo.id, productId: null, qty: 1 });
      }
      const net = subtotal - discountTotal;
      const shippingFee = net >= settings.freeShippingMin! ? 0 : settings.shippingFee;
      const total = net + shippingFee;
      const ageDays = -i;
      const ageH = (now.getTime() - createdAt.getTime()) / 3_600_000;
      // วงจร: เก่า → ถึงมือลูกค้า · 2–4 วัน → ระหว่างจัดส่ง · 1–2 วัน → รอแพ็ค/กำลังแพ็ค · วันนี้ → รอชำระ/รอแพ็ค · ตีกลับ 2% ของที่ส่งแล้ว · ยกเลิก 5%
      let status: Order['status'];
      if (ageDays > 1 && rand() < 0.05) status = 'cancelled';
      else if (ageDays > 6) status = rand() < 0.02 ? 'returned' : 'done';
      else if (ageDays > 2) status = 'shipped';
      else if (ageDays > 0) status = rand() < 0.5 ? 'packing' : 'paid';
      else status = ageH > 6 ? 'paid' : 'pending';
      const paymentMethod: Order['paymentMethod'] = rand() < 0.7 ? 'beam' : 'cod';
      const ymd = createdAt.toISOString().slice(0, 10).replace(/-/g, '');
      const seq = (perDay.get(ymd) ?? 0) + 1;
      perDay.set(ymd, seq);
      const id = `o-h${String(orders.length + 1).padStart(4, '0')}`;
      const orderNo = `OD-${ymd}-${String(seq).padStart(4, '0')}`;
      const history: Order['history'] = [{ at: iso(createdAt), type: 'pending', by: 'customer', note: 'ลูกค้าสั่งซื้อ' }];
      const later = (h: number) => iso(new Date(Math.min(createdAt.getTime() + h * 3_600_000, now.getTime() - 1000)));

      // การชำระเงิน
      let payment: Order['payment'] = null;
      if (paymentMethod === 'beam') {
        let r = rand();
        let channel: BeamChannelId = 'promptpay';
        for (const [c, w] of beamChannelWeight) {
          if (r < w) {
            channel = c;
            break;
          }
          r -= w;
        }
        if (channel === 'installment' && total < 300000) channel = 'card';
        const fee = beamFee(channel, total);
        const paid = status !== 'pending';
        // ลองจ่ายไม่สำเร็จก่อน 4% (เห็นรายการ failed ใน ledger)
        if (rand() < 0.04) {
          payments.push({ id: `pay-h${String(payments.length + 1).padStart(4, '0')}`, orderId: id, orderNo, provider: 'beam', channel: 'card', amount: total, fee: 0, net: 0, status: 'failed', reference: mockReference(`${id}-fail`), installmentTerm: null, customer: { name, phone }, refunds: [], createdAt: later(0.05), updatedAt: later(0.1), paidAt: null, expiresAt: later(0.25) });
        }
        const refunded = status === 'cancelled' && paid;
        const pay: Payment = {
          id: `pay-h${String(payments.length + 1).padStart(4, '0')}`,
          orderId: id,
          orderNo,
          provider: 'beam',
          channel,
          amount: total,
          fee: paid ? fee : 0,
          net: paid ? total - fee : 0,
          status: refunded ? 'refunded' : paid ? 'succeeded' : 'pending',
          reference: paid ? mockReference(id) : null,
          installmentTerm: channel === 'installment' ? pick([3, 6, 10] as const) : null,
          customer: { name, phone },
          refunds: refunded ? [{ id: `rf-${id}`, amount: total, reason: 'ยกเลิกคำสั่งซื้อ', at: later(30), by: 'admin' }] : [],
          createdAt: later(0.1),
          updatedAt: later(0.2),
          paidAt: paid ? later(0.2) : null,
          expiresAt: later(0.35),
        };
        payments.push(pay);
        payment = { provider: 'beam', channel, paymentId: pay.id, status: pay.status, amount: total, fee: pay.fee, paidAt: pay.paidAt, refundedAmount: refunded ? total : 0 };
        if (paid) history.push({ at: pay.paidAt!, type: 'paid', by: 'system', note: `ชำระผ่าน Beam (${channel}) สำเร็จ · อ้างอิง ${pay.reference}` });
      } else {
        const collected = status === 'done';
        payment = { provider: 'cod', channel: 'cod', paymentId: null, status: collected ? 'succeeded' : status === 'cancelled' ? 'failed' : 'pending', amount: total, fee: 0, paidAt: null, refundedAmount: 0 };
        if (status !== 'pending') history.push({ at: later(2), type: 'paid', by: 'staff', note: 'ยืนยันรับออเดอร์ (เก็บเงินปลายทาง)' });
      }

      // การจัดส่ง
      let shipment: Order['shipment'] = null;
      if (['packing', 'shipped', 'done', 'returned'].includes(status)) history.push({ at: later(6), type: 'packing', by: 'staff', note: 'เริ่มแพ็คสินค้า' });
      if (['shipped', 'done', 'returned'].includes(status)) {
        const carrier = pick(CARRIERS.filter((c) => settings.shipping.carriers.includes(c.id)));
        const shippedAt = later(20);
        shipment = { carrier: carrier.id, trackingNo: carrier.sampleTracking(100000 + orders.length * 7), shippedAt, deliveredAt: null, returnedAt: null, returnReason: null, weightGrams: 300 + Math.floor(rand() * 1700), boxSize: pick(BOX_SIZES), note: '' };
        history.push({ at: shippedAt, type: 'shipped', by: 'staff', note: `ส่งกับ ${carrier.name} เลขพัสดุ ${shipment.trackingNo}` });
        if (status === 'done') {
          shipment.deliveredAt = later(20 + 30 + Math.floor(rand() * 30));
          history.push({ at: shipment.deliveredAt, type: 'done', by: 'system', note: 'ขนส่งยืนยันจัดส่งสำเร็จ' });
          if (payment.provider === 'cod') { payment.paidAt = shipment.deliveredAt; history.push({ at: shipment.deliveredAt, type: 'payment', by: 'system', note: 'เก็บเงินปลายทางแล้ว' }); }
        }
        if (status === 'returned') {
          shipment.returnedAt = later(20 + 60);
          shipment.returnReason = pick(RETURN_REASONS);
          history.push({ at: shipment.returnedAt, type: 'returned', by: 'staff', note: `พัสดุตีกลับ — ${shipment.returnReason}` });
        }
      }
      if (status === 'cancelled') history.push({ at: later(30), type: 'cancelled', by: 'admin', note: payment.provider === 'beam' && payment.status === 'refunded' ? 'ยกเลิกและคืนเงินผ่าน Beam แล้ว' : 'ลูกค้าขอยกเลิก' });

      orders.push({
        id,
        orderNo,
        status,
        guestIds: [],
        customer: { name, phone, email: '', address },
        lines,
        subtotal,
        discountTotal,
        shippingFee,
        total,
        couponCode,
        promotionUsages: usages,
        paymentMethod,
        payment,
        shipment,
        history,
        note: '',
        createdAt: iso(createdAt),
        updatedAt: history[history.length - 1]?.at ?? iso(createdAt),
      });
    }
  }
  return { orders, payments };
}

/* ---------- หน้าแรก: สไลด์ + ป๊อปอัป (รูปเป็น SVG placeholder แนวนอน) ---------- */
// withText = ฝังข้อความในรูป (ป๊อปอัป) · สไลด์ไม่ฝัง เพราะข้อความซ้อนบนรูปจากตั้งค่าอยู่แล้ว
function bannerSvg(title: string, sub: string, hue: number, emoji: string, withText = false, height = 800): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 ${height}" width="1600" height="${height}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 60% 88%)"/>
      <stop offset="1" stop-color="${hue === 150 ? '#85cfd1' : `hsl(${hue + 40} 55% 70%)`}"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="${height}" fill="url(#g)"/>
  <circle cx="1200" cy="${height / 2}" r="${Math.round(height * 0.36)}" fill="hsl(${hue} 60% 96% / .6)"/>
  <text x="1200" y="${height / 2 + 30}" font-size="${Math.round(height * 0.4)}" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  ${withText ? `<text x="120" y="${height / 2 - 10}" font-size="72" font-family="system-ui, sans-serif" font-weight="700" fill="hsl(${hue} 40% 20%)">${title}</text>
  <text x="120" y="${height / 2 + 60}" font-size="36" font-family="system-ui, sans-serif" fill="hsl(${hue} 30% 30%)">${sub}</text>` : ''}
</svg>
`;
}

// ภาพโฆษณาเป็น JPG สำเร็จรูปใน public/seed (commit · สร้างด้วย scripts/make-banners.mjs) — รูปสินค้า Giffarine จริงบนพื้นโทนน้ำทะเลของเว็บ
// ข้อความไทยอยู่ในภาพเลย หน้าเว็บไม่วาดทับ (พี่ต่อ 2026-12-11) · title ใช้เป็น alt ของรูปเท่านั้น · ไม่มีรางวัล/ไม่ชวนไปซื้อช่องทางอื่น
const bannerSeed: { id: string; image: string; title: string; href: string; slot: 'main' | 'side'; active?: boolean }[] = [
  // ลำดับสีจัดให้ 3 ช่องที่เห็นพร้อมกัน (สไลด์ + ภาพขวา 2 ช่อง) เป็นคนละโทนเสมอ (พี่ต่อ 2026-12-11) — สไลด์ 4 · ภาพขวา 4 ต้องเท่ากัน
  // สไลด์ลำดับ i ต้องเป็นโทนเดียวกับภาพขวาลำดับ i−1 (ภาพสุดท้ายสำหรับสไลด์แรก) · ภาพขวา 4 ภาพคนละโทน
  { id: 'slide-promo', image: 'hero-drinks-3.jpg', title: 'เครื่องดื่มสุขภาพ ลดทันที 20%', href: '/promotions', slot: 'main' }, // ฟ้า
  { id: 'slide-new', image: 'hero-new-3.jpg', title: 'ของใหม่ประจำสัปดาห์', href: '/products/new', slot: 'main' }, // ม่วง
  { id: 'slide-skin', image: 'hero-skin-3.jpg', title: 'ดูแลผิวหน้า ผิวชุ่มชื้นสดใสทั้งวัน', href: '/products', slot: 'main' }, // ชมพู
  { id: 'slide-snacks', image: 'hero-snacks-3.jpg', title: 'ขนมสุขภาพ ซื้อ 2 แถม 1', href: '/promotions', slot: 'main' }, // พีช
  // สำรอง — โทนฟ้าซ้ำกับเครื่องดื่ม เปิดแล้วสีจะชนกัน
  { id: 'slide-wellness', image: 'hero-wellness-3.jpg', title: 'อาหารเสริม ดูแลสุขภาพได้ทุกวัน', href: '/products', slot: 'main', active: false },
  // ภาพขวา 4 ภาพ — เกิน 2 จึงเลื่อนขึ้นวนบนหน้าแรก
  { id: 'side-cod', image: 'side-cod-3.jpg', title: 'เก็บเงินปลายทาง', href: '/products', slot: 'side' }, // ม่วง
  { id: 'side-coupon', image: 'side-coupon-3.jpg', title: 'ลูกค้าใหม่ลด 100 บาท โค้ด SAVE100', href: '/promotions', slot: 'side' }, // ชมพู
  { id: 'side-best', image: 'side-best-3.jpg', title: 'สินค้าขายดี', href: '/products/bestsellers', slot: 'side' }, // พีช
  { id: 'side-freeship', image: 'side-freeship-3.jpg', title: 'ส่งฟรีเมื่อครบ 1,000 บาท', href: '/products', slot: 'side' }, // ฟ้า
];

const homepage: Homepage = {
  slides: bannerSeed.map((b, i) => ({ id: b.id, image: `/seed/${b.image}`, title: b.title, href: b.href, active: b.active ?? true, sortOrder: (i + 1) * 10, slot: b.slot })),
  // ภาพค่าตั้งต้น (ลำดับ 0) — แสดงเต็มแถวเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ (พี่ต่อ 2026-12-11)
  fallback: { image: '/seed/hero-default-1.jpg', href: '/products' },
  autoplaySeconds: 5,
  // ป๊อปอัปเปิดเฉพาะ seed สาธิต — e2e (seed:clean) ปิดไว้ ไม่งั้นบังปุ่มที่เทสต์กด
  popup: {
    enabled: WITH_HISTORY,
    image: '/seed/popup-hello-3.jpg',
    // ข้อความอยู่ในรูป — title/body ว่าง (หลังบ้านไม่มีช่องแล้ว)
    title: '',
    body: '',
    href: '/promotions',
    width: 480,
    frequency: 'daily',
    version: iso(now),
  },
};

/* ---------- settings ---------- */
const settings: Settings = {
  storeName: 'LOGO',
  tagline: 'อาหารเพื่อสุขภาพ ส่งตรงถึงหน้าบ้านคุณ',
  shippingFee: 5000,
  freeShippingMin: 100000,
  lowStockThreshold: 5,
  contact: { phone: '02-000-0000', email: 'hello@logo.example', line: '@logo' },
  dashboard: { topPromotions: 5, topCategories: 5, topProducts: 5 },
  payments: {
    beam: {
      enabled: true,
      mode: 'sandbox',
      merchantId: 'mch_logo_demo',
      publicKey: 'pk_test_logo_1a2b3c4d5e6f',
      secretKeyLast4: '9f3e',
      channels: { promptpay: true, card: true, mobile_banking: true, truemoney: true, shopeepay: true, linepay: true, alipay: false, wechatpay: false, installment: true, bnpl: false },
      expiryMinutes: 15,
    },
    cod: { enabled: true, fee: 0 },
  },
  shipping: {
    senderName: 'LOGO',
    senderPhone: '02-000-0000',
    senderAddress: '99/9 อาคารกรีนลี่ ชั้น 2 ถ.พระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
    carriers: ['kerry', 'flash', 'jt', 'thaipost', 'spx'],
    defaultCarrier: 'kerry',
  },
};

/* ---------- บทความ ---------- */
// day = จำนวนวันจากวันนี้ (ลบ = เผยแพร่แล้ว, บวก = ตั้งเวลารอขึ้นหน้าร้าน) · published false = ฉบับร่าง
const articleSeed: { id: string; title: string; excerpt: string; body: string; day: number; hue: number; emoji: string; published?: boolean }[] = [
  {
    id: 'a-granola',
    title: '5 ข้อดูก่อนซื้อกราโนล่า ให้ได้ของดีจริง',
    excerpt: 'กราโนล่าหน้าตาคล้ายกันแต่คุณค่าต่างกันมาก ลองพลิกดูฉลากตาม 5 ข้อนี้ก่อนหยิบลงตะกร้า',
    day: -3,
    hue: 30,
    emoji: '🥣',
    body: `กราโนล่าเป็นอาหารเช้าที่สะดวกที่สุดอย่างหนึ่ง แต่บางยี่ห้อใส่น้ำตาลมากจนแทบเทียบเท่าขนมหวาน การอ่านฉลากเพียงไม่กี่บรรทัดช่วยให้เลือกได้ดีขึ้นทันที

## ดูน้ำตาลต่อหนึ่งหน่วยบริโภค
ตัวเลขที่ควรมองคือน้ำตาลต่อ 100 กรัม ไม่ใช่ต่อถ้วย เพราะขนาดถ้วยของแต่ละยี่ห้อไม่เท่ากัน ถ้าน้ำตาลเกิน 20 กรัมต่อ 100 กรัม ถือว่าหวานพอควร

## ไล่ดูลำดับส่วนผสม
ส่วนผสมเรียงจากมากไปน้อยเสมอ ถ้าน้ำตาลหรือน้ำเชื่อมอยู่ 3 อันดับแรก แปลว่าสัดส่วนความหวานสูงกว่าที่คิด

## มองหาธัญพืชเต็มเมล็ด
- ข้าวโอ๊ตโรลด์หรือโอ๊ตเต็มเมล็ดให้ใยอาหารมากกว่าแป้งขัดขาว
- ถั่วและเมล็ดพืชช่วยเพิ่มโปรตีนและไขมันดี ทำให้อิ่มนานขึ้น
- ผลไม้อบแห้งให้รสหวานตามธรรมชาติ แต่ควรอยู่ในปริมาณพอดี

## เช็กไขมันที่ใช้อบ
น้ำมันมะพร้าวหรือน้ำมันมะกอกให้กลิ่นดีและไขมันคุณภาพกว่าไขมันทรานส์ ซึ่งมักซ่อนอยู่ในชื่อ "เนยขาว" หรือ "ไขมันพืชผสม"

## ลองชิมแบบไม่ใส่นมก่อน
ถ้ากินเปล่าแล้วหวานจนแสบคอ เวลาราดนมหรือโยเกิร์ตจะยิ่งหวานขึ้น เลือกสูตรที่หวานน้อยแล้วเติมผลไม้สดเองจะคุมปริมาณน้ำตาลได้ดีกว่า`,
  },
  {
    id: 'a-matcha',
    title: 'ชงมัทฉะให้อร่อยแบบคาเฟ่ ที่บ้านก็ทำได้',
    excerpt: 'อุณหภูมิน้ำ อัตราส่วน และวิธีตี 3 อย่างนี้เปลี่ยนรสมัทฉะได้ทั้งถ้วย',
    day: -8,
    hue: 140,
    emoji: '🍵',
    body: `มัทฉะขมหรือเฝื่อนส่วนใหญ่ไม่ได้มาจากผงชาไม่ดี แต่มาจากวิธีชง ปรับ 3 จุดนี้แล้วรสจะนุ่มขึ้นชัดเจน

## น้ำต้องไม่เดือด
ใช้น้ำอุณหภูมิประมาณ 70–80 องศา ถ้าไม่มีเทอร์โมมิเตอร์ ให้ต้มน้ำเดือดแล้วพักไว้ราว 2 นาที น้ำที่ร้อนเกินไปจะดึงความขมออกมามากเกิน

## ร่อนผงก่อนชงเสมอ
ผงมัทฉะจับตัวเป็นก้อนเล็ก ๆ ได้ง่าย การร่อนผ่านกระชอนตาถี่ช่วยให้ตีแล้วเนียน ไม่เป็นเม็ด

## อัตราส่วนที่ใช้ได้จริง
- อุสุฉะ (ชาบาง): ผง 2 กรัม ต่อน้ำ 60–70 มล.
- มัทฉะลาเต้: ผง 3 กรัม ต่อน้ำ 40 มล. แล้วเติมนม 150 มล.
- ตีเป็นรูปตัว W เร็ว ๆ ประมาณ 20 วินาที จนขึ้นฟองละเอียด

เก็บผงที่เหลือในภาชนะทึบแสงปิดสนิทในตู้เย็น แล้วใช้ให้หมดภายใน 1–2 เดือน กลิ่นและสีเขียวสดจะอยู่ครบที่สุด`,
  },
  {
    id: 'a-probiotics',
    title: 'กินโพรไบโอติกส์ตอนไหนดีที่สุด',
    excerpt: 'ก่อนอาหาร หลังอาหาร หรือก่อนนอน — สรุปให้เข้าใจง่ายพร้อมข้อควรระวัง',
    day: -14,
    hue: 200,
    emoji: '💊',
    body: `โพรไบโอติกส์คือจุลินทรีย์ที่ดีต่อระบบย่อยอาหาร แต่จะได้ผลต่อเมื่อเดินทางถึงลำไส้ได้จริง ช่วงเวลาที่กินจึงมีผลพอสมควร

## กินพร้อมหรือหลังอาหารทันที
อาหารช่วยลดความเป็นกรดในกระเพาะ จุลินทรีย์จึงรอดไปถึงลำไส้ได้มากกว่าการกินตอนท้องว่าง มื้อที่มีไขมันเล็กน้อยยิ่งช่วยได้ดี

## เลี่ยงกินพร้อมของร้อนจัด
เครื่องดื่มร้อนหรือซุปเดือด ๆ ทำให้จุลินทรีย์ตายก่อนถึงลำไส้ รอให้อุ่นลงก่อนแล้วค่อยกิน

## ถ้ากินยาปฏิชีวนะอยู่
- เว้นระยะห่างจากยาอย่างน้อย 2 ชั่วโมง
- กินต่อเนื่องอีก 1–2 สัปดาห์หลังหยุดยา เพื่อให้จุลินทรีย์ดีกลับมาตั้งหลักได้
- ปรึกษาเภสัชกรหรือแพทย์ถ้ามีโรคประจำตัวหรือภูมิคุ้มกันต่ำ

## ความสม่ำเสมอสำคัญกว่าปริมาณ
กินวันละครั้งเป็นเวลาเดิมทุกวันได้ผลกว่ากินครั้งละมาก ๆ แบบนาน ๆ ที และควรกินอาหารที่มีใยอาหารควบคู่ เพราะเป็นอาหารของจุลินทรีย์เหล่านี้`,
  },
  {
    id: 'a-fridge',
    title: 'จัดตู้เย็นให้ผักผลไม้สดนานขึ้นเท่าตัว',
    excerpt: 'วางผิดชั้นก็เหี่ยวไว — จัดใหม่ตามหลักอุณหภูมิและความชื้น ของสดอยู่ได้นานขึ้นจริง',
    day: -21,
    hue: 100,
    emoji: '🥬',
    body: `ตู้เย็นไม่ได้เย็นเท่ากันทุกชั้น การรู้ว่าจุดไหนเย็นกว่าช่วยยืดอายุของสดได้โดยไม่ต้องซื้ออุปกรณ์เพิ่ม

## ชั้นบน: ของพร้อมกิน
อุณหภูมิค่อนข้างคงที่ เหมาะกับอาหารปรุงสุก โยเกิร์ต และเครื่องดื่ม ไม่ควรวางเนื้อดิบเพราะน้ำอาจหยดลงชั้นล่าง

## ชั้นล่างสุด: ของดิบ
เป็นจุดที่เย็นที่สุด เหมาะกับเนื้อสัตว์และอาหารทะเลที่รอปรุง ใส่ภาชนะมีฝาปิดเสมอเพื่อกันกลิ่นและน้ำ

## ลิ้นชักผัก: คุมความชื้น
- ผักใบเก็บในถุงเจาะรูหรือห่อกระดาษ ช่วยดูดความชื้นส่วนเกิน
- แยกผลไม้ที่ปล่อยแก๊สเอทิลีน เช่น กล้วย แอปเปิล ออกจากผักใบ ไม่งั้นผักจะเหลืองเร็ว
- ล้างผักก่อนกินเท่านั้น ล้างทิ้งไว้ทั้งสัปดาห์จะเน่าไวกว่าเดิม

## ประตูตู้เย็น: อุ่นที่สุด
เหมาะกับเครื่องปรุงและซอสที่ทนอุณหภูมิแกว่ง ไม่เหมาะกับนมหรือไข่อย่างที่หลายคนเข้าใจ`,
  },
  {
    id: 'a-protein',
    title: 'โปรตีนพืชกับโปรตีนสัตว์ เลือกอย่างไรให้เหมาะกับตัวเอง',
    excerpt: 'เทียบกรดอะมิโน การดูดซึม และวิธีกินให้ครบ โดยไม่ต้องเลิกอะไรทั้งนั้น',
    day: 3,
    hue: 260,
    emoji: '🌱',
    body: `คำถามที่เจอบ่อยคือโปรตีนพืชดีพอไหม คำตอบสั้น ๆ คือดีพอ ถ้ากินให้หลากหลายและได้ปริมาณเพียงพอ

## ความต่างที่แท้จริง
โปรตีนสัตว์มีกรดอะมิโนจำเป็นครบในแหล่งเดียว ส่วนโปรตีนพืชส่วนใหญ่ขาดบางตัว แต่การกินธัญพืชคู่กับถั่วในวันเดียวกันก็เติมเต็มกันได้

## ปริมาณที่ควรได้ต่อวัน
- คนทั่วไป ประมาณ 1 กรัมต่อน้ำหนักตัว 1 กิโลกรัม
- คนออกกำลังกายสม่ำเสมอ 1.2–1.6 กรัมต่อกิโลกรัม
- แบ่งกินให้กระจายทุกมื้อ ร่างกายใช้ได้ดีกว่ากินรวดเดียวมื้อเดียว

## จับคู่ให้ครบง่าย ๆ
ข้าวกับถั่ว ขนมปังโฮลวีตกับเนยถั่ว หรือควินัวกับผักใบเขียว เป็นคู่ที่ให้กรดอะมิโนเสริมกันได้ดีโดยไม่ต้องคำนวณอะไรซับซ้อน`,
  },
  {
    id: 'a-draft-oat',
    title: 'โอ๊ตแช่ค้างคืน 7 สูตร กินได้ทั้งสัปดาห์',
    excerpt: 'เตรียมคืนเดียวได้อาหารเช้าทั้งสัปดาห์ พร้อมสูตรที่หมุนเวียนไม่ให้เบื่อ',
    day: 1,
    hue: 40,
    emoji: '🥛',
    published: false,
    body: `โอ๊ตแช่ค้างคืนคืออาหารเช้าที่ใช้เวลาเตรียมไม่ถึง 5 นาที เหมาะกับเช้าที่เร่งรีบที่สุด

## สูตรพื้นฐาน
ข้าวโอ๊ตโรลด์ 50 กรัม ต่อของเหลว 120 มล. แช่ในตู้เย็นอย่างน้อย 6 ชั่วโมง เติมเมล็ดเจีย 1 ช้อนชาเพื่อให้เนื้อข้นขึ้น

## หมุนเวียน 7 แบบ
- กล้วยหอม + เนยถั่ว
- โกโก้ + กล้วย
- มัทฉะ + นมอัลมอนด์
- บลูเบอร์รี + โยเกิร์ต
- แอปเปิล + อบเชย
- มะม่วง + กะทิ
- กาแฟ + ผงโปรตีน

เตรียมใส่ขวดแก้วครั้งละ 3–4 ขวด เก็บได้ราว 3 วันในตู้เย็น`,
  },
];

const articles: Article[] = articleSeed.map((a) => ({
  id: a.id,
  slug: slugify(a.title),
  title: a.title,
  excerpt: a.excerpt,
  body: a.body,
  cover: `/seed/${a.id}.svg`,
  author: 'ทีมบรรณาธิการ LOGO',
  published: a.published ?? true,
  publishedAt: iso(daysFromNow(a.day)),
  createdAt: iso(daysFromNow(a.day - 2)),
  updatedAt: iso(daysFromNow(a.day)),
}));

/** กันพลาดล้าง DB จริง: host ที่ไม่ใช่เครื่องตัวเองต้องยืนยันด้วย flag */
function assertSafeTarget() {
  const host = new URL(env().DATABASE_URL).hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === 'db';
  if (!local && !process.argv.includes('--yes-wipe-remote')) {
    console.error(`ไม่ seed: DATABASE_URL ชี้ไปที่ ${host} (ไม่ใช่เครื่องนี้) — seed จะลบข้อมูลทุกตาราง\nถ้าตั้งใจ reset เว็บสาธิตจริง ๆ ให้รันใหม่พร้อม --yes-wipe-remote`);
    process.exit(1);
  }
}

async function main() {
  assertSafeTarget();
  const users: User[] = [
    {
      id: 'u-admin',
      username: 'admin',
      passwordHash: await hashPassword('admin1234'),
      name: 'ผู้ดูแลระบบ',
      role: 'admin',
      active: true,
      createdAt: iso(daysFromNow(-60)),
    },
    {
      id: 'u-staff',
      username: 'staff',
      passwordHash: await hashPassword('staff1234'),
      name: 'พนักงานร้าน',
      role: 'staff',
      active: true,
      createdAt: iso(daysFromNow(-59)),
    },
    // ลูกค้าสาธิต — login จากหน้าโปรไฟล์ (ไม่มีสิทธิ์หลังบ้าน)
    {
      id: 'u-customer',
      username: 'customer',
      passwordHash: await hashPassword('customer1234'),
      name: 'สมชาย ใจดี',
      role: 'customer',
      active: true,
      createdAt: iso(daysFromNow(-30)),
    },
  ];
  const { orders, payments } = WITH_HISTORY ? demoOrders() : { orders: [] as Order[], payments: [] as Payment[] };

  // ห้ามลบทั้งโฟลเดอร์ — public/seed มีไฟล์ที่ commit ไว้ (ภาพโฆษณา JPG · สติกเกอร์ PNG) ที่สคริปต์นี้ไม่ได้สร้าง
  // เดิม rm ทั้งโฟลเดอร์ → seed ครั้งเดียวไฟล์พวกนั้นหาย (เจอตอนรัน e2e 2026-12-13) · SVG ที่สร้างเขียนทับชื่อเดิมได้เลย
  await mkdir(SEED_IMG, { recursive: true });

  // ทีละตาราง (แต่ละตัวเป็น transaction ของตัวเอง) — pool เล็ก ยิงพร้อมกันไม่ได้เร็วขึ้น
  await replaceCollection('categories', categories);
  await replaceCollection('products', products);
  await replaceCollection('stamps', stamps);
  await replaceCollection('promotions', promotions);
  await replaceCollection('articles', articles);
  await replaceCollection('orders', orders);
  await replaceCollection('payments', payments);
  await replaceCollection('homepage', homepage);
  await replaceCollection('carts', {});
  await replaceCollection('wishlists', {});
  await replaceCollection('users', users);
  await replaceCollection('settings', settings);

  await Promise.all([
    ...products.flatMap((p) => {
      const cat = categorySeed.find((c) => c.id === p.categoryId)!;
      // รูปที่ 2/3 = เฉดสีเลื่อนไป 30°/60° ให้เห็นว่าเป็นคนละรูปตอนปัด
      return p.images.map((img, i) => writeFile(path.join(SEED_IMG, path.basename(img)), placeholderSvg(p.name, cat.emoji, (cat.hue + i * 30) % 360)));
    }),
    ...categorySeed.filter((c) => c.withImage).map((c) => writeFile(path.join(SEED_IMG, `${c.id}.svg`), placeholderSvg(c.name, c.emoji, c.hue))),
    // ปกบทความ 16:9
    ...articleSeed.map((a) => writeFile(path.join(SEED_IMG, `${a.id}.svg`), bannerSvg(a.title, '', a.hue, a.emoji, false, 900))),
  ]);

  console.log(
    `seeded: ${categories.length} categories · ${products.length} products · ${promotions.length} promotions · ${articles.length} articles · ${orders.length} orders · ${payments.length} payments · ${users.length} users (admin/admin1234, staff/staff1234, customer/customer1234)`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
