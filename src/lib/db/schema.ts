import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import type {
  CategoryIconName,
  OrderCustomer,
  OrderEvent,
  OrderLine,
  OrderPayment,
  PaymentChannel,
  PaymentRefund,
  PaymentStatus,
  PromotionLimits,
  PromotionScope,
  PromotionType,
  PromotionUsage,
  Role,
  StampCorner,
  StampGroups,
  StickerDesign,
  Shipment,
  OrderReferral,
  ArticleCoverDesign,
  OrderStatus,
  PaymentMethod,
  DiscountMode,
} from '@/lib/types';

/**
 * ตาราง Postgres — 1 แถวต่อ 1 entity (เขียนทีละแถว ไม่ทับกันข้าม instance เหมือนสมัยเก็บทั้ง collection เป็น jsonb ก้อนเดียว)
 * ส่วนที่เป็นโครงซ้อนและอ่าน/เขียนพร้อมแถวเสมอ (บรรทัดสินค้าในออเดอร์ ไทม์ไลน์ ขอบเขตโปร) เก็บเป็น jsonb ในแถวนั้น
 * แก้ไฟล์นี้แล้ว: `npm run db:generate` สร้าง migration ใน drizzle/ → commit → `npm run db:migrate`
 */

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    username: text('username').notNull(),
    passwordHash: text('password_hash').notNull(),
    name: text('name').notNull(),
    role: text('role').$type<Role>().notNull(),
    active: boolean('active').notNull().default(true),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  // login ไม่สนตัวพิมพ์ → unique ที่ lower(username)
  (t) => [uniqueIndex('users_username_lower_idx').on(sql`lower(${t.username})`)],
);

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
  image: text('image'),
  icon: text('icon').$type<CategoryIconName>(),
});

export const stamps = pgTable('stamps', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  image: text('image').notNull(),
  corner: text('corner').$type<StampCorner>().notNull().default('bottom-right'),
  size: integer('size').notNull().default(14),
  applyAll: boolean('apply_all').notNull().default(false),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  design: jsonb('design').$type<StickerDesign | null>(),
  groups: jsonb('groups').$type<StampGroups>().notNull().default({ categoryIds: [], collections: [] }),
});

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    sku: text('sku').notNull(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    /** รายละเอียดแบบจัดรูปแบบ (HTML ที่ผ่าน sanitizeRichText แล้วเท่านั้น) — ตัวหนา/เอียง/ขีดเส้นใต้/สี/รูป */
    details: text('details').notNull().default(''),
    howToUse: text('how_to_use').notNull().default(''),
    // ไม่ผูก FK — ลบหมวดแล้วสินค้ายังอยู่ (พฤติกรรมเดิมของระบบ)
    categoryId: text('category_id').notNull(),
    /** สตางค์ */
    price: integer('price').notNull(),
    stock: integer('stock').notNull().default(0),
    images: jsonb('images').$type<string[]>().notNull().default([]),
    stampIds: jsonb('stamp_ids').$type<string[]>().notNull().default([]),
    active: boolean('active').notNull().default(true),
    featured: boolean('featured').notNull().default(false),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [index('products_category_idx').on(t.categoryId)],
);

export const promotions = pgTable('promotions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').$type<PromotionType>().notNull(),
  active: boolean('active').notNull().default(true),
  startsAt: ts('starts_at').notNull(),
  endsAt: ts('ends_at').notNull(),
  scope: jsonb('scope').$type<PromotionScope>().notNull(),
  discount: jsonb('discount').$type<{ mode: DiscountMode; value: number } | null>(),
  coupon: jsonb('coupon').$type<{ code: string; minSubtotal: number | null; freeShipping: boolean } | null>(),
  bogo: jsonb('bogo').$type<{ buyQty: number; getQty: number } | null>(),
  limits: jsonb('limits').$type<PromotionLimits>().notNull(),
  createdAt: ts('created_at').notNull().defaultNow(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    orderNo: text('order_no').notNull().unique(),
    status: text('status').$type<OrderStatus>().notNull(),
    guestIds: text('guest_ids').array().notNull().default(sql`'{}'::text[]`),
    customer: jsonb('customer').$type<OrderCustomer>().notNull(),
    lines: jsonb('lines').$type<OrderLine[]>().notNull(),
    subtotal: integer('subtotal').notNull(),
    discountTotal: integer('discount_total').notNull(),
    shippingFee: integer('shipping_fee').notNull(),
    total: integer('total').notNull(),
    couponCode: text('coupon_code'),
    promotionUsages: jsonb('promotion_usages').$type<PromotionUsage[]>().notNull().default([]),
    paymentMethod: text('payment_method').$type<PaymentMethod>().notNull(),
    payment: jsonb('payment').$type<OrderPayment | null>(),
    shipment: jsonb('shipment').$type<Shipment | null>(),
    history: jsonb('history').$type<OrderEvent[]>().notNull().default([]),
    note: text('note').notNull().default(''),
    /** เครดิตที่ลูกค้าใช้ลดในออเดอร์นี้ (สตางค์) — ยอดคงเหลือคิดจาก orders ทุกครั้ง (ยกเลิก = คืนเอง) แบบเดียวกับสิทธิ์โปร */
    creditUsed: integer('credit_used').notNull().default(0),
    /** เครดิตที่ผู้เขียนบทความได้จากออเดอร์นี้ — ได้จริงเมื่อออเดอร์สำเร็จ (done) */
    referrals: jsonb('referrals').$type<OrderReferral[]>().notNull().default([]),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('orders_status_idx').on(t.status),
    index('orders_created_idx').on(t.createdAt),
    // "คำสั่งซื้อของฉัน" ค้นด้วย guest id ที่อยู่ใน array
    index('orders_guest_ids_idx').using('gin', t.guestIds),
  ],
);

