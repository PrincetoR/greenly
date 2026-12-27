'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { uploadImage, type UploadResult } from '@/lib/actions/upload';
import { shrinkForUpload } from '@/lib/client-resize';
import type { ImageKind } from '@/lib/image-optimize';
import { ProductImage } from '@/components/product-image';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Trash2 } from 'lucide-react';

/**
 * อัปโหลดรูปหลายรูป — รูปแรกในลิสต์คือรูปปก
 * ส่งค่ากลับให้ฟอร์มผ่าน <input type="hidden" name="images"> หลายตัว
 */
export function ImageUploader({
  initial,
  max = 6,
  name = 'images',
  fit = 'cover',
  hint,
  onChange,
  kind = 'photo',
  upload = uploadImage,
  coverLabel = true,
}: {
  /** false = ไม่มีป้าย "รูปปก" บนรูปแรก (รูปรีวิว) */ coverLabel?: boolean;
  /** ตัวอัปโหลด — ค่าเริ่มต้นของหลังบ้าน (ต้องมีสิทธิ์) · ลูกค้าใช้ uploadCustomerImage (รีวิว) */ upload?: (fd: FormData) => Promise<UploadResult>;
  /** stamp = ย่อเล็กกว่าและคงพื้นโปร่ง (ดู lib/image-optimize) */ kind?: ImageKind;
  /** แทนข้อความใต้ช่อง (ฟอร์มที่อยากให้สั้น) — ReactNode ให้ขึ้นบรรทัดใหม่ได้ */ hint?: React.ReactNode;
  /** contain = โชว์รูปทั้งใบไม่ครอป (สติกเกอร์ โลโก้ยาว ๆ) */ fit?: 'cover' | 'contain';
  initial: string[];
  max?: number;
  /** ชื่อ field ใน FormData */ name?: string;
  /** แจ้งรายการรูปปัจจุบัน (ให้ฟอร์มแสดงตัวอย่างสด) */ onChange?: (images: string[]) => void;
}) {
  const [images, setImages] = useState(initial);
  useEffect(() => onChange?.(images), [images, onChange]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = max - images.length;
    const picked = Array.from(files).slice(0, Math.max(room, 0));
    if (picked.length < files.length) setError(`ใส่รูปได้สูงสุด ${max} รูป`);
    else setError(null);

    start(async () => {
      for (const file of picked) {
        const fd = new FormData();
        fd.set('file', await shrinkForUpload(file, kind));
        fd.set('kind', kind);
        // ย่อในเบราว์เซอร์ไม่ได้แล้วไฟล์เกินเพดาน server action = throw (ไม่ใช่ res.ok false) ต้องจับเอง ไม่งั้นหน้าพัง
        const res = await upload(fd).catch(() => ({ ok: false as const, error: 'อัปโหลดไม่สำเร็จ — ไฟล์อาจใหญ่เกินไป' }));
        if (res.ok) setImages((prev) => [...prev, res.path]);
        else setError(res.error);
      }
      if (inputRef.current) inputRef.current.value = '';
    });
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  return (
    <div>
      {images.map((src) => (
        <input key={src} type="hidden" name={name} value={src} />
      ))}

      <ul className={`grid gap-3 ${fit === 'contain' ? 'grid-cols-[repeat(auto-fill,8rem)]' : 'grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]'}`}>
        {images.map((src, i) => (
          <li key={src} className="group relative overflow-hidden rounded-lg border border-line">
            <ProductImage src={src} alt={`รูปที่ ${i + 1}`} fit={fit} className={fit === 'contain' ? 'w-full bg-surface-alt p-2' : undefined} />
            {i === 0 && max > 1 && coverLabel && <span className="absolute top-1 left-1 rounded-full bg-aqua px-2 py-0.5 text-[10px] font-bold text-white">รูปปก</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-ink/60 p-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <IconBtn label="เลื่อนไปซ้าย" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ChevronLeft className="size-4" aria-hidden />
              </IconBtn>
              <IconBtn label="ลบรูป" onClick={() => setImages((p) => p.filter((_, j) => j !== i))}>
                <Trash2 className="size-4" aria-hidden />
              </IconBtn>
              <IconBtn label="เลื่อนไปขวา" onClick={() => move(i, i + 1)} disabled={i === images.length - 1}>
                <ChevronRight className="size-4" aria-hidden />
              </IconBtn>
            </div>
          </li>
        ))}

        {images.length < max && (
          <li>
            <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line text-muted transition-colors hover:border-aqua hover:text-aqua-deep`}>
              <span aria-hidden>{pending ? <Loader2 className="size-7 animate-spin" /> : <ImagePlus className="size-7" />}</span>
              <span className="text-xs">{pending ? 'กำลังอัปโหลด' : 'เพิ่มรูป'}</span>
              <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="sr-only" disabled={pending} onChange={(e) => onFiles(e.target.files)} />
            </label>
          </li>
        )}
      </ul>

      <p className="mt-2 text-xs text-muted">{hint ?? <>JPG / PNG / WebP / GIF · รูปใหญ่ย่อให้อัตโนมัติ{max > 1 ? ` · สูงสุด ${max} รูป · รูปแรกจะเป็นรูปปก (ชี้ที่รูปเพื่อจัดลำดับ)` : ' · 1 รูป'}</>}</p>
      {error && (
        <p className="mt-1 text-xs text-danger-ink" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Button size="sm" variant="ghost" aria-label={label} onClick={onClick} disabled={disabled} className="h-7 px-2 text-white hover:bg-white/20">
      {children}
    </Button>
  );
}
