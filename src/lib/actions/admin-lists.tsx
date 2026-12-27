'use server';

import { z } from 'zod';
import { requirePermission } from '@/lib/auth/session';
import { sliceBatch, type AdminPage } from '@/lib/admin-batch';
import { findAdminOrders, orderCards, orderRows, type AdminOrderQuery } from '@/components/admin/rows/orders';
import { findAdminPayments, paymentRows, paymentsBackHref, type AdminPaymentQuery } from '@/components/admin/rows/payments';
import { findLedger, ledgerRows, type LedgerQuery } from '@/components/admin/rows/ledger';
import { findReviewsPage, reviewCards, reviewRows, type AdminReviewQuery } from '@/components/admin/rows/reviews';
import { findAdminProducts, productCards, productRowCtx, productRows, type AdminProductQuery } from '@/components/admin/rows/products';

/*
 * ชุดถัดไปของรายการหลังบ้านที่ทยอยโหลด (InfiniteList) — ตรวจสิทธิ์ทุกครั้งเหมือน action อื่น
 * เงื่อนไขกรองมาจากฟังก์ชันเดียวกับที่หน้าใช้ ช่วง offset จึงต่อกันพอดี
 */

const range = { offset: z.number().int().min(0).max(1_000_000), limit: z.number().int().min(1).max(500) };
const text = z.string().max(200);

export async function loadMoreAdminProducts(raw: AdminProductQuery & { offset: number; limit: number }): Promise<AdminPage> {
  await requirePermission('catalog.manage');
  const { offset, limit, ...query } = z.object({ q: text, categoryId: text, status: text, ...range }).parse(raw);
  const { products, categories, threshold } = await findAdminProducts(query);
  const slice = sliceBatch(products, offset, limit);
  const ctx = productRowCtx(categories, threshold);
  return { rows: productRows(slice, ctx), cards: productCards(slice, ctx), count: slice.length, total: products.length };
}

export async function loadMoreAdminOrders(raw: AdminOrderQuery & { offset: number; limit: number }): Promise<AdminPage> {
  await requirePermission('order.manage');
  const { offset, limit, ...query } = z.object({ status: text, q: text, ...range }).parse(raw);
  const { matched } = await findAdminOrders(query);
  const slice = sliceBatch(matched, offset, limit);
  return { rows: orderRows(slice), cards: orderCards(slice), count: slice.length, total: matched.length };
}

export async function loadMoreAdminPayments(raw: AdminPaymentQuery & { offset: number; limit: number }): Promise<AdminPage> {
  await requirePermission('payment.manage');
  const { offset, limit, ...query } = z.object({ status: text, q: text, ...range }).parse(raw);
  const matched = await findAdminPayments(query);
  const slice = sliceBatch(matched, offset, limit);
  return { rows: paymentRows(slice, paymentsBackHref(query)), count: slice.length, total: matched.length };
}

export async function loadMoreLedger(raw: LedgerQuery & { offset: number; limit: number }): Promise<AdminPage> {
  await requirePermission('payment.manage');
  const { offset, limit, ...query } = z.object({ view: z.enum(['all', 'in', 'out']), period: text, ...range }).parse(raw);
  const { matched } = await findLedger(query);
  const slice = sliceBatch(matched, offset, limit);
  return { rows: ledgerRows(slice), count: slice.length, total: matched.length };
}

export async function loadMoreAdminReviews(raw: AdminReviewQuery & { offset: number; limit: number }): Promise<AdminPage> {
  await requirePermission('article.manage');
  const { offset, limit, ...query } = z.object({ q: text, status: text, ...range }).parse(raw);
  const { rows, total } = await findReviewsPage(query, offset, limit);
  return { rows: reviewRows(rows), cards: reviewCards(rows), count: rows.length, total };
}
