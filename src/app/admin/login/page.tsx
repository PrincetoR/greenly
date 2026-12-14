import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { adminHome, isStaffRole } from '@/lib/auth/roles';
import { getSettings } from '@/lib/db/settings';
import { LoginForm } from '@/components/admin/login-form';
import { isDemo } from '@/lib/env';
import { Leaf } from 'lucide-react';

export const metadata = { title: 'เข้าสู่ระบบหลังบ้าน' };

export default async function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  const session = await getSession();
  if (session) redirect(isStaffRole(session.role) ? adminHome(session.role) : '/account');
  const { next } = await searchParams;
  const { storeName } = await getSettings();

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-sea text-white" aria-hidden>
            <Leaf className="size-7" />
          </span>
          <h1 className="mt-2 text-2xl font-bold">{storeName}</h1>
          <p className="text-sm text-muted">ระบบหลังบ้าน</p>
        </div>
        <div className="cap mt-6 rounded-card bg-surface border border-line"><div className="p-6">
          <LoginForm next={typeof next === 'string' ? next : undefined} />
        </div></div>
        {/* รหัสบัญชีสาธิตโชว์เฉพาะโหมดสาธิต — production ต้องสร้างบัญชีจริงด้วย npm run admin:create */}
        {isDemo() && (
          <p className="mt-4 text-center text-xs text-muted">
            บัญชีสาธิต: admin / admin1234 · staff / staff1234 · customer / customer1234
          </p>
        )}
      </div>
    </main>
  );
}
