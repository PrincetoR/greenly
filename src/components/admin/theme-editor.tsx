'use client';

import { useActionState, useState } from 'react';
import { Check, Heart, RotateCcw, ShoppingCart, Star, Truck } from 'lucide-react';
import { updateTheme } from '@/lib/actions/theme';
import { contrast, DEFAULT_THEME, MEDIA_COLOR_TOKENS, normalizeHex, SITE_MEDIA, pairBackground, resolveTheme, THEME_GROUPS, THEME_TOKENS, themeStyle, type ThemeColors, type ThemeKey } from '@/lib/theme';
import type { FormState } from '@/lib/validation/common';
import { cn } from '@/lib/cn';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';

/**
 * ตัวแก้ธีมสี — ช่องทั้งหมดเป็น controlled (ส่งค่าผ่าน name) จึงไม่หลุดตอน React รีเซ็ตฟอร์มหลัง action
 * พรีวิวทับตัวแปรเฉพาะกล่องตัวอย่าง ทั้งเว็บยังเป็นสีเดิมจนกดบันทึก
 */
export function ThemeEditor({ initial }: { initial: ThemeColors }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateTheme, {});
  // ข้อความที่กำลังพิมพ์ (อาจยังไม่ครบ 6 หลัก) แยกจากสีที่ใช้แสดงผล
  const [text, setText] = useState<Record<ThemeKey, string>>(() => resolveTheme(initial));
  const colors = Object.fromEntries(THEME_TOKENS.map((t) => [t.key, normalizeHex(text[t.key]) ?? DEFAULT_THEME[t.key]])) as Record<ThemeKey, string>;
  const errors = state.errors ?? {};
  const changed = THEME_TOKENS.filter((t) => colors[t.key] !== t.value).length;

  const set = (key: ThemeKey, value: string) => setText((s) => ({ ...s, [key]: value }));

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <h1 className="sr-only">สีเว็บไซต์</h1>
      <div className="flex min-w-0 flex-col gap-3">
        {state.ok && <Alert tone="ok">{state.message}</Alert>}
        {state.errors && <Alert tone="danger">มีรหัสสีที่ไม่ถูกต้อง ตรวจช่องที่ขึ้นสีแดง</Alert>}
        {THEME_GROUPS.map((g) => (
          <Card key={g.id}>
            <CardHeader title={g.title} description={g.id === 'media' ? 'พาสเทลสว่างเท่าสีหลัก ใช้ในเมนูออกแบบ (สติ๊กเกอร์/โฆษณา) — ใต้ชื่อสีคือหมวดสินค้าที่ควรใช้สีนั้น' : undefined} />
            {g.id === 'media' && (
              <div aria-label="ตัวอย่างสีสื่อโฆษณาคู่กับสีหลัก" role="img" className="mx-4 mt-4 mb-1 flex h-9 overflow-hidden rounded-card border border-line sm:mx-5">
                {SITE_MEDIA.map(({ key, label }) => (
                  <span key={key} className="flex-1" style={{ backgroundColor: colors[key] }} title={`${label} ${colors[key]}`} />
                ))}
                {MEDIA_COLOR_TOKENS.map(({ key, label }) => (
                  <span key={key} className="flex-1" style={{ backgroundColor: colors[key] }} title={`${label} ${colors[key]}`} />
                ))}
              </div>
            )}
            <ul className="divide-y divide-line">
              {/* ชมพู/ฟ้าของเว็บก็เป็นสีสื่อโฆษณา (แบบสติกเกอร์ 12.12) — แสดงหมวดที่ใช้ แต่แก้สีที่กลุ่มของมันเอง */}
              {g.id === 'media' && SITE_MEDIA.map(({ key, label, use }) => (
                <li key={key} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="size-10 shrink-0 rounded-full border border-line" style={{ background: colors[key] }} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{label}</p>
                    <p className="text-xs text-muted">{use}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">แก้ที่กลุ่ม{key === 'danger' ? 'สีแดง' : 'สีหลัก'}</span>
                </li>
              ))}
              {THEME_TOKENS.filter((t) => t.group === g.id).map((t) => {
                const value = colors[t.key];
                const pair = 'pair' in t ? t.pair : null;
                const ratio = pair ? contrast(value, pairBackground(pair.on, colors)) : null;
                return (
                  <li key={t.key} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    {/* ช่องเลือกสีของเบราว์เซอร์ซ่อนอยู่ใต้วงสี — กดวงสีแล้วเปิดตัวเลือก */}
                    <label className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-full border border-line" style={{ background: value }} title={`เลือก${t.label}`}>
                      <input type="color" value={value} onChange={(e) => set(t.key, e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`เลือก${t.label}`} />
                    </label>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{t.label}</p>
                      <p className="text-xs text-muted">{t.use}</p>
                      {/* ป้ายอยู่ใต้คำอธิบาย — วางข้างชื่อแล้วจอมือถือบีบชื่อจนแตกบรรทัด */}
                      {pair && ratio !== null && ratio < 4.5 && (
                        <Badge tone="warn" className="mt-1" title={`${pair.label} ความต่าง ${ratio.toFixed(1)}:1 — ตัวอักษรควร 4.5:1 ขึ้นไป`}>
                          อ่านยาก {ratio.toFixed(1)}:1
                        </Badge>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <input
                        name={t.key}
                        value={text[t.key]}
                        onChange={(e) => set(t.key, e.target.value)}
                        onBlur={() => normalizeHex(text[t.key]) && set(t.key, normalizeHex(text[t.key])!)}
                        aria-label={`รหัส${t.label}`}
                        aria-invalid={!normalizeHex(text[t.key]) || !!errors[t.key] || undefined}
                        spellCheck={false}
                        maxLength={7}
                        className="h-10! w-24 px-2! text-center uppercase tabular-nums sm:w-28"
                      />
                      {/* จองที่ไว้เสมอ แถวจะไม่ขยับตอนปุ่มโผล่ */}
                      <button
                        type="button"
                        onClick={() => set(t.key, t.value)}
                        className={cn('flex size-8 items-center justify-center rounded-card text-muted hover:text-ink', value === t.value && 'invisible')}
                        title={`คืนค่าเดิม ${t.value.toUpperCase()}`}
                        aria-label={`คืนค่าเดิมของ${t.label}`}
                      >
                        <RotateCcw className="size-4" aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:sticky lg:top-[calc(81px+var(--bar-h))]">
        <ThemePreview colors={colors} />
        <Card><div className="flex flex-col gap-2 p-4">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? 'กำลังบันทึก…' : 'บันทึกสีเว็บไซต์'}
          </Button>
          <Button variant="ghost" disabled={changed === 0} onClick={() => setText({ ...DEFAULT_THEME })}>
            <RotateCcw className="size-4" aria-hidden />
            คืนค่าเริ่มต้นทั้งหมด
          </Button>
          <p className="text-center text-xs text-muted">{changed ? `เปลี่ยนจากค่าเริ่มต้น ${changed} สี · กดบันทึกแล้วมีผลทั้งเว็บ` : 'ใช้สีเริ่มต้นทั้งหมด'}</p>
        </div></Card>
      </div>
    </form>
  );
}

/** หน้าร้านย่อส่วน — ใช้ class จริงของเว็บ สีจึงตรงกับที่ลูกค้าจะเห็น */
function ThemePreview({ colors }: { colors: Record<ThemeKey, string> }) {
  return (
    <div aria-label="ตัวอย่างธีมสี" role="img" style={themeStyle(colors)} className="overflow-hidden rounded-card border border-line bg-page text-ink select-none">
      <div className="flex items-center justify-between bg-sea-bar px-3 py-0.5 text-[10px] font-medium text-white">
        <span className="flex items-center gap-1">
          ส่งตรงถึงบ้าน <Truck className="size-3" aria-hidden />
        </span>
        <span className="flex items-center gap-1">
          <Heart className="size-3" aria-hidden /> รายการโปรด
        </span>
      </div>
      <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2">
        <span className="text-lg font-bold tracking-tight text-brand">
          LO<span className="text-logo-accent">GO</span>
        </span>
        <span className="relative text-xs font-medium">
          สินค้า
          <span className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-aqua" />
        </span>
        <span className="text-xs font-medium">โปรโมชัน</span>
        <ShoppingCart className="ml-auto size-4" aria-hidden />
      </div>

      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold">สินค้าแนะนำ</span>
          <span className="text-xs text-aqua-deep">ดูทั้งหมด</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div key={i} className={cn('flex flex-col rounded-card border bg-surface p-1.5', i ? 'border-line' : 'card-hover border-brand')}>
              <div className="relative aspect-[4/3] rounded-card bg-surface-alt">
                {i === 0 && <span className="absolute top-1 right-1 rounded-full bg-accent-soft px-1.5 text-[9px] font-semibold text-accent">-20%</span>}
              </div>
              <p className="mt-1 truncate text-[11px] font-medium">{i ? 'ชาเขียวมัทฉะ' : 'วิตามินซี'}</p>
              <div className="mt-0.5 flex items-center gap-1">
                <span className="flex-1 leading-tight">
                  {i === 0 && <span className="block text-[9px] text-muted line-through">฿290</span>}
                  <span className="text-[11px] font-semibold">{i ? '฿180' : '฿232'}</span>
                </span>
                <span className={cn('flex size-6 items-center justify-center rounded-full border', i ? 'border-muted/35 text-muted/45' : 'border-danger/50 bg-danger-soft text-danger')}>
                  <Heart className="size-3" fill={i ? 'none' : 'currentColor'} aria-hidden />
                </span>
                <span className="flex size-6 items-center justify-center rounded-full bg-aqua text-white">
                  <ShoppingCart className="size-3" aria-hidden />
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="ok">เปิดขาย</Badge>
          <Badge tone="danger">ปิดขาย</Badge>
          <Badge tone="warn">รอแพ็ค</Badge>
          <Badge tone="info">ส่งแล้ว</Badge>
          <span className="ml-auto flex text-star">
            {[0, 1, 2, 3, 4].map((s) => (
              <Star key={s} className="size-3" fill={s < 4 ? 'currentColor' : 'none'} aria-hidden />
            ))}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-card border border-ok bg-ok-soft px-2 py-1 text-[11px] font-medium text-ok-ink">
          <Check className="size-3" aria-hidden /> ใส่ตะกร้าแล้ว
        </div>
        <div className="rounded-card border border-danger/50 bg-danger-soft px-2 py-1 text-[11px] font-medium text-danger-ink">รหัสผ่านไม่ถูกต้อง</div>
        <div className="flex gap-1.5">
          <span className="flex h-7 flex-1 items-center justify-center rounded-card bg-aqua text-[11px] font-semibold text-white">ไปชำระเงิน</span>
          <span className="flex h-7 items-center rounded-card border border-line bg-surface px-2 text-[11px] text-muted">ค้นหาสินค้า</span>
        </div>
      </div>
    </div>
  );
}
