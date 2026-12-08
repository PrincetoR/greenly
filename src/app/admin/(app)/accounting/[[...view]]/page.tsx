import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePermission } from '@/lib/auth/session';
import { listPayments } from '@/lib/db/payments';
import { listOrders } from '@/lib/db/orders';
import { formatBaht } from '@/lib/money';
import { formatDateTime } from '@/lib/datetime';
import { buildLedger, codOutstanding, inLedgerPeriod, isMoneyIn, LEDGER_LABEL, LEDGER_PERIODS, parseLedgerPeriod, sumLedger, type LedgerEntry } from '@/lib/analytics/ledger';
import { Card, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { cn } from '@/lib/cn';

export const metadata = { title: 'บัญชี' };

const VIEWS = { all: { label: 'ภาพรวม', path: '' }, in: { label: 'เงินเข้า', path: '/in' }, out: { label: 'เงินออก', path: '/out' } } as const;
const PAGE_SIZE = 50;

const chip = (active: boolean) => cn('rounded-full border px-3 py-1.5 text-sm font-medium transition-colors', active ? 'border-aqua bg-sea text-white' : 'border-line bg-surface hover:bg-surface-alt');

/** บัญชี = เงินเข้า-ออกของร้าน · /in /out คือรายการเฉพาะขา (แผงข้างใน AdminShell) */
export default async function AccountingPage({ params, searchParams }: PageProps<'/admin/accounting/[[...view]]'>) {
  await requirePermission('payment.manage');
  const { view: segments = [] } = await params;
  const view = segments.length === 0 ? 'all' : segments.length === 1 && (segments[0] === 'in' || segments[0] === 'out') ? segments[0] : null;
  if (!view) notFound();
  const sp = await searchParams;
  const period = parseLedgerPeriod(sp.period);

  const [payments, orders] = await Promise.all([listPayments(), listOrders()]);
  const entries = inLedgerPeriod(buildLedger(payments, orders), period, new Date());
  const sum = sumLedger(entries);
  const waiting = codOutstanding(orders);
  const matched = view === 'all' ? entries : entries.filter((e) => isMoneyIn(e.kind) === (view === 'in'));
  const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1));
  const rows = view === 'all' ? matched.slice(0, 10) : matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const href = (v: keyof typeof VIEWS, over: { period?: string; page?: number } = {}) => {
    const q = new URLSearchParams();
    const p = over.period ?? period;
    if (p !== 'month') q.set('period', p);
    if (over.page && over.page > 1) q.set('page', String(over.page));
    return `/admin/accounting${VIEWS[v].path}${q.size ? `?${q}` : ''}`;
  };
  const periodLabel = LEDGER_PERIODS.find((p) => p.value === period)!.label;

  return (
    <div>
      <h1 className="sr-only">บัญชี · {VIEWS[view].label}</h1>
      <div className={`flex flex-wrap items-center gap-2 ${STICKY_BAR}`}>
        <nav aria-label="ช่วงเวลา" className="flex flex-wrap gap-2">
          {LEDGER_PERIODS.map((p) => (
            <Link key={p.value} href={href(view, { period: p.value })} aria-current={p.value === period ? 'true' : undefined} className={chip(p.value === period)}>
              {p.label}
            </Link>
          ))}
        </nav>
        {/* มือถือไม่มีแผงข้าง — สลับเงินเข้า/ออกจากชิปชุดนี้ */}
        <nav aria-label="มุมมองบัญชี" className="flex basis-full gap-2 md:hidden">
          {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => (
            <Link key={v} href={href(v)} aria-current={v === view ? 'page' : undefined} className={chip(v === view)}>
              {VIEWS[v].label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        {view === 'all' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="เงินเข้า" value={formatBaht(sum.moneyIn)} sub={periodLabel} tone="in" />
            <Kpi label="เงินออก" value={formatBaht(sum.moneyOut)} sub={periodLabel} tone="out" />
            <Kpi label="คงเหลือสุทธิ" value={formatBaht(sum.net)} sub="เงินเข้า − เงินออก" />
            <Kpi label="รอเก็บปลายทาง" value={formatBaht(waiting.reduce((s, o) => s + o.total, 0))} sub={`${waiting.length.toLocaleString('th-TH')} ออเดอร์ ณ ตอนนี้`} />
          </div>
        )}

        <div className={cn('grid gap-3', view === 'all' ? 'lg:grid-cols-2' : '')}>
          {view !== 'out' && <Breakdown title="เงินเข้า" total={sum.moneyIn} parts={[['online', sum.byKind.online], ['cod', sum.byKind.cod]]} />}
          {view !== 'in' && <Breakdown title="เงินออก" total={sum.moneyOut} parts={[['fee', sum.byKind.fee], ['refund', sum.byKind.refund]]} />}
        </div>

        {rows.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">ยังไม่มีรายการในช่วง{periodLabel}</Card>
        ) : (
          <Ledger rows={rows} />
        )}

        {view === 'all' && matched.length > rows.length && (
          <p className="text-sm text-muted">
            แสดง 10 รายการล่าสุดจาก {matched.length.toLocaleString('th-TH')} · ดูครบที่{' '}
            <Link href={href('in')} className="font-medium text-aqua-deep">เงินเข้า</Link> และ{' '}
            <Link href={href('out')} className="font-medium text-aqua-deep">เงินออก</Link>
          </p>
        )}
        {view !== 'all' && pages > 1 && (
          <nav aria-label="หน้ารายการ" className="flex items-center justify-between text-sm">
            <span className="text-muted">
              {matched.length.toLocaleString('th-TH')} รายการ · หน้า {page}/{pages}
            </span>
            <span className="flex gap-2">
              {page > 1 && <Link href={href(view, { page: page - 1 })} className={chip(false)}>ก่อนหน้า</Link>}
              {page < pages && <Link href={href(view, { page: page + 1 })} className={chip(false)}>ถัดไป</Link>}
            </span>
          </nav>
        )}

        <p className="text-xs text-muted">
          เงินจากการชำระออนไลน์ Beam โอนเข้าบัญชีธนาคารของร้านตามรอบ ระบบนี้ยังไม่ได้เก็บประวัติการโอน · ยอดยังไม่หักต้นทุนสินค้าและค่าขนส่ง · ค่าธรรมเนียมคิดจากอัตราตัวอย่าง
        </p>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: 'in' | 'out' }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={cn('mt-1 text-2xl font-bold tabular-nums', tone === 'in' && 'text-ok-ink', tone === 'out' && 'text-danger-ink')}>{value}</p>
      <p className="mt-1 text-xs text-muted">{sub}</p>
    </Card>
  );
}

