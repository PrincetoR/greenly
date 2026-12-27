import { asc, sql } from 'drizzle-orm';
import type { Article, ArticleComment, Category, Order, Payment, Product, Promotion, Review, Stamp, User } from '@/lib/types';
import type { CartRecord } from './carts';
import { db } from './client';
import * as m from './mappers';
import * as s from './schema';

/**
 * อ่าน/เขียน "ทั้ง collection" ในรูปแบบเดียวกับไฟล์ data/*.json สมัย prototype — ใช้กับสคริปต์เท่านั้น ห้ามใช้ใน UI/action:
 *  - scripts/seed.ts        ล้างแล้วใส่ข้อมูลสาธิต
 *  - scripts/import-json.ts ย้ายข้อมูลจากไฟล์ JSON เก่าเข้า DB
 *  - scripts/db-collection.ts (e2e อ่าน/แก้ข้อมูลตรง ๆ)
 * ไม่มี 'server-only' เพราะรันผ่าน tsx นอก Next
 */
export interface Collections {
  users: User[];
  categories: Category[];
  products: Product[];
  stamps: Stamp[];
  promotions: Promotion[];
  orders: Order[];
  payments: Payment[];
  articles: Article[];
  reviews: Review[];
  comments: ArticleComment[];
  /** guestId → ตะกร้า */
  carts: Record<string, CartRecord>;
  /** guestId → productId ตามลำดับที่กด */
  wishlists: Record<string, string[]>;
  settings: unknown;
  homepage: unknown;
}
export type CollectionName = keyof Collections;
export const COLLECTION_NAMES: CollectionName[] = ['users', 'categories', 'products', 'stamps', 'promotions', 'orders', 'payments', 'articles', 'reviews', 'comments', 'carts', 'wishlists', 'settings', 'homepage'];
export const isCollectionName = (v: string): v is CollectionName => (COLLECTION_NAMES as string[]).includes(v);


export async function exportCollection<K extends CollectionName>(name: K): Promise<Collections[K]> {
  const d = db();
  const out = await (async (): Promise<unknown> => {
    switch (name) {
      case 'users':
        return (await d.select().from(s.users).orderBy(asc(s.users.createdAt))).map(m.toUser);
      case 'categories':
        return (await d.select().from(s.categories).orderBy(asc(s.categories.sortOrder))).map(m.toCategory);
      case 'products':
        return (await d.select().from(s.products).orderBy(asc(s.products.createdAt))).map(m.toProduct);
      case 'stamps':
        return (await d.select().from(s.stamps).orderBy(asc(s.stamps.sortOrder))).map(m.toStamp);
      case 'promotions':
        return (await d.select().from(s.promotions).orderBy(asc(s.promotions.createdAt))).map(m.toPromotion);
      case 'orders':
        return (await d.select().from(s.orders).orderBy(asc(s.orders.createdAt))).map(m.toOrder);
      case 'payments':
        return (await d.select().from(s.payments).orderBy(asc(s.payments.createdAt))).map(m.toPayment);
      case 'articles':
        return (await d.select().from(s.articles).orderBy(asc(s.articles.createdAt))).map(m.toArticle);
      case 'reviews':
        return (await d.select().from(s.reviews).orderBy(asc(s.reviews.createdAt))).map(m.toReview);
      case 'comments':
        return (await d.select().from(s.articleComments).orderBy(asc(s.articleComments.createdAt))).map(m.toComment);
      case 'carts': {
        const rows = await d.select().from(s.carts);
        return Object.fromEntries(rows.map((r) => [r.guestId, { items: r.items, couponCode: r.couponCode ?? null, refs: r.refs ?? {}, updatedAt: r.updatedAt.toISOString() }]));
      }
      case 'wishlists': {
        const rows = await d.select().from(s.wishlistItems).orderBy(asc(s.wishlistItems.createdAt));
        const doc: Record<string, string[]> = {};
        for (const r of rows) (doc[r.guestId] ??= []).push(r.productId);
        return doc;
      }
      case 'settings':
      case 'homepage': {
        const rows = await d.select().from(s.documents).where(sql`${s.documents.name} = ${name}`);
        return rows[0]?.data ?? {};
      }
    }
  })();
  return out as Collections[K];
}

