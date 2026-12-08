import { defineConfig } from 'drizzle-kit';

// `npm run db:generate` อ่าน schema แล้วสร้างไฟล์ SQL ใน drizzle/ (ไม่ต้องต่อ DB) · migrate จริงใช้ scripts/migrate.ts
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
