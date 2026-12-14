import { formatBaht } from './money';
import { sanitizeRichText } from './rich-text';
import { cornerSides, STICKER_STYLES, type StickerStyle } from './sticker-styles';
import { MEDIA_COLOR_TOKENS, mediaTone, resolveTheme, type MediaKey, type MediaTone, type ThemeColors } from './theme';
import type { Product, StampCorner } from './types';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function detailText(html: string): string {
  return sanitizeRichText(html)
    .replace(/<br>|<\/(p|div|li|h2)>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, key: string) => {
      if (!key.startsWith('#')) return ENTITIES[key.toLowerCase()] ?? entity;
      const codePoint = Number(key.replace(/^#x/i, '0x').replace(/^#/, ''));
      return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
    })
    .trim();
}

/** รายการสีสื่อโฆษณาพร้อมหมวดที่ใช้ — ให้ AI หยิบสีตามหมวดสินค้า */
function mediaList(colors: ReturnType<typeof resolveTheme>): string[] {
  return MEDIA_COLOR_TOKENS.map(({ key, label, use }) => `- ${label} ${colors[key]}: ${use}`);
}

export function buildDesignThemePrompt(theme: ThemeColors): string {
  const colors = resolveTheme(theme);
  return [
    'บริบทสีของหน้าร้าน',
    `สีหลัก: ${colors['aqua-splash']}`,
    `สีพื้นหน้าเว็บ: ${colors.bg}`,
    `สีพื้นการ์ดสินค้า: ${colors.surface}`,
    `สีข้อความ: ${colors.ink}`,
    'สีสื่อโฆษณาของร้าน (พาสเทลสว่าง เลือกสีตามหมวดสินค้าที่เขียนไว้):',
    ...mediaList(colors),
    'ใช้สีเหล่านี้เป็นหลัก ภาพรวมสว่าง สบายตา ไม่ใช้สีเข้มจัดเป็นพื้นก้อนใหญ่',
    'ให้ภาพดูกลมกลืนเมื่ออยู่ข้างการ์ดสินค้า เลือกความเข้มของสีและสีตัวอักษรให้ข้อความยังอ่านได้ชัดเมื่อย่อภาพ',
  ].join('\n');
}

/**
 * โทนของสติกเกอร์ = สีสื่อโฆษณาตัวหนึ่ง (ค่าเริ่มต้นชมพูซากุระ แบบ 12.12) — ทุกโทนคู่กับฟ้าอควา
 * ยกเว้นฟ้าอควาเองคู่กับชมพูซากุระ (พี่ต่อ 2026-12-14)
 */
export type StickerTone = MediaKey;

/** แยกข้อความเป็นช่องด้วย / (แถบ = ช่องซ้ายไปขวา · ป้าย = บรรทัด) ได้ไม่เกินจำนวนของแบบนั้น */
export function stickerSegments(text: string, style: StickerStyle): string[] {
  return text
    .split('/')
    .map((t) => t.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .slice(0, STICKER_STYLES[style].lines);
}

export interface StickerBlock {
  text: string;
  bg: string;
  fg: string;
  /** สีไอคอน — ช่องพื้นอ่อนใช้สีพื้นทึบแบบป้าย % ของ 12.12 */
  icon: string;
}

/** สีเด่นของโทนที่เลือก + ฟ้าอควา — ทุกแบบใช้คู่นี้ (สีสื่อโฆษณาแก้แยกจากสีเว็บได้) */
export function stickerPalette(theme: ThemeColors, tone: StickerTone): { main: MediaTone; aqua: MediaTone } {
  const colors = resolveTheme(theme);
  const main = mediaTone(colors[tone]);
  // ฟ้าอควาเป็นสีเด่นเอง → ช่องคู่ (ช่องกลางของแถบ) เปลี่ยนเป็นชมพูซากุระ ไม่งั้นฟ้าติดกันสองช่อง
  const pair = mediaTone(colors[tone === 'media-aqua' ? 'media-sakura' : 'media-aqua']);
  return { main, aqua: pair };
}

/**
 * สีของแต่ละช่องตามแบบสติกเกอร์ 12.12 ที่พี่ต่อชอบ: [สีเด่นพื้นทึบ ตัวขาว] [ฟ้าของเว็บ ตัวขาว] [สีเด่นพื้นอ่อน ตัวเข้ม]
 * ใช้ทั้งคำสั่ง AI และตัวอย่างในหน้าออกแบบ — แก้ที่เดียว
 */
export function stickerBlocks(theme: ThemeColors, tone: StickerTone, segments: string[]): StickerBlock[] {
  const { main, aqua } = stickerPalette(theme, tone);
  const looks = [
    { bg: main.solid, fg: main.onSolid, icon: main.onSolid },
    { bg: aqua.solid, fg: aqua.onSolid, icon: aqua.onSolid },
    { bg: main.soft, fg: main.ink, icon: main.solid },
  ];
  return (segments.length ? segments : ['']).map((text, i) => ({ text, ...looks[i % looks.length] }));
}

export function stickerToneLabel(tone: StickerTone): string {
  return MEDIA_COLOR_TOKENS.find((t) => t.key === tone)?.label ?? tone;
}

const STYLE_RULES = [
  'สไตล์: กราฟิกแบนสีเรียบ (flat design) แบบป้ายโปรโมชันของเว็บร้านค้า ทุกส่วนเป็นสีทึบสีเดียว',
  'ห้ามมี: เงา แสง ประกาย ไล่เฉดสี ลายพื้นผิว ความนูนหรือ 3 มิติ เส้นขอบรอบตัวอักษร ขอบขาวแบบสติกเกอร์ไดคัท และกรอบรอบภาพ',
  'ใช้เฉพาะรหัสสีที่ระบุ ห้ามเพิ่มสีอื่น',
  'ตัวอักษรไทยแบบไม่มีหัว หนามาก อ่านง่าย (เช่น IBM Plex Sans Thai Bold, Kanit หรือ Prompt)',
  'พิมพ์ข้อความไทยให้ตรงทุกตัวอักษร ทั้งสระและวรรณยุกต์ ห้ามเพิ่ม เปลี่ยน หรือแปลคำ และไม่ใส่ข้อความอื่นนอกจากที่กำหนด',
  'ไอคอน (ถ้ามี) แบบเส้นเรียบมุมมนสไตล์ Lucide เส้นหนาใกล้เคียงตัวอักษร ใส่เฉพาะเมื่อช่วยสื่อความหมาย เช่น รถส่งของกับ "ส่งฟรี" ป้ายราคามี % กับ "ส่วนลด" ไม่ใส่กับตัวเลขหรือวันที่',
];

/** ความกว้างรูปสินค้าบนการ์ดมือถือโดยประมาณ — บอก AI ว่าสติกเกอร์จะเหลือเล็กแค่ไหน */
const MOBILE_CARD_PX = 170;

/** รูปทรงของแต่ละแบบ (ไม่รวมแถบ) — ตำแหน่งที่วางมีผลกับทิศของริบบิ้น/ป้ายราคา/คูปอง */
function stickerShape(style: Exclude<StickerStyle, 'strip'>, corner: StampCorner, main: MediaTone): string[] {
  const { v, h } = cornerSides(corner);
  const opp = h === 'ซ้าย' ? 'ขวา' : 'ซ้าย';
  switch (style) {
    case 'rosette':
      return [
        `โบว์รางวัล (award rosette) แบบแบน: ขอบนอกเป็นผ้าจีบรอบวง 36 กลีบ แต่ละกลีบเป็นสามเหลี่ยมปลายแหลมเล็กชี้ออก สลับสี ${main.solid} กับสีเดียวกันผสมขาวราวครึ่งหนึ่ง (ไม่ไล่เฉด) เต็มความกว้างกรอบกลาง ชิดขอบบนของกรอบ`,
        'วงจีบกว้างประมาณ 1/3 ของรัศมี ส่วนที่เหลือตรงกลางเป็นวงขาว',
        `ตรงกลางเป็นวงกลมสีขาว #FFFFFF ขนาดประมาณ 66% ของวงนอก ด้านในมีวงแหวนเส้นบางสี ${main.solid} ห่างขอบวงขาวเล็กน้อย ข้อความสี ${main.ink} อยู่กลางวงภายในวงแหวน`,
        `ด้านหลังวงมีริบบิ้น 2 แฉกสี ${main.ink} สีเดียว ห้อยเฉียงออกซ้ายและขวา กว้างแฉกละประมาณ 1/4 ของวง ปลายแต่ละแฉกตัดเป็นรูปตัว V ปลายแฉกถึงขอบล่างของกรอบกลาง`,
        `ภาพจะวางชิดมุม${h}${v}ของรูปสินค้า ระยะห่างจากขอบรูปมาจากขอบโปร่งใสในภาพนี้เท่านั้น`,
      ];
    case 'seal':
      return [
        `ตรารับรองทรงกลมแบบตราประทับ/เหรียญรับประกัน ขอบนอกหยักเป็นคลื่นถี่รอบวง (ประมาณ 24 หยัก) พื้นสีเดียว ${main.solid}`,
        `ด้านในมีวงแหวนเส้นบางสี ${main.onSolid} ห่างขอบหยักเล็กน้อย ข้อความอยู่กลางวงภายในวงแหวน`,
        'วงเต็มกรอบกลางภาพพอดี (ปลายหยักแตะขอบกรอบ) ส่วนนอกวงโปร่งใส',
      ];
    case 'corner-ribbon':
      return [
        `ริบบิ้นแถบตรงพาดเฉียง 45 องศาตัดมุม${h}${v}ของภาพ: ปลายด้านหนึ่งชนขอบ${v}ของภาพ อีกด้านชนขอบ${h}ของภาพพอดี (ภาพจะวางชิดมุม${h}${v}ของรูปสินค้าไม่เว้นขอบ)`,
        `แถบหนาประมาณ 1 ใน 4 ของด้านภาพ ขอบแถบด้านในห่างจากมุมประมาณ 40% ของด้าน ขอบด้านนอกถึงประมาณ 75% ของด้าน พื้นแถบ ${main.solid} สีเดียว ไม่มีรอยพับหรือเงา`,
        `มีรอยเย็บเส้นประสี ${main.onSolid} (โปร่งราว 60%) ขนานขอบแถบทั้งสองข้าง ห่างขอบเข้ามาเล็กน้อย ยาวตลอดแถบ`,
        'สามเหลี่ยมที่มุมด้านนอกแถบและส่วนอื่นทั้งหมดโปร่งใส',
        'ข้อความบรรทัดเดียวเรียงตามแนวแถบ (เอียง 45 องศา) กึ่งกลางแถบ อ่านจากซ้ายไปขวา',
      ];
    case 'hang-ribbon':
      return [
        `ริบบิ้นแนวตั้งแบบริบบิ้นรางวัล/ที่คั่นหนังสือ ${v === 'บน' ? 'ห้อยลงจากขอบบน' : 'ตั้งขึ้นจากขอบล่าง'}ของภาพ กว้างเต็มภาพ`,
        `ปลาย${v === 'บน' ? 'บน' : 'ล่าง'}ตัดตรงชนขอบภาพพอดี (ภาพจะวางชิดขอบ${v}ของรูปสินค้า) ปลายอีกด้านตัดเป็นรูปตัว V แบบหางริบบิ้น ลึกประมาณ 20% ของความสูง`,
        `พื้นริบบิ้น ${main.solid} สีเดียว มีตะเข็บเส้นประสี ${main.onSolid} (โปร่งราว 60%) ขนานขอบทั้งสองข้างและตามแนวหาง V ห่างขอบเข้ามาเล็กน้อย`,
        `ดาว 5 แฉกทึบสี ${main.onSolid} 3 ดวงเรียงเป็นแถวโค้ง ดวงกลางใหญ่และสูงกว่าสองดวงข้าง ใกล้ปลายที่ชนขอบ แล้วข้อความเรียงเป็นบรรทัดกึ่งกลางช่วงระหว่างดาวกับหาง V`,
      ];
    case 'price-tag':
      return [
        `ป้ายราคาแนวนอนติดขอบ${h}ของภาพ: ด้าน${h}เป็นเส้นตรงชนขอบภาพพอดี (ภาพจะวางชิดขอบ${h}และขอบ${v}ของรูปสินค้า) เต็มความสูงภาพ`,
        `ด้าน${opp}เป็นปลายแหลมแบบป้ายราคา ชี้เข้ากลางรูป ใกล้ปลายแหลมมีรูร้อยเชือกทรงกลมเจาะทะลุ (โปร่งใส)`,
        `พื้นป้าย ${main.solid} สีเดียว มีตะเข็บเส้นประสี ${main.onSolid} (โปร่งราว 60%) ขนานขอบด้านในรอบป้าย ห่างขอบเข้ามาเล็กน้อย`,
        'ข้อความบรรทัดเดียว อยู่กลางช่วงระหว่างขอบที่ชนกับรูร้อยเชือก',
      ];
    case 'coupon':
      return [
        `คูปองแนวนอนติดขอบ${h}ของภาพ: ด้าน${h}เป็นเส้นตรงชนขอบภาพพอดี (ภาพจะวางชิดขอบ${h}และขอบ${v}ของรูปสินค้า) เต็มความสูงภาพ`,
        `ด้าน${opp}เป็นขอบหยักฟันปลาแบบกระดาษฉีก 8 หยัก`,
        `แบ่ง 2 ช่องด้วยรอยปรุเส้นประแนวตั้งสี ${main.onSolid}: ช่องซ้ายแคบประมาณ 1/3 ของความกว้าง ช่องขวากว้างกว่า ปลายรอยปรุด้านบนและล่างเจาะครึ่งวงกลมทะลุ (โปร่งใส)`,
        `พื้นคูปอง ${main.solid} สีเดียว ช่องซ้ายใส่ข้อความแรก ช่องขวาใส่ข้อความที่สองตัวใหญ่กว่า อ่านจากซ้ายไปขวา`,
      ];
    case 'plain':
      return [
        `ตัวหนังสือล้วน ไม่มีพื้น ไม่มีกรอบ ไม่มีรูปทรงรองหลัง ตัวอักษรสี ${main.ink} สีเดียว`,
        'ตัวอักษรเต็มความกว้างกรอบกลางภาพ จัดกึ่งกลาง พื้นโปร่งใส',
        `ภาพจะวางชิดมุม${h}${v}ของรูปสินค้า ระยะห่างจากขอบรูปมาจากขอบโปร่งใสในภาพนี้เท่านั้น`,
      ];
  }
}

/**
 * คำสั่งสำหรับ AI ให้ได้สติกเกอร์ที่เข้ากับเว็บ — แบนสีเรียบแบบ 12.12 ใช้เฉพาะสีที่ระบุ
 * `corner`/`size` = ตำแหน่งและขนาดที่เลือกในหน้าออกแบบ (ริบบิ้น/ป้ายราคา/คูปองหันตามตำแหน่ง · บอกขนาดจริงบนมือถือ)
 */
export function buildStickerPrompt(style: StickerStyle, text: string, theme: ThemeColors = {}, tone: StickerTone = 'media-sakura', corner?: StampCorner, size?: number): string {
  const spec = STICKER_STYLES[style];
  const { width, height } = spec;
  const segments = stickerSegments(text, style);
  const blocks = stickerBlocks(theme, tone, segments);
  const quote = (t: string) => `"${t}"`;

  if (style === 'strip') {
    const layout = segments.length > 1
      ? [
          `แบ่งเป็น ${segments.length} ช่องเรียงจากซ้ายไปขวา กว้างใกล้เคียงกัน คั่นด้วยรอยตัดเฉียง (ขอบเอียงแบบสี่เหลี่ยมด้านขนาน) ไม่มีช่องว่างหรือเส้นคั่น`,
          ...blocks.map((b, i) => `- ช่อง ${i + 1}: ${quote(b.text)} ตัวอักษร ${b.fg} บนพื้น ${b.bg}${b.icon !== b.fg ? ` · ไอคอนสี ${b.icon}` : ''}`),
        ]
      : segments.length === 1
        ? [`ข้อความเดียว ${quote(blocks[0].text)} ตัวอักษร ${blocks[0].fg} บนพื้น ${blocks[0].bg} เต็มแถบ จัดกึ่งกลาง`]
        : [`ยังไม่มีข้อความ: ทำแถบสีล้วน 3 ช่องคั่นด้วยรอยตัดเฉียง สีพื้นซ้ายไปขวา ${stickerBlocks(theme, tone, ['', '', '']).map((b) => b.bg).join(' · ')} เว้นที่กลางแต่ละช่องไว้ใส่ข้อความภายหลัง`];
    return [
      'สร้างภาพสติกเกอร์แถบโปรโมชัน สำหรับวางทับขอบบนหรือล่างของรูปสินค้าในเว็บร้านค้าออนไลน์',
      [
        'ขนาดและไฟล์',
        `- PNG ${width} × ${height} px (แนวนอน สัดส่วนประมาณ 7:1) แถบเต็มภาพชนทุกขอบ ไม่มีพื้นที่ว่างรอบแถบ`,
        '- ถ้าสร้างขนาดนี้ไม่ได้ ให้วางแถบสัดส่วน 7:1 เต็มความกว้างภาพ ส่วนที่เหลือเป็นพื้นโปร่งใส',
      ].join('\n'),
      ['ข้อความและสี', ...layout].join('\n'),
      [
        'แนวทางออกแบบ',
        ...STYLE_RULES.map((r) => `- ${r}`),
        '- ตัวอักษรสูงประมาณครึ่งหนึ่งของความสูงแถบ บรรทัดเดียว จัดกึ่งกลางในช่อง',
        '- ตัวอย่างที่ร้านใช้อยู่: แถบ 3 ช่อง ["12.12" ตัวขาวบนชมพู] [ไอคอนรถ + "ส่งฟรี" ตัวขาวบนฟ้า] [ไอคอนป้ายราคา + "ส่วนลด" ตัวชมพูเข้มบนชมพูอ่อน] ให้ออกมาแนวเดียวกัน',
      ].join('\n'),
      'บนมือถือแถบจะกว้างเพียงประมาณ 170 px ข้อความจึงต้องสั้นและใหญ่ ส่งออกเฉพาะตัวแถบ ไม่มีรูปสินค้า ฉากหลัง ลายน้ำ หรือคำอธิบาย',
    ].join('\n\n');
  }

  const { main } = stickerPalette(theme, tone);
  // ระบบวางสติกเกอร์ชิดขอบรูปสินค้าเสมอ — ระยะห่างขอบต้องอยู่ในภาพ (ตรงกับ pad ที่ canvas ตัวอย่างวาด)
  const marginLines = spec.pad
    ? [
        `- เว้นขอบโปร่งใส ${spec.pad} px เท่ากันทุกด้าน: ตัวสติกเกอร์อยู่ในกรอบกลาง ${width - 2 * spec.pad} × ${height - 2 * spec.pad} px ห้ามล้นออกนอกกรอบ`,
        '- ขอบโปร่งใสนี้คือระยะห่างจากขอบรูปสินค้า ห้ามตัดหรือครอปออก',
      ]
    : ['- ไม่มีขอบโปร่งใสด้านที่ชนขอบภาพ ตัวสติกเกอร์ต้องแตะขอบภาพพอดีตามรูปทรงด้านล่าง'];
  const place = corner && spec.corners.includes(corner) ? corner : spec.corner;
  const px = Math.round((MOBILE_CARD_PX * (size ?? spec.size)) / 100);
  // ข้อความล้วนและเหรียญรางวัล (ตัวหนังสือบนวงขาว) ใช้สีเข้ม · แบบอื่นตัวหนังสือบนพื้นทึบ
  const fg = style === 'plain' || style === 'rosette' ? main.ink : main.onSolid;
  const lines = segments.length
    ? segments.length > 1
      ? [style === 'coupon' ? `ข้อความ 2 ช่อง: ช่องซ้าย ${quote(segments[0])} · ช่องขวา ${quote(segments[1])} (ตัวใหญ่กว่า)` : `ข้อความ ${segments.length} บรรทัด: ${segments.map(quote).join(' / ')} บรรทัดแรกใหญ่กว่า`]
      : [`ข้อความ: ${quote(segments[0])}`]
    : ['ยังไม่มีข้อความ: เว้นที่ไว้ใส่ข้อความภายหลัง'];
  return [
    `สร้างภาพสติกเกอร์${spec.label} สำหรับวางบนรูปสินค้าในเว็บร้านค้าออนไลน์`,
    ['ขนาดและไฟล์', `- PNG ${width} × ${height} px พื้นหลังโปร่งใส`, ...marginLines].join('\n'),
    ['รูปทรง', ...stickerShape(style as Exclude<StickerStyle, 'strip'>, place, main).map((l) => `- ${l}`)].join('\n'),
    ['ข้อความและสี', `- ตัวอักษรสี ${fg}`, ...lines.map((l) => `- ${l}`)].join('\n'),
    ['แนวทางออกแบบ', ...STYLE_RULES.map((r) => `- ${r}`)].join('\n'),
    `บนการ์ดสินค้าในมือถือสติกเกอร์นี้จะกว้างเพียงประมาณ ${px} px ใช้คำสั้นที่สุด ตัวใหญ่เต็มพื้นที่ ส่งออกเฉพาะตัวสติกเกอร์ ไม่มีรูปสินค้า ฉากหลัง ลายน้ำ หรือคำอธิบาย`,
  ].join('\n\n');
}

export function buildAssistantPrompt(instructions: string, product: Product): string {
  const details = detailText(product.details);
  const facts = [
    `ชื่อสินค้า: ${product.name}`,
    `รหัสสินค้า: ${product.sku}`,
    `ราคาปกติ: ${formatBaht(product.price)}`,
    product.description.trim() && `คำอธิบายที่มีอยู่:\n${product.description.trim()}`,
    details && `รายละเอียดเพิ่มเติม:\n${details}`,
    product.howToUse.trim() && `วิธีใช้:\n${product.howToUse.trim()}`,
  ].filter(Boolean);

  return [
    instructions,
    'ใช้ภาษาไทยที่อ่านง่าย และใช้ข้อเท็จจริงจากข้อมูลสินค้าด้านล่างเท่านั้น งดแต่งสรรพคุณ วิธีใช้ หรือเงื่อนไขการขายเพิ่ม ถ้ามีรูปสินค้าแนบ ให้รักษาหน้าตาสินค้าและข้อความบนฉลากตามต้นฉบับ',
    ['ข้อมูลสินค้า', ...facts].join('\n'),
  ].join('\n\n').replace(/\r\n?/g, '\n');
}
