'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Bold, Heading, ImagePlus, Italic, List, Loader2, RemoveFormatting, ShoppingBag, Underline } from 'lucide-react';
import { uploadImage, type UploadResult } from '@/lib/actions/upload';
import { shrinkForUpload } from '@/lib/client-resize';
import { richTextIsEmpty } from '@/lib/rich-text';
import { cn } from '@/lib/cn';
import { sizedImageUrl } from '@/lib/image-url';
import type { ArticleProductHit } from '@/lib/actions/articles';

/** สีให้เลือกเร็ว — โทนเดียวกับเว็บ (ตัวอักษร · แดงตัวอักษร · teal · aqua-deep · ฟ้า Giffarine · ส้ม · ม่วง) */
const COLORS = ['#1d3b41', '#c2304e', '#0d747c', '#4aaeb3', '#5c88da', '#d97706', '#7c3aed'];

type Mark = 'bold' | 'italic' | 'underline';
const MARKS: { cmd: Mark; label: string; icon: typeof Bold }[] = [
  { cmd: 'bold', label: 'ตัวหนา', icon: Bold },
  { cmd: 'italic', label: 'ตัวเอียง', icon: Italic },
  { cmd: 'underline', label: 'ขีดเส้นใต้', icon: Underline },
];

/** สถานะปุ่มตามตำแหน่งเคอร์เซอร์ — formatBlock คืนชื่อแท็กของบล็อก (Chrome "h2" · บางเบราว์เซอร์ "<h2>") */
function readActive() {
  return {
    bold: document.queryCommandState('bold'),
    italic: document.queryCommandState('italic'),
    underline: document.queryCommandState('underline'),
    h2: /h2/i.test(document.queryCommandValue('formatBlock')),
    ul: document.queryCommandState('insertUnorderedList'),
  };
}

/**
 * ตัวแก้ไขรายละเอียดสินค้า: ตัวหนา · ตัวเอียง · ขีดเส้นใต้ · สี · รูป (พี่ต่อ 2026-12-10) — contenteditable + execCommand ไม่เพิ่ม dependency
 * React ไม่ถือ DOM ข้างใน (ไม่มี children) ใส่ HTML เริ่มต้นครั้งเดียวตอน mount · อยากเปลี่ยนเนื้อหาจากข้างนอก (ซิงก์) ให้เปลี่ยน key
 * ส่งค่าด้วย hidden input · server กรองด้วย sanitizeRichText อีกชั้นเสมอ — ตัวแก้ไขนี้ไม่ใช่ด่านความปลอดภัย
 */