function Breakdown({ title, total, parts }: { title: string; total: number; parts: [LedgerEntry['kind'], number][] }) {
  return (
    <Card>
      <CardHeader title={title} description={`รวม ${formatBaht(total)}`} />
      <ul className="flex flex-col gap-4 p-5">
        {parts.map(([kind, amount]) => (
          <li key={kind}>
            <p className="flex justify-between gap-3 text-sm">
              <span className="font-medium">{LEDGER_LABEL[kind]}</span>
              <span className="font-semibold tabular-nums">{formatBaht(amount)}</span>
            </p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
              <div className="h-full rounded-full bg-aqua" style={{ width: `${total ? (amount / total) * 100 : 0}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Ledger({ rows }: { rows: LedgerEntry[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>วันเวลา</Th>
          <Th>รายการ</Th>
          <Th className="hidden sm:table-cell">คำสั่งซื้อ</Th>
          <Th className="text-right">จำนวนเงิน</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((e) => (
          <tr key={e.id}>
            <Td className="text-muted">{formatDateTime(e.at)}</Td>
            <Td>
              <span className="font-medium">{LEDGER_LABEL[e.kind]}</span>
              <span className="block text-xs text-muted">{e.customer}</span>
            </Td>
            <Td className="hidden sm:table-cell">
              <Link href={`/admin/orders/${e.orderId}`} className="font-medium hover:text-aqua-deep">
                {e.orderNo}
              </Link>
            </Td>
            <Td className={cn('text-right font-semibold whitespace-nowrap tabular-nums', isMoneyIn(e.kind) ? 'text-ok-ink' : 'text-danger-ink')}>
              {isMoneyIn(e.kind) ? '+' : '−'}
              {formatBaht(e.amount)}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
