import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { adminHome } from '@/lib/auth/roles';

/** /admin ไม่มีหน้าของตัวเอง — ปกติ proxy เด้งไปก่อนถึงตรงนี้ (ดู `adminHome`) ไฟล์นี้กันไว้เผื่อ proxy ไม่ทำงาน */
export default async function AdminEntry() {
  const session = await requireSession();
  redirect(adminHome(session.role));
}