/** ลบของเดิมทั้งตารางแล้วใส่ชุดใหม่ใน transaction เดียว */
export async function replaceCollection<K extends CollectionName>(name: K, value: Collections[K]): Promise<void> {
  await db().transaction(async (tx) => {
    const chunked = async <T,>(rows: T[], insert: (part: T[]) => Promise<unknown>) => {
      // ออเดอร์สาธิต ~600 ใบ jsonb ใหญ่ — แบ่งก้อนกันเกินขีดจำกัดพารามิเตอร์ของ Postgres (65535)
      for (let i = 0; i < rows.length; i += 200) await insert(rows.slice(i, i + 200));
    };
    switch (name) {
      case 'users': {
        await tx.delete(s.users);
        await chunked((value as User[]).map(m.fromUser), (p) => tx.insert(s.users).values(p));
        break;
      }
      case 'categories': {
        await tx.delete(s.categories);
        await chunked((value as Category[]).map(m.fromCategory), (p) => tx.insert(s.categories).values(p));
        break;
      }
      case 'products': {
        await tx.delete(s.products);
        await chunked((value as Product[]).map(m.fromProduct), (p) => tx.insert(s.products).values(p));
        break;
      }
      case 'stamps': {
        await tx.delete(s.stamps);
        await chunked((value as Stamp[]).map(m.fromStamp), (p) => tx.insert(s.stamps).values(p));
        break;
      }
      case 'promotions': {
        await tx.delete(s.promotions);
        await chunked((value as Promotion[]).map(m.fromPromotion), (p) => tx.insert(s.promotions).values(p));
        break;
      }
      case 'orders': {
        const list = value as Order[];
        await tx.delete(s.orders);
        await chunked(list.map(m.fromOrder), (p) => tx.insert(s.orders).values(p));
        // ตัวนับเลขที่ต่อวันต้องตรงกับออเดอร์ที่มีอยู่ ไม่งั้นออเดอร์ใหม่ได้เลขซ้ำ
        await tx.delete(s.orderCounters);
        const maxByDay = new Map<string, number>();
        for (const o of list) {
          const mm = /^OD-(\d{8})-(\d+)$/.exec(o.orderNo);
          if (mm) maxByDay.set(mm[1], Math.max(maxByDay.get(mm[1]) ?? 0, Number(mm[2])));
        }
        const counters = [...maxByDay].map(([day, last]) => ({ day, last }));
        if (counters.length) await chunked(counters, (p) => tx.insert(s.orderCounters).values(p));
        break;
      }
      case 'payments': {
        await tx.delete(s.payments);
        await chunked((value as Payment[]).map(m.fromPayment), (p) => tx.insert(s.payments).values(p));
        break;
      }
      case 'articles': {
        await tx.delete(s.articles);
        await chunked((value as Article[]).map(m.fromArticle), (p) => tx.insert(s.articles).values(p));
        break;
      }
      case 'reviews': {
        await tx.delete(s.reviews);
        await chunked(((value as Review[] | undefined) ?? []).map(m.fromReview), (p) => tx.insert(s.reviews).values(p));
        break;
      }
      case 'comments': {
        await tx.delete(s.articleComments);
        await chunked(((value as ArticleComment[] | undefined) ?? []).map(m.fromComment), (p) => tx.insert(s.articleComments).values(p));
        break;
      }
      case 'carts': {
        await tx.delete(s.carts);
        const rows = Object.entries(value as Record<string, CartRecord>).map(([guestId, c]) => ({
          guestId,
          items: c.items,
          couponCode: c.couponCode ?? null,
          refs: c.refs ?? {},
          updatedAt: c.updatedAt ? new Date(c.updatedAt) : new Date(),
        }));
        await chunked(rows, (p) => tx.insert(s.carts).values(p));
        break;
      }
      case 'wishlists': {
        await tx.delete(s.wishlistItems);
        // ไฟล์เก่าเก็บแค่ลำดับ ไม่มีเวลา → ไล่เวลาทีละ 1 ms ให้ลำดับเดิมคงอยู่
        const base = Date.now();
        const rows = Object.entries(value as Record<string, string[]>).flatMap(([guestId, ids]) =>
          ids.map((productId, i) => ({ guestId, productId, createdAt: new Date(base + i) })),
        );
        await chunked(rows, (p) => tx.insert(s.wishlistItems).values(p));
        break;
      }
      case 'settings':
      case 'homepage': {
        await tx
          .insert(s.documents)
          .values({ name, data: value })
          .onConflictDoUpdate({ target: s.documents.name, set: { data: value, updatedAt: sql`now()` } });
        break;
      }
    }
  });
}
