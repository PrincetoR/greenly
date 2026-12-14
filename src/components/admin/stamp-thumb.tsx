import { stickerArt } from '@/lib/sticker-art';
import { STICKER_STYLES } from '@/lib/sticker-styles';
import type { ThemeColors } from '@/lib/theme';
import type { Stamp } from '@/lib/types';
import { StickerSvg } from '@/components/sticker-svg';

/**
 * รูปย่อสติกเกอร์ในรายการหลังบ้าน (ตารางสติกเกอร์ · การ์ดสติกเกอร์ในฟอร์มสินค้า) — `px` = กรอบสี่เหลี่ยม
 * แบบออกแบบในระบบวาด SVG ย่อตามด้านที่ยาวกว่า · ข้อความ {อันดับ} แสดงเป็นอันดับ 1
 */
export function StampThumb({ stamp, theme, px }: { stamp: Pick<Stamp, 'image' | 'design' | 'corner'>; theme: ThemeColors; px: number }) {
  if (!stamp.design) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={stamp.image} alt="" className="object-contain" style={{ maxWidth: px, maxHeight: px }} />;
  }
  const art = stickerArt(stamp.design, theme, 1);
  if (!art) return null;
  const { width, height } = STICKER_STYLES[art.style];
  return <StickerSvg art={art} corner={stamp.corner} style={width >= height ? { width: px, height: 'auto' } : { height: px, width: 'auto' }} />;
}
