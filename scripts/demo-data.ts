/**
 * ข้อมูลสาธิตที่สร้างบนสินค้าจริงในร้าน (สินค้า Giffarine จาก npm run giffarine:import) — ใช้ร่วมกันระหว่าง scripts/seed.ts กับ e2e (scripts/e2e-fixture.ts)
 * ไม่มีหมวด/สินค้า/รูป mockup แล้ว (พี่ต่อ 2026-12-13: ตกใจรูปสินค้า Giffarine หายตอนรัน e2e) — ที่นี่ไม่สร้างหรือลบสินค้า
 * โปรอ้างหมวดด้วย slug ของหมวด Giffarine (lib/giffarine/categories.ts) · ไม่มีหมวดนั้นในร้าน = ไม่สร้างโปรตัวนั้น
 */
import { hashPassword } from '../src/lib/auth/password';
import type { Article, Category, Homepage, Order, Payment, Product, Promotion, Settings, Stamp, User } from '../src/lib/types';
import { CARRIERS } from '../src/lib/shipping/carriers';
import { beamFee, mockReference, type BeamChannelId } from '../src/lib/payments/beam';
import { articleBodyHtml } from '../src/lib/article-body';
import { DEFAULT_BRANDING } from '../src/lib/branding';
import { articleCoverFile, articleSeed } from './demo-articles';

export type Catalog = { categories: Category[]; products: Product[] };

const clock = (now: Date) => ({
  iso: (d: Date) => d.toISOString(),
  daysFromNow: (n: number) => new Date(now.getTime() + n * 86_400_000),
});
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '-').replace(/^-|-$/g, '');

/** หมวด/สินค้าที่โปรสาธิตอ้างถึง — หาจากชื่อหมวด Giffarine และชื่อสินค้า (ไม่ผูก id ที่เปลี่ยนได้ทุกครั้งที่นำเข้า) */
export type DemoRefs = { drinks: Category | null; snacks: Category | null; supplement: Category | null; herbs: Category | null; matcha: Product | null };

export function demoRefs({ categories, products }: Catalog): DemoRefs {
  const cat = (name: string) => categories.find((c) => c.slug === slugify(name) || c.name === name) ?? null;
  const drinks = cat('เครื่องดื่ม');
  const inDrinks = products.filter((p) => p.active && p.categoryId === drinks?.id).sort((a, b) => a.sku.localeCompare(b.sku));
  return {
    drinks,
    snacks: cat('อาหารและขนม'),
    supplement: cat('อาหารเสริม'),
    herbs: cat('สมุนไพร'),
    matcha: inDrinks.find((p) => p.name.includes('มัทฉะ')) ?? inDrinks[0] ?? null,
  };
}

const ids = (x: { id: string } | null) => (x ? [x.id] : []);

/* ---------- ตราบนรูป ----------
 * โลโก้ Giffarine ตามที่ลูกค้าบรีฟ (ค่าเริ่มต้น ใช้กับทุกสินค้า) — ไฟล์ต้นฉบับจากเว็บทางการ giffarine.com (โลโก้ขาวพื้นโปร่ง สำหรับ header สี)
 * เก็บคู่กันที่ public/seed/giffarine-logo-white.png · ไฟล์ที่ใช้จริง (stamp-giffarine-blue.png) = โลโก้เดิมเปลี่ยนเป็นสี #5C88DA ไม่มีพื้นหลัง (พี่ต่อสั่ง 2026-12-09)
 * `-2.png` = เว้นขอบโปร่งใส 1/8 ของภาพในตัว (2026-12-14 สติกเกอร์วางชิดขอบรูป ระยะห่างมาจากภาพ) — ขนาด 30 = โลโก้ 22.5% ห่างขอบ 3.75%
 * เครื่องหมายการค้าเป็นของ Giffarine · ลูกค้าส่งไฟล์ของจริงมาแล้ว เปลี่ยนรูปที่หน้า /admin/stamps */
