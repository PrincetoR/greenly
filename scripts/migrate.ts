/**
 * ใช้ migration ใน drizzle/ กับ DATABASE_URL — idempotent (ทำเฉพาะที่ยังไม่เคยทำ บันทึกไว้ในตาราง drizzle.__drizzle_migrations)
 *   npm run db:migrate
 * Vercel รันให้เองก่อน build ทุกครั้ง (script `vercel-build` ใน package.json)
 */
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { closeDb, db } from '../src/lib/db/client';

async function main() {
  const t0 = Date.now();
  await migrate(db(), { migrationsFolder: 'drizzle' });
  console.log(`migrate: เรียบร้อย (${Date.now() - t0} ms)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
