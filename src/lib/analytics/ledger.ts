import type { Order, Payment } from '@/lib/types';
import { bangkokStart, bangkokYmd } from './periods';

/**
 * สมุดเงินเข้า-ออกของร้าน — สร้างจากรายการชำระออนไลน์ + ออเดอร์เก็บเงินปลายทาง ไม่มีตารางแยก (ตัวเลขจึงไม่หลุดจากต้นทาง)
 * นับเฉพาะเงินที่เกิดขึ้นจริง ณ เวลาที่เกิด: COD เข้าเมื่อเก็บได้ · คืนเงินออกตามวันที่คืน
 * ยังไม่มีต้นทุนสินค้า/ค่าขนส่ง เพราะระบบไม่ได้เก็บข้อมูลนั้น
 */
export type LedgerKind = 'online' | 'cod' | 'fee' | 'refund';

export const LEDGER_LABEL: Record<LedgerKind, string> = {
  online: 'ชำระออนไลน์',
  cod: 'เก็บเงินปลายทาง',
  fee: 'ค่าธรรมเนียมรับชำระ',
  refund: 'คืนเงินลูกค้า',
};

export const isMoneyIn = (kind: LedgerKind) => kind === 'online' || kind === 'cod';

export interface LedgerEntry {
  id: string;
  at: string;
  kind: LedgerKind;
  orderId: string;
  orderNo: string;
  customer: string;
  /** สตางค์ เป็นบวกเสมอ — ทิศทางดูจาก kind */
  amount: number;
}

export function buildLedger(payments: Payment[], orders: Order[]): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const p of payments) {
    const base = { orderId: p.orderId, orderNo: p.orderNo, customer: p.customer.name };
    // รายการที่คืนเงินแล้วก็เคยรับเงินเข้ามาก่อน — ต้องนับทั้งขาเข้าและขาออก
    if (p.status === 'succeeded' || p.status === 'refunded' || p.status === 'partially_refunded') {
      const at = p.paidAt ?? p.createdAt;
      out.push({ ...base, id: p.id, at, kind: 'online', amount: p.amount });
      if (p.fee > 0) out.push({ ...base, id: `${p.id}-fee`, at, kind: 'fee', amount: p.fee });
    }
    for (const r of p.refunds) out.push({ ...base, id: r.id, at: r.at, kind: 'refund', amount: r.amount });
  }
  for (const o of orders) {
    if (o.paymentMethod !== 'cod' || o.payment?.status !== 'succeeded') continue;
    out.push({ id: `${o.id}-cod`, at: o.payment.paidAt ?? o.updatedAt, kind: 'cod', orderId: o.id, orderNo: o.orderNo, customer: o.customer.name, amount: o.total });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

/** เงินปลายทางที่ยังไม่ถึงมือร้าน (ณ ตอนนี้ ไม่ขึ้นกับช่วงเวลาที่เลือก) */
export const codOutstanding = (orders: Order[]) =>
  orders.filter((o) => o.paymentMethod === 'cod' && o.status !== 'cancelled' && o.status !== 'returned' && o.payment?.status !== 'succeeded');

export function sumLedger(entries: LedgerEntry[]) {
  const byKind: Record<LedgerKind, number> = { online: 0, cod: 0, fee: 0, refund: 0 };
  for (const e of entries) byKind[e.kind] += e.amount;
  const moneyIn = byKind.online + byKind.cod;
  const moneyOut = byKind.fee + byKind.refund;
  return { byKind, moneyIn, moneyOut, net: moneyIn - moneyOut };
}

export const LEDGER_PERIODS = [
  { value: 'month', label: 'เดือนนี้' },
  { value: 'last', label: 'เดือนก่อน' },
  { value: 'year', label: 'ปีนี้' },
  { value: 'all', label: 'ทั้งหมด' },
] as const;
export type LedgerPeriod = (typeof LEDGER_PERIODS)[number]['value'];

export const parseLedgerPeriod = (value: unknown): LedgerPeriod => LEDGER_PERIODS.find((p) => p.value === value)?.value ?? 'month';

/** กรองตามเดือน/ปีปฏิทินเวลาไทย */
export function inLedgerPeriod(entries: LedgerEntry[], period: LedgerPeriod, now: Date): LedgerEntry[] {
  if (period === 'all') return entries;
  const { y, m } = bangkokYmd(now);
  const [start, end] =
    period === 'year'
      ? [bangkokStart(y, 1, 1), bangkokStart(y + 1, 1, 1)]
      : period === 'last'
        ? [bangkokStart(y, m - 1, 1), bangkokStart(y, m, 1)]
        : [bangkokStart(y, m, 1), bangkokStart(y, m + 1, 1)];
  return entries.filter((e) => {
    const t = new Date(e.at).getTime();
    return t >= start.getTime() && t < end.getTime();
  });
}