// ตัวเลือกเพิ่ม 3 แบบ (ไม่ใช้กับทุกสินค้า — เลือกรายสินค้า): ขาวล้วน · พื้นน้ำเงิน Giffarine ตัวหนังสือขาว · พื้นขาวตัวหนังสือน้ำเงิน
const plainStamp = { design: null, groups: { categoryIds: [], collections: [] } } satisfies Pick<Stamp, 'design' | 'groups'>;
export const stamps: Stamp[] = [
  { id: 's-giffarine', name: 'โลโก้ Giffarine', image: '/seed/stamp-giffarine-blue-2.png', corner: 'bottom-right', size: 30, applyAll: true, active: true, sortOrder: 10, ...plainStamp },
  { id: 's-giffarine-white', name: 'โลโก้ Giffarine (สีขาว)', image: '/seed/stamp-giffarine-white-2.png', corner: 'bottom-right', size: 30, applyAll: false, active: true, sortOrder: 11, ...plainStamp },
  { id: 's-giffarine-on-blue', name: 'โลโก้ Giffarine (พื้นน้ำเงิน ตัวหนังสือขาว)', image: '/seed/stamp-giffarine-on-blue-2.png', corner: 'bottom-right', size: 30, applyAll: false, active: true, sortOrder: 12, ...plainStamp },
  { id: 's-giffarine-on-white', name: 'โลโก้ Giffarine (พื้นขาว ตัวหนังสือน้ำเงิน)', image: '/seed/stamp-giffarine-on-white-2.png', corner: 'bottom-right', size: 30, applyAll: false, active: true, sortOrder: 13, ...plainStamp },
  // ตัวอย่างแถบโปรแบบ Shopee (12.12 · ส่งฟรี · ส่วนลด) เต็มแถวล่างของรูป — ให้ลูกค้าเห็นว่าใช้ทำแถบแคมเปญได้ (พี่ต่อ 2026-12-11)
  { id: 's-promo-1212', name: 'แถบโปร 12.12 ส่งฟรี ส่วนลด (ตัวอย่าง)', image: '/seed/stamp-promo-1212.png', corner: 'bottom-full', size: 24, applyAll: false, active: true, sortOrder: 50, ...plainStamp },
  // ป้ายขายดี/สินค้าใหม่บนการ์ด = สติกเกอร์ออกแบบในระบบ ผูกทั้งกลุ่ม (ตรงกับ migration 0006/0007 ที่ใส่ให้ DB ที่ deploy แล้ว)
  { id: 's-bestseller', name: 'สินค้าขายดี', image: '', corner: 'top-right', size: 18, applyAll: false, active: true, sortOrder: 60, design: { style: 'hang-ribbon', text: '{อันดับ}', tone: 'media-sakura' }, groups: { categoryIds: [], collections: ['bestsellers'] } },
  // สินค้าแนะนำ = ตรามือยกนิ้วโป้ง มุมซ้ายล่าง (ตรงกับ migration 0007)
  { id: 's-featured', name: 'สินค้าแนะนำ', image: '', corner: 'bottom-left', size: 24, applyAll: false, active: true, sortOrder: 80, design: { style: 'thumb', text: 'แนะนำ', tone: 'media-aqua' }, groups: { categoryIds: [], collections: ['featured'] } },
  { id: 's-new', name: 'สินค้าใหม่', image: '', corner: 'top-right', size: 30, applyAll: false, active: true, sortOrder: 70, design: { style: 'corner-ribbon', text: 'ใหม่', tone: 'media-lavender' }, groups: { categoryIds: [], collections: ['new'] } },
];


