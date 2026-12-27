import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { findArticle } from '@/lib/db/articles';
import { ArticleForm } from '@/components/admin/article-form';

export const metadata = { title: 'แก้ไขบทความ' };

export default async function EditArticlePage({ params }: PageProps<'/admin/articles/[id]'>) {
  const session = await requirePermission('article.manage');
  const { id } = await params;
  const article = await findArticle(id);
  if (!article) notFound();

  return (
    <div>
      <h1 className="sr-only">แก้ไขบทความ</h1>
      <ArticleForm article={article} defaultAuthor={session.user.name} categories={await listCategories()} />
    </div>
  );
}
