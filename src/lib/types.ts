/**
 * Domain types ทั้งระบบ — pure module ไม่ import อะไรเลย
 * ทั้ง server (db/actions), client component และ pricing engine ใช้ไฟล์นี้ร่วมกัน
 *
 * เงินทุกค่าเป็น "สตางค์" (integer) — แปลงเป็นบาทที่จุดแสดงผลเท่านั้น (ดู lib/money.ts)
 * เวลาเป็น ISO string เสมอ
 */

/** customer = ลูกค้าที่ login จากหน้าโปรไฟล์ — ไม่มีสิทธิ์หลังบ้านเลย (พี่ต่อสั่ง 2026-09-15) */
export type Role = 'admin' | 'staff' | 'customer';

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

/** ชื่อไอคอนหมวดหมู่ (lucide) — รายการที่เลือกได้อยู่ที่ lib/catalog/category-icons.ts, component map ที่ components/category-icon.tsx */
export type CategoryIconName =
  | 'cup-soda'
  | 'coffee'
  | 'wheat'
  | 'cookie'
  | 'apple'
  | 'cherry'
  | 'carrot'
  | 'pill'
  | 'cooking-pot'
  | 'utensils'
  | 'leaf'
  | 'sparkles'
  | 'heart'
  | 'gift'
  | 'shopping-bag'
  | 'package'
  | 'shirt'
  | 'baby'
  | 'dumbbell'
  | 'home'
  | 'droplets'
  | 'spray-can'
  | 'scissors'
  | 'smile'
  | 'milk'
  | 'wine'
  | 'glass-water'
  | 'citrus'
  | 'grape'
  | 'banana'
  | 'salad'
  | 'soup'
  | 'sandwich'
  | 'pizza'
  | 'croissant'
  | 'cake-slice'
  | 'ice-cream-cone'
  | 'candy'
  | 'popcorn'
  | 'egg'
  | 'fish'
  | 'beef'
  | 'drumstick'
  | 'bean'
  | 'nut'
  | 'donut'
  | 'chef-hat'
  | 'heart-pulse'
  | 'stethoscope'
  | 'syringe'
  | 'tablets'
  | 'thermometer'
  | 'bandage'
  | 'activity'
  | 'brain'
  | 'bone'
  | 'eye'
  | 'hand-heart'
  | 'shield-plus'
  | 'flower'
  | 'flower-2'
  | 'gem'
  | 'crown'
  | 'brush'
  | 'palette'
  | 'glasses'
  | 'sun'
  | 'moon'
  | 'star'
  | 'feather'
  | 'bath'
  | 'shower-head'
  | 'hand'
  | 'footprints'
  | 'wand-sparkles'
  | 'sofa'
  | 'lamp'
  | 'bed'
  | 'washing-machine'
  | 'lightbulb'
  | 'fan'
  | 'trash-2'
  | 'sprout'
  | 'tree-pine'
  | 'shovel'
  | 'tractor'
  | 'bug'
  | 'dog'
  | 'cat'
  | 'paw-print'
  | 'bird'
  | 'smartphone'
  | 'laptop'
  | 'headphones'
  | 'camera'
  | 'watch'
  | 'gamepad-2'
  | 'book-open'
  | 'pencil'
  | 'music';

