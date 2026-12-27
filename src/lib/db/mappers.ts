import type { Article, ArticleComment, Category, Order, Payment, Product, Promotion, Review, Stamp, User } from '@/lib/types';
import type * as s from './schema';

/**
 * แปลงแถว DB ↔ domain type — domain ใช้เวลาเป็น ISO string ทั้งระบบ (เทียบด้วย localeCompare ได้) ส่วน DB เป็น timestamptz
 * รวมไว้ที่เดียวให้โมดูลใน lib/db/ และสคริปต์ (seed/import/e2e) แปลงเหมือนกันเป๊ะ
 */
const iso = (d: Date) => d.toISOString();
const isoOrNull = (d: Date | null) => (d ? d.toISOString() : null);
const date = (v: string) => new Date(v);
const dateOrNull = (v: string | null | undefined) => (v ? new Date(v) : null);

export const toUser = (r: typeof s.users.$inferSelect): User => ({ ...r, createdAt: iso(r.createdAt) });
export const fromUser = (u: User): typeof s.users.$inferInsert => ({ ...u, createdAt: date(u.createdAt) });

export const toCategory = (r: typeof s.categories.$inferSelect): Category => ({ ...r, image: r.image ?? null, icon: r.icon ?? null });
export const fromCategory = (c: Category): typeof s.categories.$inferInsert => ({ ...c, image: c.image ?? null, icon: c.icon ?? null });

/** groups เป็น jsonb — คีย์ที่ขาด (แถวเก่า/ไฟล์ JSON) ถือเป็นว่าง */
const stampGroups = (g: Partial<Stamp['groups']> | null | undefined): Stamp['groups'] => ({ categoryIds: g?.categoryIds ?? [], collections: g?.collections ?? [] });
export const toStamp = (r: typeof s.stamps.$inferSelect): Stamp => ({ ...r, design: r.design ?? null, groups: stampGroups(r.groups) });
export const fromStamp = (x: Stamp): typeof s.stamps.$inferInsert => ({ ...x, design: x.design ?? null, groups: stampGroups(x.groups) });

export const toProduct = (r: typeof s.products.$inferSelect): Product => ({ ...r, createdAt: iso(r.createdAt), updatedAt: iso(r.updatedAt) });
export const fromProduct = (p: Product): typeof s.products.$inferInsert => ({ ...p, createdAt: date(p.createdAt), updatedAt: date(p.updatedAt) });

export const toPromotion = (r: typeof s.promotions.$inferSelect): Promotion => ({
  ...r,
  discount: r.discount ?? null,
  coupon: r.coupon ?? null,
  bogo: r.bogo ?? null,
  startsAt: iso(r.startsAt),
  endsAt: iso(r.endsAt),
  createdAt: iso(r.createdAt),
  updatedAt: iso(r.updatedAt),
});
export const fromPromotion = (p: Promotion): typeof s.promotions.$inferInsert => ({
  ...p,
  startsAt: date(p.startsAt),
  endsAt: date(p.endsAt),
  createdAt: date(p.createdAt),
  updatedAt: date(p.updatedAt),
});

export const toOrder = (r: typeof s.orders.$inferSelect): Order => ({
  ...r,
  couponCode: r.couponCode ?? null,
  payment: r.payment ?? null,
  shipment: r.shipment ?? null,
  createdAt: iso(r.createdAt),
  updatedAt: iso(r.updatedAt),
});
/** ออเดอร์รุ่นแรก (ไฟล์ JSON เก่า) ไม่มี guestIds/payment/shipment/history — เติมค่าว่างตอนนำเข้า */
export const fromOrder = (o: Order): typeof s.orders.$inferInsert => ({
  ...o,
  guestIds: o.guestIds ?? [],
  payment: o.payment ?? null,
  shipment: o.shipment ?? null,
  history: o.history ?? [],
  promotionUsages: o.promotionUsages ?? [],
  note: o.note ?? '',
  creditUsed: o.creditUsed ?? 0,
  referrals: o.referrals ?? [],
  createdAt: date(o.createdAt),
  updatedAt: date(o.updatedAt),
});

export const toPayment = (r: typeof s.payments.$inferSelect): Payment => ({
  ...r,
  channel: r.channel ?? null,
  reference: r.reference ?? null,
  installmentTerm: r.installmentTerm ?? null,
  createdAt: iso(r.createdAt),
  updatedAt: iso(r.updatedAt),
  paidAt: isoOrNull(r.paidAt),
  expiresAt: iso(r.expiresAt),
});
export const fromPayment = (p: Payment): typeof s.payments.$inferInsert => ({
  ...p,
  createdAt: date(p.createdAt),
  updatedAt: date(p.updatedAt),
  paidAt: dateOrNull(p.paidAt),
  expiresAt: date(p.expiresAt),
});

export const toArticle = (r: typeof s.articles.$inferSelect): Article => ({
  ...r,
  cover: r.cover ?? null,
  categoryId: r.categoryId ?? null,
  authorKey: r.authorKey ?? null,
  productId: r.productId ?? null,
  coverDesign: r.coverDesign ?? null,
  publishedAt: iso(r.publishedAt),
  createdAt: iso(r.createdAt),
  updatedAt: iso(r.updatedAt),
});
export const fromArticle = (a: Article): typeof s.articles.$inferInsert => ({
  ...a,
  authorKey: a.authorKey ?? null,
  productId: a.productId ?? null,
  coverDesign: a.coverDesign ?? null,
  publishedAt: date(a.publishedAt),
  createdAt: date(a.createdAt),
  updatedAt: date(a.updatedAt),
});

export const toComment = (r: typeof s.articleComments.$inferSelect): ArticleComment => ({ ...r, createdAt: iso(r.createdAt), updatedAt: iso(r.updatedAt) });
export const fromComment = (x: ArticleComment): typeof s.articleComments.$inferInsert => ({ ...x, createdAt: date(x.createdAt), updatedAt: date(x.updatedAt) });
export const toReview = (r: typeof s.reviews.$inferSelect): Review => ({ ...r, createdAt: iso(r.createdAt), updatedAt: iso(r.updatedAt) });
export const fromReview = (x: Review): typeof s.reviews.$inferInsert => ({ ...x, createdAt: date(x.createdAt), updatedAt: date(x.updatedAt) });

/** patch บางส่วน (ISO string) → ค่าที่เขียนลงคอลัมน์ timestamptz ได้ — field ที่ไม่ใช่เวลาผ่านไปตามเดิม */
export function patchDates<T extends Record<string, unknown>>(patch: T, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...patch };
  for (const k of keys) {
    if (k in out) out[k] = out[k] == null ? null : new Date(out[k] as string);
  }
  // ห้ามเขียนทับ primary key ผ่าน patch
  delete out.id;
  return out;
}