/** เลขที่ออเดอร์ running ต่อวัน (OD-YYYYMMDD-0001) — นับด้วยแถวนี้ใน transaction เดียวกับการสร้างออเดอร์ กันเลขซ้ำเมื่อสั่งพร้อมกัน */
export const orderCounters = pgTable('order_counters', {
  day: text('day').primaryKey(),
  last: integer('last').notNull(),
});

export const payments = pgTable(
  'payments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id').notNull(),
    orderNo: text('order_no').notNull(),
    provider: text('provider').$type<'beam'>().notNull(),
    channel: text('channel').$type<PaymentChannel>(),
    amount: integer('amount').notNull(),
    fee: integer('fee').notNull().default(0),
    net: integer('net').notNull().default(0),
    status: text('status').$type<PaymentStatus>().notNull(),
    reference: text('reference'),
    installmentTerm: integer('installment_term'),
    customer: jsonb('customer').$type<{ name: string; phone: string }>().notNull(),
    refunds: jsonb('refunds').$type<PaymentRefund[]>().notNull().default([]),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
    paidAt: ts('paid_at'),
    expiresAt: ts('expires_at').notNull(),
  },
  (t) => [index('payments_order_idx').on(t.orderId), index('payments_created_idx').on(t.createdAt)],
);

/** ตะกร้าต่อ guest id — เก็บแค่ productId/qty ราคาคิดใหม่ทุกครั้งจาก pricing engine */
export const carts = pgTable('carts', {
  guestId: text('guest_id').primaryKey(),
  items: jsonb('items').$type<{ productId: string; qty: number }[]>().notNull().default([]),
  couponCode: text('coupon_code'),
  /** สินค้าที่ใส่ตะกร้าจากบทความของลูกค้า: productId → บทความ (ผู้เขียนได้เครดิตเมื่อสั่งซื้อสำเร็จ) */
  refs: jsonb('refs').$type<Record<string, { articleId: string; at: string }>>().notNull().default({}),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

/** รายการโปรด 1 แถวต่อ (guest, สินค้า) — ลำดับตามเวลาที่กด */
export const wishlistItems = pgTable(
  'wishlist_items',
  {
    guestId: text('guest_id').notNull(),
    productId: text('product_id').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guestId, t.productId] })],
);

export const articles = pgTable(
  'articles',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    excerpt: text('excerpt').notNull().default(''),
    body: text('body').notNull().default(''),
    cover: text('cover'),
    author: text('author').notNull().default(''),
    categoryId: text('category_id'),
    featured: boolean('featured').notNull().default(false),
    views: integer('views').notNull().default(0),
    /** บทความที่ลูกค้าเขียน: เลขลูกค้า (เบอร์โทรตัวเลขล้วน) · null = บทความของร้าน */
    authorKey: text('author_key'),
    /** สินค้าที่ลูกค้าเขียนถึง (ลูกค้าเปลี่ยนไม่ได้) */
    productId: text('product_id'),
    /** ค่าที่ใช้วาดภาพปก (พื้นหลัง/ข้อความ) ให้ลูกค้ากลับมาแก้ได้ */
    coverDesign: jsonb('cover_design').$type<ArticleCoverDesign | null>(),
    published: boolean('published').notNull().default(false),
    publishedAt: ts('published_at').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [index('articles_published_idx').on(t.publishedAt), index('articles_author_idx').on(t.authorKey)],
);

/** รีวิวจากผู้ซื้อ — 1 รีวิวต่อสินค้าต่อออเดอร์ที่สำเร็จ · ขึ้นหน้าร้านทันที ร้านซ่อนได้ */
export const reviews = pgTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    productId: text('product_id').notNull(),
    orderId: text('order_id').notNull(),
    customerKey: text('customer_key').notNull(),
    /** ชื่อที่แสดง (ย่อจากชื่อในออเดอร์) */
    name: text('name').notNull(),
    rating: integer('rating').notNull(),
    body: text('body').notNull().default(''),
    images: jsonb('images').$type<string[]>().notNull().default([]),
    hidden: boolean('hidden').notNull().default(false),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('reviews_order_product_idx').on(t.orderId, t.productId), index('reviews_product_idx').on(t.productId, t.createdAt)],
);

/** คอมเมนต์ใต้บทความ (พี่ต่อ 2026-12-27) — ตอบกลับชั้นเดียวผ่าน parent_id · ลบบทความ/คอมเมนต์บน = ลบที่ตอบด้วย (ทำใน db/comments.ts) */
export const articleComments = pgTable(
  'article_comments',
  {
    id: text('id').primaryKey(),
    articleId: text('article_id').notNull(),
    parentId: text('parent_id'),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    staff: boolean('staff').notNull().default(false),
    body: text('body').notNull(),
    hidden: boolean('hidden').notNull().default(false),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [index('article_comments_article_idx').on(t.articleId, t.createdAt), index('article_comments_parent_idx').on(t.parentId)],
);

/** เอกสารเดี่ยวที่มีชิ้นเดียวทั้งร้าน (settings · homepage) — แก้ทั้งก้อนผ่าน SELECT … FOR UPDATE */
export const documents = pgTable('documents', {
  name: text('name').primaryKey(),
  data: jsonb('data').notNull(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});
