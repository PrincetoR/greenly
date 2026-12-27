import 'server-only';
import { sql } from 'drizzle-orm';
import type { OrderStatus } from '@/lib/types';
import type { CreditSummary } from '@/lib/credits/calc';
import { db, type DbOrTx } from './client';
import { articles, orders } from './schema';

/**
 * เครดิตลูกค้า (เลขลูกค้า = เบอร์โทรตัวเลขล้วน แบบ normalizeCustomerKey) — คิดจาก orders ทุกครั้ง ไม่มีตารางยอดแยก
 * นิยามเดียวกับ creditFromOrders (lib/credits/calc.ts) แก้ที่หนึ่งต้องแก้อีกที่:
 *  ได้  = referrals ของผู้เขียนในออเดอร์ที่ done · รอ = ออเดอร์ที่ยังไม่ done/cancelled
 *  ใช้  = credit_used ของออเดอร์ที่เบอร์ตรงและไม่ cancelled (ยกเลิก = คืนเครดิตเอง)
 */
const phoneKey = sql`regexp_replace(${orders.customer}->>'phone', '[^0-9]', '', 'g')`;

export async function creditSummaryTx(tx: DbOrTx, key: string): Promise<CreditSummary> {
  const earn = await tx.execute<{ earned: number; pending: number }>(sql`
    SELECT coalesce(sum(CASE WHEN ${orders.status} = 'done' THEN (r->>'amount')::int END), 0)::int AS earned,
           coalesce(sum(CASE WHEN ${orders.status} NOT IN ('done', 'cancelled') THEN (r->>'amount')::int END), 0)::int AS pending
    FROM ${orders}, jsonb_array_elements(${orders.referrals}) AS r
    WHERE r->>'authorKey' = ${key}`);
  const spend = await tx.execute<{ spent: number }>(sql`
    SELECT coalesce(sum(${orders.creditUsed}), 0)::int AS spent FROM ${orders}
    WHERE ${orders.creditUsed} > 0 AND ${orders.status} <> 'cancelled' AND ${phoneKey} = ${key}`);
  const earned = Number(earn.rows[0]?.earned ?? 0);
  const spent = Number(spend.rows[0]?.spent ?? 0);
  return { balance: earned - spent, pending: Number(earn.rows[0]?.pending ?? 0), earned, spent };
}

export function creditSummary(key: string): Promise<CreditSummary> {
  return creditSummaryTx(db(), key);
}

/** ล็อกเลขลูกค้าระหว่าง transaction — สั่งซื้อพร้อมกันสองแท็บใช้เครดิตก้อนเดียวกันซ้ำไม่ได้ */
export async function lockCustomerTx(tx: DbOrTx, key: string): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${'credit:' + key}))`);
}

export interface CreditEntry {
  kind: 'earn' | 'spend';
  orderNo: string;
  status: OrderStatus;
  amount: number;
  at: string;
  /** earn: บทความที่ทำให้ได้ */
  articleTitle?: string;
  articleSlug?: string;
}

/** ประวัติเครดิต (หน้าเครดิตของลูกค้า) ใหม่สุดก่อน — ฝั่งได้ไม่บอกชื่อผู้ซื้อ บอกแค่บทความและสถานะออเดอร์ */
export async function creditHistory(key: string, limit = 50): Promise<CreditEntry[]> {
  const earn = await db().execute<{ order_no: string; status: OrderStatus; amount: number; at: Date; title: string | null; slug: string | null }>(sql`
    SELECT ${orders.orderNo} AS order_no, ${orders.status} AS status, (r->>'amount')::int AS amount, ${orders.createdAt} AS at, a.title, a.slug
    FROM ${orders}, jsonb_array_elements(${orders.referrals}) AS r
    LEFT JOIN ${articles} a ON a.id = r->>'articleId'
    WHERE r->>'authorKey' = ${key}
    ORDER BY ${orders.createdAt} DESC LIMIT ${limit}`);
  const spend = await db().execute<{ order_no: string; status: OrderStatus; amount: number; at: Date }>(sql`
    SELECT ${orders.orderNo} AS order_no, ${orders.status} AS status, ${orders.creditUsed} AS amount, ${orders.createdAt} AS at
    FROM ${orders} WHERE ${orders.creditUsed} > 0 AND ${phoneKey} = ${key}
    ORDER BY ${orders.createdAt} DESC LIMIT ${limit}`);
  const iso = (d: Date | string) => new Date(d).toISOString();
  return [
    ...earn.rows.map((r) => ({ kind: 'earn' as const, orderNo: r.order_no, status: r.status, amount: Number(r.amount), at: iso(r.at), articleTitle: r.title ?? undefined, articleSlug: r.slug ?? undefined })),
    ...spend.rows.map((r) => ({ kind: 'spend' as const, orderNo: r.order_no, status: r.status, amount: Number(r.amount), at: iso(r.at) })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}
