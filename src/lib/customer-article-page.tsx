import 'server-only';
import { findCategory } from '@/lib/db/categories';
import { getTheme } from '@/lib/db/theme';
import { coverToneFor, withoutProductMarkers } from '@/lib/customer-content';
import { articleBodyHtml } from '@/lib/article-body';
import { sanitizeRichText } from '@/lib/rich-text';
import type { Article, Product } from '@/lib/types';
import type { ArticleWriterProps } from '@/components/shop/article-writer';

/** props ของหน้าเขียน/แก้บทความลูกค้า (ใช้ร่วมกันสองหน้า) */
export async function writerProps(product: Product, article?: Article): Promise<Omit<ArticleWriterProps, 'orderId' | 'articleId'>> {
  const [category, theme] = await Promise.all([findCategory(product.categoryId), getTheme()]);
  return {
    product: { id: product.id, name: product.name, image: product.images[0] ?? null, category: category?.name ?? null },
    initial: {
      title: article?.title ?? '',
      body: article ? withoutProductMarkers(sanitizeRichText(articleBodyHtml(article.body))) : '',
      design: article?.coverDesign ?? { background: 'sea', headline: '', sub: '' },
      cover: article?.cover ?? null,
    },
    theme,
    tone: coverToneFor(category?.name),
  };
}
