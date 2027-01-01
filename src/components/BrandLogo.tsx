import { BRAND } from '@/config/brand';
import type { UiLang } from '@/types/contract';

export type BrandLogoVariant = 'primary' | 'stacked' | 'compact' | 'mark';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  lang?: UiLang;
  className?: string;
}

function PlaynMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1E3A5F] p-[14%] text-white select-none ${className}`.trim()}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        className="h-full w-full"
        focusable="false"
      >
        <path
          d="M 132 64 L 280 64 L 280 136 L 192 136 L 192 240 L 332 240 A 12 12 0 0 0 344 228 L 344 200 L 416 200 L 416 264 A 48 48 0 0 1 368 312 L 192 312 L 192 436 A 12 12 0 0 1 180 448 L 132 448 A 12 12 0 0 1 120 436 L 120 76 A 12 12 0 0 1 132 64 Z"
          fill="currentColor"
        />
        <path
          d="M 304 64 L 416 176 L 310 176 A 6 6 0 0 1 304 170 Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export function BrandLogo({
  variant = 'compact',
  lang = 'ko',
  className,
}: BrandLogoProps) {
  const isEn = lang === 'en';
  if (variant === 'primary') {
    return (
      <span
        className={`inline-flex items-center gap-3 select-none ${className ?? ''}`.trim()}
      >
        <PlaynMark className="h-11 w-11 rounded-xl text-2xl" />
        <span className="flex flex-col text-left">
          <span className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {BRAND.brandName}
          </span>
          <span className="text-xs font-medium tracking-wide text-slate-500">
            {isEn ? 'Plain Contract Check' : `${BRAND.brandNameKo} · 쉬운 계약서 읽기`}
          </span>
        </span>
      </span>
    );
  }

  if (variant === 'stacked') {
    return (
      <span
        className={`inline-flex flex-col items-center gap-2 select-none ${className ?? ''}`.trim()}
      >
        <PlaynMark className="h-11 w-11 rounded-xl text-2xl" />
        <span className="text-lg font-bold tracking-tight text-slate-900">
          {BRAND.brandName}{' '}
          {!isEn ? (
            <span className="font-medium text-slate-500">
              {BRAND.brandNameKo}
            </span>
          ) : null}
        </span>
      </span>
    );
  }

  if (variant === 'mark') {
    return (
      <PlaynMark className={className ?? 'h-6 w-6 text-xs'} />
    );
  }

  // variant === 'compact'
  return (
    <span
      className={`inline-flex items-center gap-2 select-none ${className ?? ''}`.trim()}
    >
      <PlaynMark className="h-6 w-6 rounded-md text-xs" />
      <span className="text-[15px] font-bold tracking-tight text-slate-900">
        {BRAND.brandName}
      </span>
      {!isEn ? (
        <span className="text-xs font-medium text-slate-500">
          {BRAND.brandNameKo}
        </span>
      ) : null}
    </span>
  );
}
