'use client';

import { useActionState, useState } from 'react';
import { placeOrder, type CheckoutState } from '@/lib/actions/checkout';
import { formatBaht } from '@/lib/money';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/cn';

type PaymentValue = 'beam' | 'cod';

/**
 * ฟอร์มสั่งซื้อ — วิธีชำระ: ชำระออนไลน์ (เบื้องหลังเป็น Beam — เลือกช่องทางย่อยที่หน้าชำระเงินหลังกดยืนยัน ไม่โชว์แบรนด์ให้ลูกค้า) · เก็บเงินปลายทาง
 * beam = รายชื่อช่องทางที่เปิดรับตอนนี้ (null = ปิด Beam) · cod = เปิดรับ COD ไหม
 */
export function CheckoutForm({ total, gifts, beam, cod }: { total: number; gifts: number; beam: string[] | null; cod: boolean }) {
  const PAYMENTS: { value: PaymentValue; title: string; desc: string }[] = [
    ...(beam ? [{ value: 'beam' as const, title: 'ชำระออนไลน์', desc: beam.join(' · ') || 'ไม่มีช่องทางที่รองรับยอดนี้' }] : []),
    ...(cod ? [{ value: 'cod' as const, title: 'เก็บเงินปลายทาง', desc: 'ชำระเงินสดกับพนักงานส่งของ' }] : []),
  ];
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const [payment, setPayment] = useState<PaymentValue>(PAYMENTS[0]?.value ?? 'cod');
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  // ถ้า server บอกว่ายอดเปลี่ยน ให้ส่งยอดใหม่กลับไปในการยืนยันครั้งถัดไป
  const expectedTotal = state.newTotal ?? total;
  const expectedGifts = state.newGifts ?? gifts;

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="expectedTotal" value={expectedTotal} />
      <input type="hidden" name="expectedGifts" value={expectedGifts} />

      {state.message && (
        <Alert tone={state.newTotal !== undefined ? 'warn' : 'danger'}>
          <p>{state.message}</p>
          {state.warnings && state.warnings.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {state.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      <section className="cap rounded-card bg-surface border border-line"><div className="p-5">
        <h2 className="font-semibold">ข้อมูลผู้รับ</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="ชื่อ-นามสกุล" htmlFor="name" error={errors.name} required>
            <input id="name" name="name" defaultValue={v.name} autoComplete="name" required aria-invalid={Boolean(errors.name)} />
          </Field>
          <Field label="เบอร์โทร" htmlFor="phone" error={errors.phone} required hint="ใช้ตรวจสิทธิ์โปรโมชันต่อลูกค้า">
            <input id="phone" name="phone" defaultValue={v.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" required aria-invalid={Boolean(errors.phone)} />
          </Field>
          <Field label="อีเมล" htmlFor="email" error={errors.email} className="sm:col-span-2">
            <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} />
          </Field>
          <Field label="ที่อยู่จัดส่ง" htmlFor="address" error={errors.address} required className="sm:col-span-2">
            <textarea id="address" name="address" defaultValue={v.address} rows={3} autoComplete="street-address" required aria-invalid={Boolean(errors.address)} />
          </Field>
        </div>
      </div></section>

      <section className="cap rounded-card bg-surface border border-line"><div className="p-5">
        <h2 className="font-semibold">วิธีชำระเงิน</h2>
        {/* ค่าที่ส่งจริงอยู่ใน hidden (React รีเซ็ตฟอร์มหลัง action → radio หลุด แต่ hidden ไม่โดนรีเซ็ต) · ref ซิงก์ radio ให้ตรง state ทุกครั้ง */}
        <input type="hidden" name="paymentMethod" value={payment} />
        <div role="radiogroup" className="mt-4 grid gap-3 sm:grid-cols-2">
          {PAYMENTS.map((p) => {
            const on = payment === p.value;
            return (
              <label key={p.value} className={cn('flex cursor-pointer gap-3 rounded-lg p-3 ring-1 transition-colors', on ? 'bg-brand-soft ring-2 ring-aqua' : 'ring-line hover:bg-surface-alt')}>
                <input
                  type="radio"
                  name="paymentChoice"
                  value={p.value}
                  checked={on}
                  ref={(el) => {
                    if (el) el.checked = on;
                  }}
                  onChange={() => setPayment(p.value)}
                  className="mt-1"
                />
                <span>
                  <span className="block font-medium">{p.title}</span>
                  <span className="block text-xs text-muted">{p.desc}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.paymentMethod && <p className="mt-2 text-xs text-danger-ink">{errors.paymentMethod}</p>}
        <Field label="หมายเหตุถึงร้าน" htmlFor="note" className="mt-4">
          <textarea id="note" name="note" defaultValue={v.note} rows={2} placeholder="เช่น ฝากไว้ที่ป้อมยาม" />
        </Field>
      </div></section>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? 'กำลังสั่งซื้อ…' : state.newTotal !== undefined ? `ยืนยันสั่งซื้อ ${formatBaht(state.newTotal)}` : `ยืนยันสั่งซื้อ ${formatBaht(total)}`}
      </Button>
      <p className="text-center text-xs text-muted">{payment === 'beam' ? 'กดยืนยันแล้วจะไปหน้าเลือกวิธีชำระเงิน (ระบบสาธิต — ไม่มีการตัดเงินจริง)' : 'นี่คือระบบสาธิต — ไม่มีการตัดเงินจริง'}</p>
    </form>
  );
}
