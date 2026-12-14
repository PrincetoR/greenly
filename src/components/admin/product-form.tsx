'use client';

import { categoryOptionIcon } from '@/components/category-option-icon';
import Link from 'next/link';
import { useActionState, useRef, useState, useTransition } from 'react';
import { deleteProduct, saveProduct } from '@/lib/actions/catalog';
import { TwoStepDelete } from '@/components/ui/two-step-delete';
import { satangToInput } from '@/lib/money';
import { type FormState } from '@/lib/validation/common';
import type { Category, Product, Stamp } from '@/lib/types';
import { STAMP_CORNERS } from '@/lib/stamps';
import type { ThemeColors } from '@/lib/theme';
import { StampThumb } from '@/components/admin/stamp-thumb';
import { Button, buttonStyles } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { Card, CardHeader } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Loader2, RefreshCw } from 'lucide-react';
import { syncGiffarine } from '@/lib/actions/giffarine';
import { RichTextEditor } from './rich-text-editor';
import { ImageUploader } from './image-uploader';

export function ProductForm({ product, categories, stamps, theme }: { product?: Product; categories: Category[]; stamps: Stamp[]; theme: ThemeColors }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const [name, setName] = useState(product?.name ?? '');
  const [stampQ, setStampQ] = useState('');
  const skuRef = useRef<HTMLInputElement>(null);
  /** ผลซิงก์ล่าสุด — base = state ของฟอร์มตอนซิงก์: ถ้ากดบันทึกแล้ว validation ไม่ผ่าน (state ใหม่) ค่าที่ส่งไปล่าสุดชนะค่าที่ซิงก์ */
  const [synced, setSynced] = useState<{ n: number; base: FormState; price: string; description: string; howToUse: string; details: string; images: string[] | null } | null>(null);
  const [syncMsg, setSyncMsg] = useState<{ tone: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  const [syncing, startSync] = useTransition();
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const fresh = synced && synced.base === state ? synced : null;
  // ช่องที่ซิงก์เติมให้เป็นแบบ uncontrolled — เปลี่ยน key ให้ mount ใหม่พร้อม defaultValue ใหม่
  const syncKey = synced?.n ?? 0;

  const onSync = () => {
    const code = skuRef.current?.value ?? '';
    setSyncMsg(null);
    startSync(async () => {
      const r = await syncGiffarine(code);
      if (!r.ok) {
        setSyncMsg({ tone: 'error', text: r.error });
        return;
      }
      setName(r.name);
      // คัดลอกรูปไม่ได้สักรูป = คงรูปเดิมไว้ ไม่ล้างทิ้ง
      setSynced((prev) => ({ n: (prev?.n ?? 0) + 1, base: state, price: r.price, description: r.description, howToUse: r.howToUse, details: r.details, images: r.images.length ? r.images : null }));
      setSyncMsg(r.warning ? { tone: 'warn', text: `ดึงข้อมูลแล้ว แต่${r.warning}` } : { tone: 'ok', text: 'ดึงข้อมูลจาก Giffarine แล้ว ตรวจความถูกต้องแล้วกดบันทึก' });
    });
  };

  return (
    <form action={action} className="grid gap-3 lg:grid-cols-[1fr_320px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="flex flex-col gap-3">
        <Card>
          <CardHeader title="ข้อมูลสินค้า" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {/* รหัสมาก่อนชื่อ + ปุ่มซิงก์ดึงชื่อ ราคา รูป คำอธิบาย รายละเอียด จาก giffarine.com ตามรหัส (พี่ต่อ 2026-12-10) — ไม่บันทึกเอง ผู้ใช้ตรวจแล้วกดบันทึก */}
            <Field label="รหัส" htmlFor="sku" error={errors.sku} required className="sm:col-span-2">
              <div className="flex gap-2">
                <input ref={skuRef} id="sku" name="sku" defaultValue={v.sku ?? product?.sku ?? ''} aria-invalid={Boolean(errors.sku)} required className="min-w-0 flex-1" />
                <Button type="button" variant="secondary" className="h-auto! shrink-0" onClick={onSync} disabled={syncing}>
                  {syncing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
                  ซิงก์
                </Button>
              </div>
              <p role="status" className={`text-sm empty:hidden ${syncMsg?.tone === 'error' ? 'text-danger-ink' : syncMsg?.tone === 'warn' ? 'text-warn' : 'text-ok-ink'}`}>
                {syncing ? <span className="text-muted">กำลังดึงข้อมูลจาก Giffarine…</span> : syncMsg?.text}
              </p>
            </Field>
            <Field label="ชื่อสินค้า" htmlFor="name" error={errors.name} required className="sm:col-span-2">
              <input
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(errors.name)}
                required
              />
            </Field>
            <Field label="คำอธิบาย" htmlFor="description" error={errors.description} className="sm:col-span-2">
              <textarea key={syncKey} id="description" name="description" rows={5} defaultValue={fresh ? fresh.description : (v.description ?? product?.description ?? '')} />
            </Field>
            <Field label="รายละเอียด" htmlFor="details" error={errors.details} className="sm:col-span-2">
              <RichTextEditor key={syncKey} id="details" name="details" placeholder="รายละเอียดสินค้า" initial={fresh ? fresh.details : (v.details ?? product?.details ?? '')} />
            </Field>
            <Field label="วิธีใช้" htmlFor="howToUse" error={errors.howToUse} className="sm:col-span-2">
              <textarea key={syncKey} id="howToUse" name="howToUse" rows={4} defaultValue={fresh ? fresh.howToUse : (v.howToUse ?? product?.howToUse ?? '')} />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="รูปสินค้า" description="รูปแรกจะแสดงเป็นรูปปกบนหน้าร้าน" />
          <div className="p-5">
            <ImageUploader key={syncKey} initial={fresh?.images ?? product?.images ?? []} />
            {errors.images && <p className="mt-2 text-xs text-danger-ink">{errors.images}</p>}
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <Card>
          <CardHeader title="ราคาและสต็อก" />
          <div className="grid gap-4 p-5">
            <Field label="ราคา (บาท)" htmlFor="price" error={errors.price} required>
              <input
                key={syncKey}
                id="price"
                name="price"
                inputMode="decimal"
                defaultValue={fresh?.price || (v.price ?? (product ? satangToInput(product.price) : ''))}
                placeholder="0.00"
                aria-invalid={Boolean(errors.price)}
                required
              />
            </Field>
            <Field label="จำนวนคงเหลือ" htmlFor="stock" error={errors.stock} required>
              <input id="stock" name="stock" type="number" min={0} defaultValue={v.stock ?? product?.stock ?? 0} aria-invalid={Boolean(errors.stock)} required />
            </Field>
            <Field label="หมวดหมู่" htmlFor="categoryId" error={errors.categoryId} required>
              <Select id="categoryId" name="categoryId" defaultValue={v.categoryId ?? product?.categoryId ?? ''} aria-invalid={Boolean(errors.categoryId)} placeholder="เลือกหมวดหมู่" options={categories.map((c) => ({ value: c.id, label: c.name, icon: categoryOptionIcon(c.icon) }))} />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="สติกเกอร์" />
          <div className="flex flex-col gap-3 p-5 text-sm">
            {stamps.length === 0 && <p className="text-muted">ยังไม่มีสติกเกอร์ที่เปิดใช้งาน — เพิ่มหรือเปิดได้ที่เมนู สติกเกอร์</p>}
            {/* ตราเยอะ: ช่องค้นหา (เกิน 6) + รายการเลื่อนในกรอบสูงคงที่ ไม่ดันการ์ดอื่นลงไป · แถวที่ถูกกรองซ่อนด้วย hidden ซึ่งช่องที่ติ๊กไว้ยังถูกส่งกับฟอร์มตามปกติ */}
            {stamps.length > 6 && <input type="search" value={stampQ} onChange={(e) => setStampQ(e.target.value)} placeholder="ค้นหาสติกเกอร์" aria-label="ค้นหาสติกเกอร์" className="h-10" />}
            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto py-0.5 pr-1">
              {stamps.map((s) => (
                <label key={s.id} hidden={Boolean(stampQ.trim()) && !s.name.toLowerCase().includes(stampQ.trim().toLowerCase())} className={`flex items-center gap-3 ${s.applyAll ? 'opacity-70' : ''}`}>
                  {/* ตราที่ใช้กับทุกสินค้า: ติ๊กไว้แก้ไม่ได้ (checkbox ที่ disabled ไม่ถูกส่งกับฟอร์ม — ฝั่ง server ก็ไม่เก็บตราพวกนี้ผูกรายสินค้า) */}
                  <input type="checkbox" name="stampIds" value={s.id} defaultChecked={s.applyAll || product?.stampIds.includes(s.id)} disabled={s.applyAll} className="size-4 shrink-0" />
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface-alt" aria-hidden>
                    <StampThumb stamp={s} theme={theme} px={28} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.name}</span>
                    <span className="block text-xs text-muted">
                      {STAMP_CORNERS.find((c) => c.value === s.corner)?.label}
                      {s.applyAll ? ' · ใช้กับทุกสินค้า (แก้ในหน้านี้ไม่ได้)' : s.groups.categoryIds.length + s.groups.collections.length ? ' · ผูกกับหมวด/กลุ่มสินค้าด้วย' : ''}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="การแสดงผล" />
          <div className="flex flex-col gap-3 p-5 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={state.values ? v.active === 'on' : (product?.active ?? true)} className="size-4" />
              เปิดขาย (แสดงบนหน้าร้าน)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="featured" defaultChecked={state.values ? v.featured === 'on' : (product?.featured ?? false)} className="size-4" />
              สินค้าแนะนำ (ขึ้นหน้าแรก)
            </label>
          </div>
        </Card>

        {state.message && <Alert tone="danger">{state.message}</Alert>}

        <div className="flex gap-2">
          <Button type="submit" size="lg" disabled={pending} className="flex-1">
            {pending ? 'กำลังบันทึก…' : product ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
          </Button>
          <Link href="/admin/products" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
            ยกเลิก
          </Link>
        </div>
        {product && (
          <TwoStepDelete formAction={deleteProduct} formNoValidate>
            ลบสินค้า
          </TwoStepDelete>
        )}
      </div>
    </form>
  );
}
