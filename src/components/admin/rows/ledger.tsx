import 'server-only';
import Link from 'next/link';
import { listPayments } from '@/lib/db/payments';
import { listOrders } from '@/lib/db/orders';
import { formatBaht } from '@/lib/money';
import { formatDateTime } from '@/lib/datetime';
import { buildLedger, inLedgerPeriod, isMoneyIn, LEDGER_LABEL, parseLedgerPeriod, type LedgerEntry } from '@/lib/analytics/ledger';
import type { Order, Payment } from '@/lib/types';
import { Td } from '@/components/ui/table';
import { cn } from '@/lib/cn';

export type LedgerQuery = { view: 'all' | 'in' | 'out'; period: string };

/** รายการบัญชีตามมุมมอง/ช่วงเวลา — หน้าและ action โหลดชุดถัดไปใช้ตัวเดียวกัน */
export async function findLedger({ view, period }: LedgerQuery, data?: { payments: Payment[]; orders: Order[] }) {
  const { payments, orders } = data ?? { payments: await listPayments(), orders: await listOrders() };
  const entries = inLedgerPeriod(buildLedger(payments, orders), parseLedgerPeriod(period), new Date());
  const matched = view === 'all' ? entries : entries.filter((e) => isMoneyIn(e.kind) === (view === 'in'));
  return { entries, matched };
}

export function ledgerRows(rows: LedgerEntry[]) {
  return rows.map((e) => (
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
  ));
}
