import { requirePermission } from '@/lib/auth/session';
import { getTheme } from '@/lib/db/theme';
import { getSettings } from '@/lib/db/settings';
import { ThemeEditor } from '@/components/admin/theme-editor';

export const metadata = { title: 'สีเว็บไซต์' };

export default async function ThemePage() {
  await requirePermission('settings.manage');
  const [theme, settings] = await Promise.all([getTheme(), getSettings()]);
  return <ThemeEditor initial={theme} logo={settings.branding.logo} storeName={settings.storeName} />;
}