export function RichTextEditor({
  name,
  initial,
  placeholder,
  id,
  productSearch,
  upload = uploadImage,
}: {
  /** ตัวอัปโหลดรูปในเนื้อหา — ค่าเริ่มต้นของหลังบ้าน · บทความลูกค้าใช้ uploadCustomerImage */
  upload?: (fd: FormData) => Promise<UploadResult>;
  name: string;
  initial: string;
  placeholder?: string;
  id?: string;
  /** มี = ปุ่ม "อ้างอิงสินค้า" (ตัวแก้ไขบทความ — พี่ต่อ 2026-12-14) · รายละเอียดสินค้าไม่ส่ง */
  productSearch?: (q: string) => Promise<ArticleProductHit[]>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [html, setHtml] = useState(initial);
  const [active, setActive] = useState<Record<Mark | 'h2' | 'ul', boolean>>({ bold: false, italic: false, underline: false, h2: false, ul: false });
  const [palette, setPalette] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    if (ref.current) {
      ref.current.innerHTML = initial;
      lockProducts(ref.current);
    }
    // ใส่ครั้งเดียวตอน mount — ผู้เรียกเปลี่ยน key เมื่ออยากรีเซ็ตเนื้อหา
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // จำตำแหน่งเคอร์เซอร์ในตัวแก้ไข — กดปุ่มสี/เลือกไฟล์แล้วโฟกัสหลุด ต้องคืนก่อนสั่งคำสั่ง
  useEffect(() => {
    const onSel = () => {
      const sel = document.getSelection();
      const el = ref.current;
      if (!sel || !sel.rangeCount || !el || !el.contains(sel.anchorNode)) return;
      range.current = sel.getRangeAt(0).cloneRange();
      setActive(readActive());
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  useEffect(() => {
    if (!palette && !picker) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key !== 'Escape' : (e.target as HTMLElement).closest('[data-palette], [data-picker]')) return;
      setPalette(false);
      setPicker(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [palette, picker]);

  const sync = () => {
    setHtml(ref.current?.innerHTML ?? '');
    setActive(readActive());
  };

  const run = (cmd: string, value?: string) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = document.getSelection();
    if (range.current && sel) {
      sel.removeAllRanges();
      sel.addRange(range.current);
    }
    // สีเป็น <span style="color"> (ไม่ใช่ <font>) แต่ตัวหนา/เอียง/ขีดเส้นใต้เป็น <b>/<i>/<u> — ถ้าเปิด styleWithCSS ตลอดจะได้ span style แทน
    // (ตัวกรองแปลงกลับให้ได้ แต่แท็กตรง ๆ ทำให้ปุ่มกดซ้ำเพื่อเอาออกได้แน่นอนกว่า) · Enter ขึ้นย่อหน้าเป็น <p>
    document.execCommand('styleWithCSS', false, String(cmd === 'foreColor'));
    document.execCommand('defaultParagraphSeparator', false, 'p');
    document.execCommand(cmd, false, value);
    sync();
  };

  const onImage = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    startUpload(async () => {
      const fd = new FormData();
      fd.set('file', await shrinkForUpload(file, 'photo'));
      const res = await upload(fd).catch(() => ({ ok: false as const, error: 'อัปโหลดไม่สำเร็จ — ไฟล์อาจใหญ่เกินไป' }));
      if (res.ok) run('insertImage', res.path);
      else setError(res.error);
      if (fileRef.current) fileRef.current.value = '';
    });
  };

  /**
   * แทรกตัวอ้างอิงสินค้า "ถัดจากบล็อกที่เคอร์เซอร์อยู่" ระดับบนสุดของตัวแก้ไขเสมอ (หน้าร้านแตกบล็อกระดับบนสุด — lib/article-blocks.ts)
   * เคอร์เซอร์อยู่ที่หัวข้อ = การ์ดเริ่มระดับเดียวกับย่อหน้าแรกของหัวข้อนั้น · ไม่มีเคอร์เซอร์ = ต่อท้ายเนื้อหา
   */
  const insertProduct = (hit: ArticleProductHit) => {
    const el = ref.current;
    if (!el) return;
    const chip = document.createElement('div');
    chip.dataset.product = hit.id;
    chip.dataset.name = hit.name;
    chip.contentEditable = 'false';
    const r = range.current;
    let block: Node | null = r?.startContainer ?? null;
    while (block && block.parentNode !== el) block = block.parentNode;
    // เคอร์เซอร์อยู่ต้นบรรทัด = วางเหนือบรรทัดนั้น (ทางเดียวที่ใส่สินค้าเป็นบรรทัดแรกของเนื้อหาได้ → หน้าร้านลอยระดับหัวข้อ)
    let atStart = false;
    if (r && block && r.collapsed && block.textContent?.trim()) {
      const before = document.createRange();
      before.setStart(block, 0);
      before.setEnd(r.startContainer, r.startOffset);
      atStart = before.toString() === '' && !before.cloneContents().querySelector('img');
    }
    if (block) el.insertBefore(chip, atStart ? block : block.nextSibling);
    else el.appendChild(chip);
    // การ์ดเป็นบล็อกสุดท้าย = เว้นย่อหน้าว่างไว้ให้พิมพ์ต่อได้
    if (!chip.nextSibling) {
      const p = document.createElement('p');
      p.appendChild(document.createElement('br'));
      el.appendChild(p);
    }
    setPicker(false);
    sync();
  };

  const tool = 'flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-alt hover:text-ink';

  return (
    <div className="rounded-lg border border-line bg-surface focus-within:border-aqua">
      <div role="toolbar" aria-label="จัดรูปแบบรายละเอียด" className="flex flex-wrap items-center gap-0.5 border-b border-line px-1.5 py-1">
        {MARKS.map(({ cmd, label, icon: Icon }) => (
          <button
            key={cmd}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={active[cmd]}
            // mousedown + preventDefault = ไม่ดึงโฟกัสออกจากข้อความที่เลือกไว้
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(cmd)}
            className={cn(tool, active[cmd] && 'bg-brand-soft text-ink')}
          >
            <Icon className="size-4" strokeWidth={cmd === 'bold' ? 2.5 : 2} aria-hidden />
          </button>
        ))}
        {/* หัวข้อย่อย + รายการแบบจุด — ทั้งบทความและรายละเอียดสินค้า (พี่ต่อ 2026-12-13) */}
        <>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            {/* หัวข้อย่อยกดซ้ำ = กลับเป็นย่อหน้า (formatBlock ไม่ toggle เอง) */}
            <button type="button" aria-label="หัวข้อย่อย" title="หัวข้อย่อย" aria-pressed={active.h2} onMouseDown={(e) => e.preventDefault()} onClick={() => run('formatBlock', active.h2 ? 'p' : 'h2')} className={cn(tool, active.h2 && 'bg-brand-soft text-ink')}>
              <Heading className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label="รายการแบบจุด" title="รายการแบบจุด" aria-pressed={active.ul} onMouseDown={(e) => e.preventDefault()} onClick={() => run('insertUnorderedList')} className={cn(tool, active.ul && 'bg-brand-soft text-ink')}>
              <List className="size-4" aria-hidden />
            </button>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        </>
        <span className="relative" data-palette>
          <button type="button" aria-label="สีตัวอักษร" title="สีตัวอักษร" aria-expanded={palette} onMouseDown={(e) => e.preventDefault()} onClick={() => setPalette((v) => !v)} className={cn(tool, palette && 'bg-surface-alt text-ink')}>
            {/* วาดเองจากเส้นของ lucide Baseline เพื่อให้เส้นใต้ตัว A เป็นสีแดงหัวใจ ส่วนตัว A ยังเป็นสีปุ่ม */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
              <path d="m6 16 6-12 6 12" />
              <path d="M8 12h8" />
              <path d="M4 20h16" className="stroke-danger" />
            </svg>
          </button>
          {palette && (
            <span className="absolute top-full left-0 z-30 mt-1 flex items-center gap-1.5 rounded-lg border border-line bg-surface p-2 shadow-lg">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`สี ${c}`}
                  title={c}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    run('foreColor', c);
                    setPalette(false);
                  }}
                  className="size-6 rounded-full border border-line"
                  style={{ background: c }}
                />
              ))}
              {/* สีอื่น: ตัวเลือกสีของระบบ — โฟกัสหลุดแต่เราจำตำแหน่งไว้แล้ว */}
              <label title="สีอื่น" className="relative size-6 cursor-pointer overflow-hidden rounded-full border border-line bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]">
                <span className="sr-only">สีอื่น</span>
                <input
                  type="color"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(e) => {
                    run('foreColor', e.target.value);
                    setPalette(false);
                  }}
                />
              </label>
            </span>
          )}
        </span>
        <button type="button" aria-label="ใส่รูป" title="ใส่รูป" disabled={uploading} onMouseDown={(e) => e.preventDefault()} onClick={() => fileRef.current?.click()} className={tool}>
          {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
        </button>
        {productSearch && <ProductPicker open={picker} onToggle={() => setPicker((v) => !v)} search={productSearch} onPick={insertProduct} className={tool} />}
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" tabIndex={-1} onChange={(e) => onImage(e.target.files?.[0])} />
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        <button type="button" aria-label="ล้างรูปแบบ" title="ล้างรูปแบบ" onMouseDown={(e) => e.preventDefault()} onClick={() => run('removeFormat')} className={tool}>
          <RemoveFormatting className="size-4" aria-hidden />
        </button>
      </div>
      <div
        ref={ref}
        id={id}
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        data-empty={richTextIsEmpty(html) || undefined}
        onInput={sync}
        onBlur={sync}
        // ปุ่ม × ของตัวอ้างอิงสินค้า (::after ชิดขวา) — กล่อง contenteditable=false จึงจับคลิกเองตามตำแหน่ง
        onClick={(e) => {
          const chip = (e.target as HTMLElement).closest<HTMLElement>('[data-product]');
          if (!chip || e.clientX < chip.getBoundingClientRect().right - 36) return;
          chip.remove();
          sync();
        }}
        // วางข้อความเป็นตัวอักษรล้วน — วางจากเว็บ/Word จะลากสไตล์และแท็กแปลก ๆ มาด้วย
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        className="rich-text rich-editor min-h-40 px-3 py-2 outline-none"
      />
      <input type="hidden" name={name} value={html} />
      {error && (
        <p role="alert" className="border-t border-line px-3 py-1.5 text-sm text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** กล่องตัวอ้างอิงสินค้าแก้ไม่ได้ (ลบทั้งกล่องด้วย × หรือ Backspace) — HTML จาก DB ไม่มี contenteditable ต้องใส่ใหม่ทุกครั้งที่โหลด */
function lockProducts(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-product]').forEach((n) => {
    n.contentEditable = 'false';
    n.replaceChildren();
  });
}

