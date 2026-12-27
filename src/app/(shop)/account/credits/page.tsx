import Link from 'next/link';
import { notFound } from 'next/navigation';
import { customerKeysOf, myOrders } from '@/lib/customer';
import { creditHistory, creditSummary, type CreditEntry } from '@/lib/db/credits';
import { getSettings } from '@/lib/db/settings';
import { formatBaht } from '@/lib/money';
import { formatDate } from '@/lib/datetime';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { BackButton } from '@/components/shop/back-button';

export const metadata = { title: 'เครดิตของฉัน' };

/** สถานะของแต่ละรายการ — ได้เครดิตเมื่อออเดอร์สำเร็จ · ยกเลิก = ไม่ได้/คืนเครดิตที่ใช้ */
function entryStatus(e: CreditEntry): { label: string; tone: BadgeTone } {
  if (e.kind === 'earn') {
    if (e.status === 'done') return { label: 'ได้รับแล้ว', tone: 'ok' };
    if (e.status === 'cancelled' || e.status === 'returned') return { label: 'ไม่ได้รับ', tone: 'neutral' };
    return { label: 'รอรับ', tone: 'warn' };
  }
  return e.status === 'cancelled' ? { label: 'คืนเครดิตแล้ว', tone: 'neutral' } : { label: 'ใช้แล้ว', tone: 'brand' };
}

/** เครดิตของทุกเบอร์ที่เครื่องนี้ใช้สั่งซื้อ — ได้จากบทความที่คนอื่นซื้อตาม ใช้ลดตอนชำระเงิน */
export default async function CreditsPage() {
  const keys = customerKeysOf(await myOrders());
  if (!keys.length) notFound();
  const [summaries, histories, settings] = await Promise.all([Promise.all(keys.map(creditSummary)), Promise.all(keys.map((k) => creditHistory(k))), getSettings()]);
  const total = summaries.reduce((a, c) => ({ balance: a.balance + c.balance, pending: a.pending + c.pending }), { balance: 0, pending: 0 });
  const entries = histories.flat().sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
      <BackButton fallback="/account" />
      <h1 className="mt-3 text-2xl leading-10 font-bold">เครดิตของฉัน</h1>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="cap rounded-card border border-line bg-surface">
          <div className="p-4">
            <span className="block text-xs text-muted">ใช้ได้</span>
            <span className="block text-2xl font-bold" data-credit-balance>{formatBaht(total.balance)}</span>
          </div>
        </div>
        <div className="cap rounded-card border border-line bg-surface">
          <div className="p-4">
            <span className="block text-xs text-muted">รอรับ (ออเดอร์ยังไม่สำเร็จ)</span>
            <span className="block text-2xl font-bold text-muted">{formatBaht(total.pending)}</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">
        {settings.credit.articleRate > 0
          ? `เขียนบทความเกี่ยวกับสินค้าที่ซื้อ เมื่อมีคนซื้อสินค้าผ่านบทความของคุณ รับเครดิต ${settings.credit.articleRate}% ของราคาสินค้า ใช้ลดราคาตอนชำระเงินครั้งถัดไป`
          : 'ใช้เครดิตลดราคาได้ตอนชำระเงิน'}
      </p>

      <Card className="mt-4">
        <CardHeader title="ประวัติเครดิต" />
        {entries.length === 0 ? (
          <div className="p-5">
            <EmptyState title="ยังไม่มีรายการ" description="เขียนบทความจากหน้าโปรไฟล์ แล้วรอคนซื้อตาม" />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((e, i) => {
              const st = entryStatus(e);
              return (
                <li key={`${e.kind}-${e.orderNo}-${i}`} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate leading-6">
                      {e.kind === 'earn' ? (
                        e.articleSlug ? (
                          <>มีคนซื้อผ่าน <Link href={`/articles/${e.articleSlug}`} className="hover:text-aqua-deep">{e.articleTitle}</Link></>
                        ) : (
                          'มีคนซื้อผ่านบทความของคุณ'
                        )
                      ) : (
                        // ฝั่งใช้เป็นออเดอร์ของเราเอง เปิดดูได้ · ฝั่งได้ไม่บอกเลขออเดอร์ของคนอื่น
                        <>ใช้ลดคำสั่งซื้อ <Link href={`/order/${e.orderNo}`} className="hover:text-aqua-deep">{e.orderNo}</Link></>
                      )}
                    </p>
                    <p className="text-xs text-muted">{formatDate(e.at)}</p>
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <span className={`w-24 shrink-0 text-right font-semibold tabular-nums ${e.kind === 'earn' ? 'text-ok-ink' : ''}`}>
                    {e.kind === 'earn' ? '+' : '−'}
                    {formatBaht(e.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