/* ---------- promotions (สัมพันธ์กับวันที่รัน) ---------- */
export function demoPromotions(now: Date, refs: DemoRefs): Promotion[] {
  const { iso, daysFromNow } = clock(now);
  const basePromo = { createdAt: iso(now), updatedAt: iso(now) };
  const list: Promotion[] = [
    {
      id: 'promo-drinks20',
      name: 'ลด 20% เครื่องดื่ม',
      type: 'discount',
      active: true,
      startsAt: iso(daysFromNow(-1)),
      endsAt: iso(daysFromNow(14)),
      scope: { kind: 'categories', ids: ids(refs.drinks) },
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
      name: 'อาหารและขนม ซื้อ 2 แถม 1',
      type: 'bogo',
      active: true,
      startsAt: iso(daysFromNow(-1)),
      endsAt: iso(daysFromNow(7)),
      scope: { kind: 'categories', ids: ids(refs.snacks) },
      discount: null,
      coupon: null,
      bogo: { buyQty: 2, getQty: 1 },
      limits: { totalUses: null, perProductQty: null, perCustomer: 1 },
      ...basePromo,
    },
    {
      // คูปองลดเป็นบาท เฉพาะสินค้าที่ระบุ (พี่ต่อขอเพิ่ม) — สินค้ามัทฉะในหมวดเครื่องดื่ม
      id: 'promo-matcha50',
      name: 'คูปอง MATCHA50 ลด 50 บาท มัทฉะ',
      type: 'coupon',
      active: true,
      startsAt: iso(daysFromNow(-1)),
      endsAt: iso(daysFromNow(21)),
      scope: { kind: 'products', ids: ids(refs.matcha) },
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
      scope: { kind: 'categories', ids: ids(refs.supplement) },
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
      name: 'ครบรอบร้าน ลด 15% อาหารและสมุนไพร',
      type: 'discount',
      active: true,
      startsAt: iso(daysFromNow(-275)),
      endsAt: iso(daysFromNow(-255)),
      scope: { kind: 'categories', ids: [...ids(refs.snacks), ...ids(refs.herbs)] },
      discount: { mode: 'percent', value: 15 },
      coupon: null,
      bogo: null,
      limits: { totalUses: null, perProductQty: null, perCustomer: null },
      ...basePromo,
    },
  ];
    // หมวด/สินค้าที่อ้างถึงไม่มีในร้าน (ยังไม่ได้นำเข้าสินค้า) = ไม่สร้างโปรนั้น แทนการสร้างโปรที่ใช้กับอะไรไม่ได้
    return list.filter((p) => p.scope.kind === 'all' || p.scope.ids.length > 0);
}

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

/** น้ำหนักต่อหมวด (ตาม slug หมวด Giffarine) — ให้บางหมวดขายดีกว่า แดชบอร์ดจะได้เห็นความต่าง · ส่วนที่เหลือสุ่มจากทุกสินค้า */
const categoryWeight: Record<string, number> = { 'อาหารเสริม': 0.24, 'เครื่องดื่ม': 0.16, 'ดูแลผิวหน้า': 0.12, 'กาแฟ': 0.08, 'อาหารและขนม': 0.08, 'ดูแลเส้นผม': 0.06, 'ดูแลช่องปาก': 0.06 };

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

