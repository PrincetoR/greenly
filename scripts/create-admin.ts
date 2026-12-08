/**
 * สร้าง (หรือรีเซ็ตรหัส) บัญชีผู้ดูแลระบบ — ใช้ตอนเปิดร้านจริงครั้งแรก เพราะ production ไม่มีบัญชีสาธิต
 *   npm run admin:create -- <username> "<ชื่อที่แสดง>"
 * รหัสผ่านอ่านจาก env ADMIN_PASSWORD (ไม่รับทาง argument — กันค้างใน shell history) ยาวอย่างน้อย 10 ตัว
 *   ADMIN_PASSWORD='…' npm run admin:create -- owner "เจ้าของร้าน"
 */
import { eq, sql } from 'drizzle-orm';
import { hashPassword } from '../src/lib/auth/password';
import { closeDb, db } from '../src/lib/db/client';
import { newId } from '../src/lib/db/ids';
import { users } from '../src/lib/db/schema';

async function main() {
  const [username, name] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !/^[a-z0-9._-]{3,32}$/i.test(username)) throw new Error('ใช้: ADMIN_PASSWORD=… npm run admin:create -- <username> "<ชื่อ>"  (username 3–32 ตัว a-z 0-9 . _ -)');
  if (password.length < 10) throw new Error('ตั้ง ADMIN_PASSWORD อย่างน้อย 10 ตัว');
  const passwordHash = await hashPassword(password);
  const [existing] = await db().select().from(users).where(eq(sql`lower(${users.username})`, username.toLowerCase()));
  if (existing) {
    await db().update(users).set({ passwordHash, role: 'admin', active: true, ...(name ? { name } : {}) }).where(eq(users.id, existing.id));
    console.log(`อัปเดตบัญชี ${existing.username} เป็นผู้ดูแลระบบ + ตั้งรหัสใหม่แล้ว`);
    return;
  }
  await db().insert(users).values({ id: newId('u'), username, passwordHash, name: name || username, role: 'admin', active: true });
  console.log(`สร้างผู้ดูแลระบบ ${username} แล้ว`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
