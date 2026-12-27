import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findArticle, isVisible } from '@/lib/db/articles';
import { findProduct } from '@/lib/db/products';
import { customerKeysOf, myOrders } from '@/lib/customer';
import { writerProps } from '@/lib/customer-article-page';
import { ArticleWriter } from '@/components/shop/article-writer';
import { BackButton } from '@/components/shop/back-button';
import { Badge } from '@/components/ui/badge';

export const metadata = { title: 'แก้บทความ' };

/** แก้บทความของตัวเอง — เฉพาะเบอร์ที่เครื่องนี้พิสูจน์แล้ว · ส่งแก้ = รออนุมัติอีกครั้ง */
export default async function EditCustomerArticlePage({ params }: PageProps<'/account/articles/[id]'>) {
  const { id } = await params;
  const [article, orders] = await Promise.all([findArticle(id), myOrders()]);
  if (!article?.authorKey || !article.productId || !customerKeysOf(orders).includes(article.authorKey)) notFound();
  const product = await findProduct(article.productId);
  if (!product) notFound();
  const live = isVisible(article);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
      <BackButton fallback="/account" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl leading-10 font-bold">แก้บทความ</h1>
        <Badge tone={live ? 'ok' : 'warn'}>{live ? 'เผยแพร่แล้ว' : 'รออนุมัติ'}</Badge>
        {live && (
          <Link href={`/articles/${article.slug}`} className="text-sm text-aqua-deep hover:underline">
            ดูบนหน้าร้าน
          </Link>
        )}
      </div>
      <div className="cap mt-4 rounded-card border border-line bg-surface">
        <div className="p-5 sm:p-8">
          <ArticleWriter articleId={article.id} {...await writerProps(product, article)} />
        </div>
      </div>
    </div>
  );
}
