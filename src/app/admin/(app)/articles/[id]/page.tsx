import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { listCategories } from '@/lib/db/categories';
import { getTheme } from '@/lib/db/theme';
import { findArticle } from '@/lib/db/articles';
import { findProductsByIds } from '@/lib/db/products';
import type { Article } from '@/lib/types';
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
      <ArticleForm article={article} defaultAuthor={session.user.name} categories={await listCategories()} theme={await getTheme()} coverProducts={await coverProductsOf(article)} />
    </div>
  );
}

/** สินค้าบนปกที่เลือกไว้ (ตามลำดับเดิม · ถูกลบไปแล้ว = ตัดออก) · บทความลูกค้า = สินค้าที่ซื้อ */
async function coverProductsOf(article: Article) {
  const ids = article.coverDesign?.products ?? (article.productId ? [article.productId] : []);
  if (!ids.length) return [];
  const found = await findProductsByIds(ids);
  return ids.flatMap((id) => {
    const p = found.find((x) => x.id === id);
    return p ? [{ id: p.id, name: p.name, image: p.images[0] ?? null }] : [];
  });
}