/** ลำดับ [orders, payments] — payments เป็น ledger ฝั่ง Beam (mock) ที่อ้างถึงออเดอร์ · deterministic (RNG seed คงที่) */
export function demoOrders(now: Date, catalog: Catalog, promotions: Promotion[]): { orders: Order[]; payments: Payment[] } {
  const { iso, daysFromNow } = clock(now);
  const products = catalog.products.filter((p) => p.active);
  if (!products.length) return { orders: [], payments: [] };
  const slugOf = new Map(catalog.categories.map((c) => [c.id, c.slug]));
  const payments: Payment[] = [];
  const rand = mulberry32(20260914);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const weightedProduct = () => {
    let r = rand();
    for (const [slug, w] of Object.entries(categoryWeight)) {
      const inCat = products.filter((p) => slugOf.get(p.categoryId) === slug);
      if (r < w && inCat.length) return pick(inCat);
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

export function demoHomepage(now: Date, popup: boolean): Homepage {
  return {
  slides: bannerSeed.map((b, i) => ({ id: b.id, image: `/seed/${b.image}`, title: b.title, href: b.href, active: b.active ?? true, sortOrder: (i + 1) * 10, slot: b.slot })),
  // ภาพค่าตั้งต้น (ลำดับ 0) — แสดงเต็มแถวเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ (พี่ต่อ 2026-12-11)
  fallback: { image: '/seed/hero-default-1.jpg', href: '/products' },
  autoplaySeconds: 5,
  // ป๊อปอัปเปิดเฉพาะข้อมูลสาธิต — e2e ปิดไว้ ไม่งั้นบังปุ่มที่เทสต์กด
  popup: {
    enabled: popup,
    image: '/seed/popup-hello-3.jpg',
    // ข้อความอยู่ในรูป — title/body ว่าง (หลังบ้านไม่มีช่องแล้ว)
    title: '',
    body: '',
    href: '/promotions',
    width: 480,
    frequency: 'daily',
    version: now.toISOString(),
  },
};
}

/* ---------- settings ---------- */
export const settings: Settings = {
  storeName: 'thekritcare',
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
    senderName: 'thekritcare',
    senderPhone: '02-000-0000',
    senderAddress: '99/9 อาคารกรีนลี่ ชั้น 2 ถ.พระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
    carriers: ['kerry', 'flash', 'jt', 'thaipost', 'spx'],
    defaultCarrier: 'kerry',
  },
  credit: { articleRate: 5 },
  branding: DEFAULT_BRANDING,
};

/* ---------- บทความ ---------- */
// เนื้อหา/ปกอยู่ scripts/demo-articles.ts · ปก = public/seed/art-<id>.webp (scripts/make-article-covers.ts วาดจาก coverDesign เดียวกัน)

const bySku = (products: Product[], sku: string) => products.find((x) => x.sku === sku.toLowerCase() || x.sku === sku);

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** ข้อความล้วน → HTML แบบที่ตัวแก้ไขเก็บ · บรรทัด [[p:รหัส]] = การ์ดสินค้าอ้างอิง (ไม่พบสินค้า = ตัดทิ้ง) */
function articleHtml(body: string, products: Product[]): string {
  // เว้นบรรทัดรอบตัวอ้างอิง ไม่งั้นตัวแปลงรวมเข้าย่อหน้าติดกัน
  const spaced = body.replace(/^(\[\[p:[\w-]+\]\])$/gm, '\n$1\n');
  return articleBodyHtml(spaced).replace(/<p>\[\[p:([\w-]+)\]\]<\/p>/g, (_, sku: string) => {
    const p = bySku(products, sku);
    return p ? `<div data-product="${escapeAttr(p.id)}" data-name="${escapeAttr(p.name)}"></div>` : '';
  });
}

export function demoArticles(now: Date, categories: Category[] = [], products: Product[] = []): Article[] {
  const { iso, daysFromNow } = clock(now);
  const categoryId = (name: string) => categories.find((c) => c.slug === slugify(name) || c.name === name)?.id ?? null;
  return articleSeed.map((a) => ({
    id: a.id,
    slug: slugify(a.title),
    title: a.title,
    excerpt: a.excerpt,
    body: articleHtml(a.body, products),
    cover: `/seed/${articleCoverFile(a.id)}`,
    coverDesign: { background: a.cover.background, headline: a.cover.headline, sub: a.cover.sub, products: a.cover.skus.flatMap((s) => bySku(products, s)?.id ?? []) },
    author: 'ทีมบรรณาธิการ thekritcare',
    categoryId: categoryId(a.category),
    featured: a.featured ?? false,
    views: a.views ?? 0,
    published: a.published ?? true,
    publishedAt: iso(daysFromNow(a.day)),
    createdAt: iso(daysFromNow(a.day - 2)),
    updatedAt: iso(daysFromNow(a.day)),
  }));
}

/** บัญชีสาธิต 3 role (รหัสอยู่ใน CLAUDE.md) */
export async function demoUsers(now: Date): Promise<User[]> {
  const { iso, daysFromNow } = clock(now);
  return [
    { id: 'u-admin', username: 'admin', passwordHash: await hashPassword('admin1234'), name: 'ผู้ดูแลระบบ', role: 'admin', active: true, createdAt: iso(daysFromNow(-60)) },
    { id: 'u-staff', username: 'staff', passwordHash: await hashPassword('staff1234'), name: 'พนักงานร้าน', role: 'staff', active: true, createdAt: iso(daysFromNow(-59)) },
    // ลูกค้าสาธิต — login จากหน้าโปรไฟล์ (ไม่มีสิทธิ์หลังบ้าน)
    { id: 'u-customer', username: 'customer', passwordHash: await hashPassword('customer1234'), name: 'สมชาย ใจดี', role: 'customer', active: true, createdAt: iso(daysFromNow(-30)) },
  ];
}
