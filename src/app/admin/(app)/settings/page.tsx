import { requirePermission } from '@/lib/auth/session';
import { getSettings } from '@/lib/db/settings';
import { SettingsForm } from '@/components/admin/settings-form';

export const metadata = { title: 'ตั้งค่าร้าน' };

export default async function SettingsPage() {
  await requirePermission('settings.manage');
  const settings = await getSettings();
  return (
    <div>
      <h1 className="sr-only">ตั้งค่าร้าน</h1>
      <SettingsForm settings={settings} />
    </div>
  );
}
