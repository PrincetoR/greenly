import 'server-only';
import { eq } from 'drizzle-orm';
import type { Category } from '@/lib/types';
import { db } from './client';
import { newId } from './ids';
import { fromCategory, toCategory } from './mappers';
import { categories } from './schema';

export async function listCategories(opts: { activeOnly?: boolean } = {}): Promise<Category[]> {
  const q = db().select().from(categories);
  const rows = opts.activeOnly ? await q.where(eq(categories.active, true)) : await q;
  // เรียงชื่อด้วย localeCompare('th') ใน JS — collation ภาษาไทยของ Postgres ขึ้นกับ locale ของเครื่อง DB
  return rows.map(toCategory).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'th'));
}

export async function findCategory(id: string): Promise<Category | undefined> {
  const [r] = await db().select().from(categories).where(eq(categories.id, id));
  return r && toCategory(r);
}

export async function findCategoryBySlug(slug: string): Promise<Category | undefined> {
  const [r] = await db().select().from(categories).where(eq(categories.slug, slug));
  return r && toCategory(r);
}

export async function createCategory(input: Omit<Category, 'id'>): Promise<Category> {
  const category: Category = { id: newId('c'), ...input };
  await db().insert(categories).values(fromCategory(category));
  return category;
}

export async function updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>): Promise<Category | undefined> {
  const [r] = await db().update(categories).set(patch).where(eq(categories.id, id)).returning();
  return r && toCategory(r);
}

export async function deleteCategory(id: string): Promise<void> {
  await db().delete(categories).where(eq(categories.id, id));
}
