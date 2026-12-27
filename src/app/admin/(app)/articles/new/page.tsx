import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { getTheme } from '@/lib/db/theme';
import { ArticleForm } from '@/components/admin/article-form';

export const metadata = { title: 'เพิ่มบทความ' };

export default async function NewArticlePage() {
  const session = await requirePermission('article.manage');
  return (
    <div>
      <h1 className="sr-only">เพิ่มบทความ</h1>
      {/* ผู้เขียนเริ่มต้น = ชื่อคนที่ล็อกอิน (แก้ได้) */}
      <ArticleForm defaultAuthor={session.user.name} categories={await listCategories()} theme={await getTheme()} coverProducts={[]} />
    </div>
  );
}