/** ปุ่ม + ป๊อปอัปค้นสินค้า (ชื่อ/รหัส) — กดแถวไหนแทรกตัวนั้น · Enter = แถวแรก */
function ProductPicker({ open, onToggle, search, onPick, className }: { open: boolean; onToggle: () => void; search: (q: string) => Promise<ArticleProductHit[]>; onPick: (hit: ArticleProductHit) => void; className: string }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<ArticleProductHit[] | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    const t = setTimeout(() => {
      search(q)
        .then((r) => live && setHits(r))
        .catch(() => live && setHits([]));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [open, q, search]);
  return (
    <span className="relative" data-picker>
      <button type="button" aria-label="อ้างอิงสินค้า" title="อ้างอิงสินค้า (วางถัดจากบรรทัดที่เคอร์เซอร์อยู่)" aria-expanded={open} onMouseDown={(e) => e.preventDefault()} onClick={onToggle} className={cn(className, open && 'bg-surface-alt text-ink')}>
        <ShoppingBag className="size-4" aria-hidden />
      </button>
      {open && (
        <span className="absolute top-full left-0 z-30 mt-1 flex w-80 flex-col rounded-lg border border-line bg-surface p-2 shadow-lg">
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (hits?.[0]) onPick(hits[0]);
              }
            }}
            placeholder="ค้นหาชื่อหรือรหัสสินค้า"
            aria-label="ค้นหาสินค้าที่จะอ้างอิง"
            className="h-10"
          />
          <span role="listbox" aria-label="สินค้า" className="mt-2 flex max-h-72 flex-col overflow-y-auto">
            {hits === null ? (
              <span className="flex items-center gap-2 px-2 py-3 text-sm text-muted">
                <Loader2 className="size-4 animate-spin" aria-hidden /> กำลังค้นหา
              </span>
            ) : hits.length === 0 ? (
              <span className="px-2 py-3 text-sm text-muted">ไม่พบสินค้า</span>
            ) : (
              hits.map((h) => (
                <button key={h.id} type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(h)} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-surface-alt">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {h.image ? <img src={sizedImageUrl(h.image, 'thumb')} alt="" className="size-10 shrink-0 rounded-md border border-line bg-surface object-contain" /> : <span className="size-10 shrink-0 rounded-md bg-surface-alt" />}
                  <span className="min-w-0">
                    <span className="block truncate text-sm leading-6">{h.name}</span>
                    <span className="block truncate text-xs text-muted">{h.sku}</span>
                  </span>
                </button>
              ))
            )}
          </span>
        </span>
      )}
    </span>
  );
}
