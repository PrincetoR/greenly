import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { CopyButton } from '@/components/admin/copy-button';
import { buttonStyles } from '@/components/ui/button';
import { buildDesignThemePrompt } from '@/lib/assistant';
import type { ThemeColors } from '@/lib/theme';

/**
 * `theme` = ต่อท้ายด้วยบริบทสีของร้าน (โฆษณา) · สติกเกอร์ใส่สีในคำสั่งเองเป็นรายช่อง ไม่ส่ง
 * ไม่แสดงข้อความคำสั่งบนจอ มีแค่ปุ่มคัดลอก (พี่ต่อ 2026-12-14) — เนื้อหาอยู่ใน `data-prompt` ให้ e2e อ่าน
 * `action` = ปุ่มของงานนั้น ๆ ยืดเต็มที่เหลือของแถวจนชนปุ่ม Gemini (พี่ต่อ 2026-12-14) · แถวแคบตกบรรทัดแล้วเต็มแถว
 */
export function AssistantPrompt({ text, theme, action }: { text: string; theme?: ThemeColors; action?: ReactNode }) {
  const prompt = theme ? `${text}\n\n${buildDesignThemePrompt(theme)}` : text;

  return (
    <div data-prompt={prompt} className="flex flex-wrap items-center gap-2">
      <CopyButton text={prompt} label="AI Prompt" asButton />
      <a href="https://chatgpt.com/" target="_blank" rel="noreferrer" className={buttonStyles({ variant: 'secondary' })}>
        ChatGPT <ExternalLink className="size-3.5" aria-hidden />
      </a>
      <a href="https://gemini.google.com/" target="_blank" rel="noreferrer" className={buttonStyles({ variant: 'secondary' })}>
        Gemini <ExternalLink className="size-3.5" aria-hidden />
      </a>
      {action && <div className="flex min-w-40 flex-1 *:w-full">{action}</div>}
    </div>
  );
}