export interface Category {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  active: boolean;
  /** รูปหมวด (อัปโหลด) — ถ้ามีใช้แทนไอคอนบนการ์ดหน้าแรก */
  image: string | null;
  /** ชื่อไอคอน lucide จาก lib/catalog/category-icons */
  icon: CategoryIconName | null;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  /** รายละเอียดแบบจัดรูปแบบ — HTML ที่ผ่าน sanitizeRichText (lib/rich-text.ts) แล้ว · ว่างได้ */
  details: string;
  /** วิธีใช้ ข้อความล้วน (แท็บ "วิธีใช้" หน้าสินค้า) */
  howToUse: string;
  categoryId: string;
  /** สตางค์ */
  price: number;
  stock: number;
  /** path ใต้ /uploads เช่น "/uploads/abc.webp" — รูปแรกคือรูปปก */
  images: string[];
  /** สติกเกอร์ที่เลือกให้สินค้านี้ (ตราที่ใช้กับทุกสินค้าไม่เก็บตรงนี้ — ดู lib/stamps.ts) */
  stampIds: string[];
  active: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

/** สติกเกอร์: โลโก้ PNG เล็ก ๆ ซ้อนมุมรูปสินค้า (เช่น โลโก้แบรนด์) — จัดการที่ /admin/stamps แล้วไปเลือกในหน้าสินค้า */
export type StampCorner = 'top-left' | 'top-center' | 'top-right' | 'top-full' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'bottom-full';
export interface Stamp {
  id: string;
  name: string;
  /** รูปที่อัปโหลด (แนะนำ PNG พื้นโปร่ง) */
  image: string;
  corner: StampCorner;
  /** ความกว้างเป็น % ของรูปสินค้า */
  size: number;
  /** ใช้กับทุกสินค้า — ในหน้าสินค้าจะติ๊กไว้และแก้ไม่ได้ */
  applyAll: boolean;
  active: boolean;
  sortOrder: number;
  /** ออกแบบในระบบ (วาดสดเป็น SVG ตามโทนสีเว็บ) — มีค่า = ไม่ใช้ `image` (เก็บ '') */
  design: StickerDesign | null;
  /** ผูกทั้งกลุ่ม (พี่ต่อ 2026-12-14): สินค้าที่อยู่ในหมวด/กลุ่มเหล่านี้ได้สติกเกอร์เอง สินค้าที่เข้า/ออกกลุ่มทีหลังตามเอง */
  groups: StampGroups;
}

/** รูปทรงสติกเกอร์ — รายละเอียดแต่ละแบบอยู่ `lib/sticker-styles.ts` */
export type StickerStyle = 'strip' | 'rosette' | 'seal' | 'corner-ribbon' | 'hang-ribbon' | 'price-tag' | 'coupon' | 'plain' | 'thumb';

export interface StickerDesign {
  style: StickerStyle;
  /** คั่นช่อง/บรรทัดด้วย / · `{อันดับ}` = อันดับสินค้าขายดี (สินค้าที่ไม่ติดอันดับไม่แสดง) */
  text: string;
  /** สีสื่อโฆษณา (`media-*` ใน theme) */
  tone: string;
}

export type StampCollection = 'featured' | 'bestsellers' | 'new';
export interface StampGroups {
  categoryIds: string[];
  collections: StampCollection[];
}

export type PromotionType = 'discount' | 'coupon' | 'bogo';
export type DiscountMode = 'percent' | 'fixed';

export interface PromotionScope {
  kind: 'all' | 'categories' | 'products';
  ids: string[];
}

export interface PromotionLimits {
  /** จำกัดจำนวน order ที่ใช้โปรนี้ได้ทั้งหมด · null = ไม่จำกัด */
  totalUses: number | null;
  /** จำกัดจำนวนชิ้นที่ได้ราคาโปร ต่อสินค้าหนึ่งตัว · null = ไม่จำกัด */
  perProductQty: number | null;
  /** จำกัดจำนวน order ต่อลูกค้าหนึ่งคน (ระบุด้วยเบอร์โทร) · null = ไม่จำกัด */
  perCustomer: number | null;
}

export interface Promotion {
  id: string;
  name: string;
  type: PromotionType;
  active: boolean;
  startsAt: string;
  endsAt: string;
  scope: PromotionScope;
  /**
   * discount + coupon · fixed = สตางค์, percent = 0–100
   * minPrice (discount เท่านั้น · สตางค์) = ราคาสินค้าต่อชิ้นขั้นต่ำที่ได้ส่วนลด · null/ไม่มี = ทุกราคา (พี่ต่อ 2026-12-12)
   */
  discount: { mode: DiscountMode; value: number; minPrice?: number | null } | null;
  /** coupon เท่านั้น · minSubtotal เป็นสตางค์ */
  coupon: { code: string; minSubtotal: number | null; freeShipping: boolean } | null;
  /** bogo เท่านั้น · แถมสินค้าตัวเดียวกัน */
  bogo: { buyQty: number; getQty: number } | null;
  limits: PromotionLimits;
  createdAt: string;
  updatedAt: string;
}

/**
 * วงจรคำสั่งซื้อ: pending (รอชำระ/ยืนยัน) → paid (รอแพ็ค) → packing (กำลังแพ็ค) → shipped (จัดส่งแล้ว) → done (ถึงมือลูกค้า)
 * shipped → returned (ตีกลับ) → packing (ส่งใหม่) หรือ cancelled · ทุกสถานะก่อนส่งยกเลิกได้ · การคืนเงินอยู่ที่ payment ไม่ใช่สถานะออเดอร์
 */
export type OrderStatus = 'pending' | 'paid' | 'packing' | 'shipped' | 'done' | 'returned' | 'cancelled';
/** วิธีชำระที่ลูกค้าเลือกตอน checkout: beam = ชำระออนไลน์ผ่าน Beam (เลือกช่องทางย่อยที่หน้า Beam) · cod = เก็บเงินปลายทาง */
export type PaymentMethod = 'beam' | 'cod';

/** ช่องทางย่อยของ Beam (mock) + cod */
export type PaymentChannel = 'promptpay' | 'card' | 'mobile_banking' | 'truemoney' | 'shopeepay' | 'linepay' | 'alipay' | 'wechatpay' | 'installment' | 'bnpl' | 'cod';
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'expired' | 'refunded' | 'partially_refunded';

/** สรุปการชำระเงินที่ฝังใน order — รายละเอียดเต็มอยู่ใน data/payments.json (Beam) */
export interface OrderPayment {
  provider: 'beam' | 'cod';
  channel: PaymentChannel | null;
  /** id ใน payments.json (beam เท่านั้น) */
  paymentId: string | null;
  status: PaymentStatus;
  amount: number;
  /** ค่าธรรมเนียม (สตางค์) ที่ผู้ให้บริการหัก */
  fee: number;
  paidAt: string | null;
  refundedAmount: number;
}

export type CarrierId = 'kerry' | 'flash' | 'jt' | 'thaipost' | 'spx' | 'ninja' | 'best' | 'dhl';

export interface Shipment {
  carrier: CarrierId;
  trackingNo: string;
  shippedAt: string;
  deliveredAt: string | null;
  returnedAt: string | null;
  returnReason: string | null;
  /** น้ำหนัก (กรัม) / ขนาดกล่อง — ใส่ตอนแพ็ค ใช้พิมพ์ใบปะหน้า */
  weightGrams: number | null;
  boxSize: string | null;
  note: string;
}

/** บันทึกเหตุการณ์ของออเดอร์ (เปลี่ยนสถานะ ชำระเงิน จัดส่ง โน้ต) — แสดงเป็นไทม์ไลน์ */
export interface OrderEvent {
  at: string;
  /** สถานะที่เปลี่ยนไป · 'payment' / 'shipment' / 'note' = เหตุการณ์ที่ไม่เปลี่ยนสถานะ */
  type: OrderStatus | 'payment' | 'shipment' | 'note';
  /** ใครทำ: 'customer' · 'system' · username หลังบ้าน */
  by: string;
  note: string;
}

/** รายการชำระเงินฝั่ง Beam (mock) — 1 ออเดอร์มีได้หลายรายการ (ชำระไม่สำเร็จแล้วลองใหม่) */
export interface Payment {
  id: string;
  orderId: string;
  orderNo: string;
  provider: 'beam';
  channel: PaymentChannel | null;
  amount: number;
  fee: number;
  net: number;
  status: PaymentStatus;
  /** เลขอ้างอิงจาก Beam (mock) */
  reference: string | null;
  /** ใช้เมื่อ channel = installment: จำนวนงวด */
  installmentTerm: number | null;
  customer: { name: string; phone: string };
  refunds: PaymentRefund[];
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  expiresAt: string;
}

export interface PaymentRefund {
  id: string;
  amount: number;
  reason: string;
  at: string;
  by: string;
}

export interface OrderLine {
  productId: string;
  name: string;
  image: string | null;
  /** ราคาเต็มต่อชิ้น (สตางค์) */
  unitPrice: number;
  qty: number;
  /** ส่วนลดรวมของบรรทัดนี้ (สตางค์) */
  discount: number;
  promotionId: string | null;
  /** ของแถมจาก bogo — ราคา 0 */
  isGift: boolean;
}

/** บันทึกการใช้โปรใน order หนึ่ง ๆ — แหล่งเดียวที่ใช้นับ quota */
export interface PromotionUsage {
  promotionId: string;
  /** null = ใช้กับทั้ง order (คูปอง) */
  productId: string | null;
  /** จำนวนชิ้นที่ได้สิทธิ์ (คูปอง = 1) */
  qty: number;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  email: string;
  address: string;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  /** guest id (cookie) ของเบราว์เซอร์ที่สั่ง + เครื่องอื่นที่ยืนยันด้วยเบอร์โทรแล้ว — ใช้แสดง "คำสั่งซื้อของฉัน" */
  guestIds: string[];
  customer: OrderCustomer;
  lines: OrderLine[];
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  promotionUsages: PromotionUsage[];
  paymentMethod: PaymentMethod;
  payment: OrderPayment | null;
  shipment: Shipment | null;
  history: OrderEvent[];
  note: string;
  /** เครดิตที่ใช้ลดในออเดอร์นี้ (สตางค์) — total หักแล้ว · ไม่มี = 0 (ออเดอร์เก่า/สคริปต์) */
  creditUsed?: number;
  /** เครดิตที่ผู้เขียนบทความได้จากออเดอร์นี้ — ได้จริงเมื่อออเดอร์สำเร็จ ยกเลิก = ไม่ได้ */
  referrals?: OrderReferral[];
  createdAt: string;
  updatedAt: string;
}

/** ซื้อสินค้าผ่านบทความของลูกค้าอีกคน → ผู้เขียนได้เครดิต % ของยอดสินค้านั้น (ตั้งค่าร้าน) */
export interface OrderReferral {
  articleId: string;
  /** เลขลูกค้าของผู้เขียน (เบอร์โทรตัวเลขล้วน) */
  authorKey: string;
  productId: string;
  /** สตางค์ */
  amount: number;
}

export interface CreditSettings {
  /** % ของยอดสินค้า (หลังส่วนลด) ที่ผู้เขียนบทความได้เป็นเครดิต · 0 = ปิด */
  articleRate: number;
}

/** รูปโลโก้/ไอคอนของร้าน (อัปโหลดจากตั้งค่าร้าน · ค่าเริ่มต้นใน lib/branding.ts) */
export interface BrandingSettings {
  /** โลโก้เต็ม พื้นโปร่ง แสดงที่ header/footer */
  logo: string;
  /** ไอคอนแอป จัตุรัส 512 (PNG) — manifest + apple-touch-icon */
  icon: string;
  /** ไอคอนแท็บเบราว์เซอร์ จัตุรัส 64 (PNG) */
  favicon: string;
}

export interface Settings {
  /** ชื่อร้าน — ชื่อแท็บ/ชื่อแอป/ข้อความในหน้า + ข้อความแทนรูปโลโก้ (โลโก้เองเป็นรูปใน branding) */
  storeName: string;
  tagline: string;
  /** สตางค์ */
  shippingFee: number;
  /** สตางค์ · null = ไม่มีส่งฟรี */
  freeShippingMin: number | null;
  /** แจ้งเตือนสินค้าใกล้หมดเมื่อ stock ต่ำกว่าหรือเท่ากับค่านี้ */
  lowStockThreshold: number;
  contact: { phone: string; email: string; line: string };
  /** แดชบอร์ด: แสดงหมวด/สินค้าขายดีกี่อันดับ (ตั้งจากรูปเฟืองบนการ์ด) */
  dashboard: DashboardRanks;
  payments: PaymentSettings;
  shipping: ShippingSettings;
  credit: CreditSettings;
  branding: BrandingSettings;
}

export interface PaymentSettings {
  beam: {
    enabled: boolean;
    mode: 'sandbox' | 'live';
    merchantId: string;
    publicKey: string;
    /** เก็บเฉพาะ 4 ตัวท้ายไว้โชว์ (mock — ของจริงต้องอยู่ใน env) */
    secretKeyLast4: string;
    /** ช่องทางที่เปิดรับ */
    channels: Partial<Record<Exclude<PaymentChannel, 'cod'>, boolean>>;
    /** นาทีที่รายการชำระมีอายุ */
    expiryMinutes: number;
  };
  cod: { enabled: boolean; /** ค่าธรรมเนียม COD (สตางค์) */ fee: number };
}

export interface ShippingSettings {
  /** ชื่อ/ที่อยู่ผู้ส่งบนใบปะหน้า */
  senderName: string;
  senderPhone: string;
  senderAddress: string;
  /** ขนส่งที่ร้านใช้ (แสดงในตัวเลือกตอนจัดส่ง) */
  carriers: CarrierId[];
  defaultCarrier: CarrierId;
}

export interface DashboardRanks {
  topPromotions: number;
  topCategories: number;
  topProducts: number;
}
export type DashboardRankKey = keyof DashboardRanks;

/* ---------- หน้าแรก: สไลด์ + ป๊อปอัป (data/homepage.json) ---------- */
/** ตำแหน่งที่เห็นของรูปที่ถูกครอป — % ตาม object-position (50,50 = กลาง) */
export interface FocusPoint {
  x: number;
  y: number;
}

export interface HeroSlide {
  id: string;
  /** รูปแบนเนอร์ (อัปโหลด) — ข้อความ/กราฟิกอยู่ในรูปเลย (พี่ต่อ 2026-12-11 เอาช่องหัวข้อ/ข้อความรองออก) · สไลด์ใหญ่แนะนำ 1600×800 · ภาพขวา 800×400 */
  image: string;
  /** ข้อมูลเก่าก่อน 2026-12-11 — ไม่แสดงบนหน้าเว็บแล้ว ใช้เป็น alt ของรูปถ้ามี */
  title?: string;
  subtitle?: string;
  /** จุดที่ให้เห็นเมื่อรูปถูกครอปตามสัดส่วนช่อง (object-position % 0–100) · ไม่มี = กลางภาพ · สไลด์ใหญ่ = จอคอม · ภาพขวา = ทุกจอ */
  focus?: FocusPoint;
  /** สไลด์ใหญ่บนมือถือ (16:9) ครอปข้างมากกว่าจอคอม จึงเลือกแยก */
  focusMobile?: FocusPoint;
  /** คลิกแล้วไปไหน — path ในเว็บ (/promotions, /category/…, /product/…) หรือ URL เต็ม · ว่าง = คลิกไม่ได้ (คลิกทั้งภาพ ไม่มีปุ่ม) */
  href: string;
  active: boolean;
  sortOrder: number;
  /** main = สไลด์ใหญ่ซ้าย (เลื่อน) · side = ภาพเล็กด้านขวา (2 ภาพ = นิ่ง · เกิน 2 = เลื่อนขึ้นวน · 1 ภาพ = เต็มคอลัมน์) */
  slot: 'main' | 'side';
}

export type PopupFrequency = 'once' | 'daily' | 'always';

export interface HomePopup {
  enabled: boolean;
  image: string | null;
  title: string;
  body: string;
  /** คลิกที่รูป/เนื้อหาแล้วไปไหน · ว่าง = แค่แสดง (ไม่มีปุ่ม) */
  href: string;
  /** ความกว้างสูงสุด (px) — จอเล็กจะย่อให้พอดีเอง */
  width: number;
  /** แสดงบ่อยแค่ไหน: once = ครั้งเดียวต่อเบราว์เซอร์ · daily = วันละครั้ง · always = ทุกครั้งที่เปิดหน้าแรก */
  frequency: PopupFrequency;
  /** รูปทรงอิสระ: PNG พื้นโปร่ง แสดงไม่มีกรอบ/พื้นขาว/เงาการ์ด (พี่ต่อ 2026-12-14) · ไม่มี = กรอบสี่เหลี่ยมปกติ */
  free?: boolean;
  /** เปลี่ยนทุกครั้งที่บันทึก → ลูกค้าที่เคยปิดแล้วเห็นป๊อปอัปใหม่ */
  version: string;
}

/**
 * ภาพค่าตั้งต้นของแถบแบนเนอร์ (ลำดับ 0 ในหลังบ้าน — พี่ต่อ 2026-12-11): แสดงเต็มแถวเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ · มีสไลด์ = ไม่แสดง
 * ไม่ใช่โฆษณา — แก้รูป/ลิงก์/ส่วนที่แสดงได้ แต่ลบ/ปิดไม่ได้ และรายการอื่นเลือกเป็นชนิดนี้ไม่ได้ (จึงแยกจาก slides)
 */
export interface HeroFallback {
  image: string;
  href: string;
  /** คอมเต็มแถว 8:3 */
  focus?: FocusPoint;
  /** มือถือ 16:9 */
  focusMobile?: FocusPoint;
}

export interface Homepage {
  slides: HeroSlide[];
  fallback: HeroFallback;
  /** เปลี่ยนสไลด์ทุกกี่วินาที · 0 = ไม่เลื่อนเอง */
  autoplaySeconds: number;
  popup: HomePopup;
}

/* ---------- บทความ (data/articles.json) ---------- */
export interface Article {
  id: string;
  slug: string;
  title: string;
  /** สรุปสั้น 1–2 บรรทัด — แสดงบนการ์ดและใช้เป็น description ของหน้า */
  excerpt: string;
  /**
   * HTML จากตัวแก้ไข (ตั้งแต่ 2026-12-13) · ของเก่าเป็นข้อความล้วน "## " หัวข้อย่อย "- " รายการ แปลงตอนอ่าน (ดู lib/article-body.ts)
   */
  body: string;
  /** รูปปก (อัปโหลด) · null = ใช้พื้นหลังเปล่า */
  cover: string | null;
  /** ชื่อผู้เขียนที่แสดงใต้หัวข้อ */
  author: string;
  /** หมวดหมู่สินค้าของระบบ (ตัวเดียวกับสินค้า) · null = ไม่ระบุ · หมวดที่ถูกลบไปแล้วถือเป็นไม่ระบุ */
  categoryId: string | null;
  /** บทความแนะนำ — ขึ้นกลุ่ม "บทความแนะนำ" ในแผงข้างหน้าบทความ */
  featured: boolean;
  /** จำนวนครั้งที่เปิดอ่าน (นับครั้งเดียวต่อแท็บ) — ใช้จัด "บทความยอดนิยม" */
  views: number;
  /** บทความของลูกค้า: เลขลูกค้าผู้เขียน · ไม่มี = บทความของร้าน */
  authorKey?: string | null;
  /** สินค้าที่ลูกค้าเขียนถึง — ลอยขวาระดับหัวข้อ ลูกค้าเปลี่ยน/เพิ่ม/ลบไม่ได้ */
  productId?: string | null;
  /** ค่าที่ใช้วาดภาพปก (บทความลูกค้า) */
  coverDesign?: ArticleCoverDesign | null;
  /** false = ฉบับร่าง ไม่ขึ้นหน้าร้าน */
  published: boolean;
  /** เวลาที่ให้ขึ้นหน้าร้าน — อนาคต = ตั้งเวลาไว้ ยังไม่แสดง (กติกาเดียวกับโปรโมชัน) */
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

/** ลายพื้นหลังของภาพที่วาดเอง (ภาพโฆษณา · ปกบทความลูกค้า) — รายการ/ชื่อไทยอยู่ที่ AD_BACKGROUNDS ใน lib/ad-designs.ts */
export type AdBackground = 'sea' | 'plain' | 'arch' | 'split' | 'dots' | 'stripes' | 'grid' | 'checker' | 'waves' | 'sunburst' | 'blob' | 'leaves' | 'confetti' | 'sparkle';

/** ภาพปกบทความที่วาดเอง (ลูกค้า + หลังบ้าน): พื้นหลัง + ข้อความ · โทนสีเลือกให้จากหมวดของบทความ */
export interface ArticleCoverDesign {
  background: AdBackground;
  headline: string;
  sub: string;
  /** สินค้าบนปก (หลังบ้านเลือกเอง ≤3) · บทความลูกค้าไม่มี = สินค้าที่ซื้อ */
  products?: string[];
}

/** รีวิวจากผู้ซื้อ (ออเดอร์สำเร็จแล้ว) */
/**
 * คอมเมนต์ใต้บทความแบบ Facebook (พี่ต่อ 2026-12-27) — เฉพาะคนที่ login · ขึ้นทันที ร้านซ่อน/ลบได้ · ตอบกลับได้ชั้นเดียว
 * parentId = คอมเมนต์ระดับบนที่ตอบ (ตอบคำตอบ = ผูกกับคอมเมนต์บนสุดของกระทู้เดิม)
 */
export interface ArticleComment {
  id: string;
  articleId: string;
  parentId: string | null;
  userId: string;
  /** ชื่อที่แสดงตอนคอมเมนต์ */
  name: string;
  /** คอมเมนต์จากบัญชีพนักงาน — ขึ้นป้าย "ร้านค้า" */
  staff: boolean;
  body: string;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  orderId: string;
  customerKey: string;
  name: string;
  /** 1–5 */
  rating: number;
  body: string;
  images: string[];
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
}
