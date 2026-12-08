import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';
import type { User } from '@/lib/types';
import { db } from './client';
import { newId } from './ids';
import { fromUser, patchDates, toUser } from './mappers';
import { users } from './schema';

export async function listUsers(): Promise<User[]> {
  return (await db().select().from(users).orderBy(asc(users.createdAt))).map(toUser);
}

export async function findUser(id: string): Promise<User | undefined> {
  const [r] = await db().select().from(users).where(eq(users.id, id));
  return r && toUser(r);
}

export async function findUserByUsername(username: string): Promise<User | undefined> {
  const [r] = await db()
    .select()
    .from(users)
    .where(eq(sql`lower(${users.username})`, username.trim().toLowerCase()));
  return r && toUser(r);
}

export async function createUser(input: Omit<User, 'id' | 'createdAt'>): Promise<User> {
  const user: User = { id: newId('u'), ...input, createdAt: new Date().toISOString() };
  await db().insert(users).values(fromUser(user));
  return user;
}

export async function updateUser(id: string, patch: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<User | undefined> {
  const [r] = await db().update(users).set(patchDates(patch, ['createdAt'])).where(eq(users.id, id)).returning();
  return r && toUser(r);
}
