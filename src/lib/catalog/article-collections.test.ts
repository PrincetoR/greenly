import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Article } from '@/lib/types';
import { ARTICLE_GROUP_SIZE, pickArticleGroup } from './article-collections';

const art = (id: string, day: number, extra: Partial<Article> = {}): Article => ({
  id,
  slug: id,
  title: id,
  excerpt: '',
  body: '',
  cover: null,
  author: '',
  categoryId: null,
  featured: false,
  views: 0,
  published: true,
  publishedAt: new Date(Date.UTC(2026, 11, day)).toISOString(),
  createdAt: '',
  updatedAt: '',
  ...extra,
});

test('แนะนำ = ติ๊กแนะนำทั้งหมด ใหม่สุดก่อน ไม่ตัดจำนวน', () => {
  const list = Array.from({ length: 8 }, (_, i) => art(`a${i}`, i + 1, { featured: true }));
  const got = pickArticleGroup('featured', [...list, art('x', 20)]);
  assert.equal(got.length, 8);
  assert.equal(got[0].id, 'a7');
});

test('ยอดนิยม = อ่านมากสุดก่อน · ยังไม่มีคนอ่านไม่นับ · เท่ากันใหม่กว่าก่อน · ตัดที่ ARTICLE_GROUP_SIZE', () => {
  const got = pickArticleGroup('popular', [art('zero', 9), art('low', 1, { views: 3 }), art('high', 2, { views: 50 }), art('tie-old', 3, { views: 3 }), art('tie-new', 4, { views: 3 })]);
  assert.deepEqual(
    got.map((a) => a.id),
    ['high', 'tie-new', 'tie-old', 'low'],
  );
  const many = Array.from({ length: 10 }, (_, i) => art(`m${i}`, i + 1, { views: i + 1 }));
  assert.equal(pickArticleGroup('popular', many).length, ARTICLE_GROUP_SIZE);
});

test('ใหม่ = ใหม่สุด ARTICLE_GROUP_SIZE บทความ ไม่แก้ลำดับของรายการเดิม', () => {
  const list = Array.from({ length: 9 }, (_, i) => art(`n${i}`, i + 1));
  const got = pickArticleGroup('new', list);
  assert.equal(got.length, ARTICLE_GROUP_SIZE);
  assert.equal(got[0].id, 'n8');
  assert.equal(list[0].id, 'n0');
});
