import { requirePermission } from '@/lib/auth/session';
import { getTheme } from '@/lib/db/theme';
import { ThemeEditor } from '@/components/admin/theme-editor';

export const metadata = { title: 'สีเว็บไซต์' };

export default async function ThemePage() {
  await requirePermission('settings.manage');
  return <ThemeEditor initial={await getTheme()} />;
}
