import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Order, Payment } from '@/lib/types';
import { buildLedger, codOutstanding, inLedgerPeriod, sumLedger } from './ledger';

const pay = (over: Partial<Payment>): Payment =>
  ({ id: 'p1', orderId: 'o1', orderNo: 'OD-1', customer: { name: 'ก', phone: '0' }, amount: 10_000, fee: 200, status: 'succeeded', refunds: [], paidAt: '2026-12-02T03:00:00.000Z', createdAt: '2026-12-02T03:00:00.000Z', ...over }) as Payment;
const cod = (id: string, status: string, paid: boolean): Order =>
  ({ id, orderNo: id, paymentMethod: 'cod', status, total: 5_000, customer: { name: 'ข' }, updatedAt: '2026-12-03T00:00:00.000Z', payment: { status: paid ? 'succeeded' : 'pending', paidAt: paid ? '2026-12-03T00:00:00.000Z' : null } }) as unknown as Order;

test('รายการคืนเงินแล้วนับทั้งเงินเข้าและเงินออก · รายการที่ไม่สำเร็จไม่นับ', () => {
  const ledger = buildLedger(
    [pay({ status: 'refunded', refunds: [{ id: 'r1', amount: 10_000, reason: '', at: '2026-12-05T00:00:00.000Z', by: 'x' }] }), pay({ id: 'p2', status: 'failed' })],
    [cod('c1', 'done', true), cod('c2', 'shipped', false), cod('c3', 'cancelled', false)],
  );
  assert.deepEqual(sumLedger(ledger), { byKind: { online: 10_000, cod: 5_000, fee: 200, refund: 10_000 }, moneyIn: 15_000, moneyOut: 10_200, net: 4_800 });
  assert.equal(ledger[0].kind, 'refund');
});

test('COD รอเก็บ ไม่รวมออเดอร์ที่ยกเลิกหรือตีกลับ', () => {
  const rows = codOutstanding([cod('a', 'shipped', false), cod('b', 'cancelled', false), cod('c', 'returned', false), cod('d', 'done', true)]);
  assert.deepEqual(rows.map((o) => o.id), ['a']);
});

test('ช่วงเดือนตัดตามเที่ยงคืนเวลาไทย', () => {
  // 30 พ.ย. 17:00 UTC = 1 ธ.ค. 00:00 เวลาไทย
  const ledger = buildLedger([pay({ id: 'dec', fee: 0, paidAt: '2026-11-30T17:00:00.000Z' }), pay({ id: 'nov', fee: 0, paidAt: '2026-11-30T16:59:59.000Z' })], []);
  const now = new Date('2026-12-08T05:00:00.000Z');
  assert.deepEqual(inLedgerPeriod(ledger, 'month', now).map((e) => e.id), ['dec']);
  assert.deepEqual(inLedgerPeriod(ledger, 'last', now).map((e) => e.id), ['nov']);
});
