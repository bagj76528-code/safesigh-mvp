'use client';

import type { UiLang } from '@/types/contract';

export interface LanguageToggleProps {
  lang: UiLang;
  onChange: (next: UiLang) => void;
  size?: 'default' | 'large';
  className?: string;
}

export function LanguageToggle({
  lang,
  onChange,
  size = 'default',
  className = '',
}: LanguageToggleProps) {
  const isLarge = size === 'large';

  return (
    <div
      role="group"
      aria-label={lang === 'en' ? 'Language selection' : '언어 선택'}
      className={`inline-flex shrink-0 items-center rounded-lg border border-slate-200/90 bg-slate-100/90 p-0.5 ${className}`.trim()}
    >
      <button
        type="button"
        aria-pressed={lang === 'ko'}
        onClick={() => onChange('ko')}
        className={`inline-flex items-center justify-center rounded-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
          isLarge ? 'min-h-[40px] px-3 text-sm' : 'min-h-[30px] px-2.5 text-[11px]'
        } ${
          lang === 'ko'
            ? 'bg-[#1E3A5F] text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        KR
      </button>
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => onChange('en')}
        className={`inline-flex items-center justify-center rounded-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
          isLarge ? 'min-h-[40px] px-3 text-sm' : 'min-h-[30px] px-2.5 text-[11px]'
        } ${
          lang === 'en'
            ? 'bg-[#1E3A5F] text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}
