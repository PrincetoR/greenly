import 'server-only';
import { desc, eq, sql } from 'drizzle-orm';
import type { Promotion } from '@/lib/types';
import { db } from './client';
import { newId, nowIso } from './ids';
import { fromPromotion, patchDates, toPromotion } from './mappers';
import { promotions } from './schema';

export async function listPromotions(): Promise<Promotion[]> {
  return (await db().select().from(promotions).orderBy(desc(promotions.createdAt))).map(toPromotion);
}

export async function findPromotion(id: string): Promise<Promotion | undefined> {
  const [r] = await db().select().from(promotions).where(eq(promotions.id, id));
  return r && toPromotion(r);
}

export async function findPromotionByCode(code: string): Promise<Promotion | undefined> {
  const [r] = await db()
    .select()
    .from(promotions)
    .where(sql`${promotions.type} = 'coupon' AND upper(${promotions.coupon}->>'code') = ${code.trim().toUpperCase()}`)
    .limit(1);
  return r && toPromotion(r);
}

export async function createPromotion(input: Omit<Promotion, 'id' | 'createdAt' | 'updatedAt'>): Promise<Promotion> {
  const now = nowIso();
  const promotion: Promotion = { id: newId('promo'), ...input, createdAt: now, updatedAt: now };
  await db().insert(promotions).values(fromPromotion(promotion));
  return promotion;
}

export async function updatePromotion(id: string, patch: Partial<Omit<Promotion, 'id' | 'createdAt'>>): Promise<Promotion | undefined> {
  const set = patchDates({ ...patch, updatedAt: nowIso() }, ['startsAt', 'endsAt', 'updatedAt']);
  const [r] = await db().update(promotions).set(set).where(eq(promotions.id, id)).returning();
  return r && toPromotion(r);
}

export async function deletePromotion(id: string): Promise<void> {
  await db().delete(promotions).where(eq(promotions.id, id));
}
