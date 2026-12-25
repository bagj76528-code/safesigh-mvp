import { BRAND } from '@/config/brand';

export type BrandLogoVariant = 'primary' | 'stacked' | 'compact' | 'mark';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
}

function PlaynMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1E3A5F] font-bold tracking-tight text-white select-none ${className}`.trim()}
    >
      P
    </span>
  );
}

export function BrandLogo({ variant = 'compact', className }: BrandLogoProps) {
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
            {BRAND.brandNameKo} · 쉬운 계약서 읽기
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
          <span className="font-medium text-slate-500">
            {BRAND.brandNameKo}
          </span>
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
      <span className="text-xs font-medium text-slate-500">
        {BRAND.brandNameKo}
      </span>
    </span>
  );
}
