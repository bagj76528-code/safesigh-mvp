import { BRAND } from '@/config/brand';
import type { UiLang } from '@/types/contract';

export type BrandLogoVariant = 'primary' | 'stacked' | 'compact' | 'mark';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  lang?: UiLang;
  className?: string;
}

/**
 * Playn 공식 엠블럼: 접힌 계약서 P + 만년필 펜촉 + 서명 라인.
 *
 * 참고: 부모 컨테이너 너비 기준으로 계산되는 CSS `p-[%]`를 사용하면
 * 넓은 헤더 안에서 `<svg>`가 0x0으로 무너지는 버그가 발생하므로,
 * 안전 여백은 SVG `viewBox="0 0 512 512"` 좌표 안에 직접 포함한다.
 */
function PlaynMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#1E3A5F] text-white select-none ${className}`.trim()}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
        viewBox="0 0 512 512"
        className="block h-full w-full"
        focusable="false"
      >
        {/* 접힌 계약서 형태의 둥근 P */}
        <path
          d="M 122 76 L 306 76 L 398 168 L 398 206 A 70 70 0 0 1 328 276 L 178 276 L 178 412 A 14 14 0 0 1 164 426 L 122 426 A 14 14 0 0 1 108 412 L 108 90 A 14 14 0 0 1 122 76 Z"
          fill="#FFFFFF"
        />
        {/* 선명한 P 내부 홀 */}
        <path
          d="M 178 136 L 288 136 Q 318 136 324 168 L 324 188 A 28 28 0 0 1 296 216 L 178 216 Z"
          fill="#1E3A5F"
        />
        {/* 계약서 우측 상단 접힌 모서리 라인 */}
        <path
          d="M 306 72 L 306 154 Q 306 168 320 168 L 402 168"
          fill="none"
          stroke="#1E3A5F"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        {/* 서명 라인을 향하는 만년필 펜촉 */}
        <g transform="translate(332 342) rotate(45) scale(0.9)">
          <path
            d="M -28 -44 L 28 -44 L 42 -6 C 42 22 16 46 0 64 C -16 46 -42 22 -42 -6 Z"
            fill="#FFFFFF"
          />
          <rect x="-4.5" y="4" width="9" height="54" rx="4.5" fill="#1E3A5F" />
          <circle cx="0" cy="2" r="10.5" fill="#1E3A5F" />
        </g>
        {/* 서명 라인 */}
        <rect x="206" y="398" width="192" height="28" rx="14" fill="#FFFFFF" />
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
        <PlaynMark className="h-11 w-11 rounded-xl" />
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
        <PlaynMark className="h-11 w-11 rounded-xl" />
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
    return <PlaynMark className={className ?? 'h-6 w-6'} />;
  }

  // variant === 'compact'
  return (
    <span
      className={`inline-flex items-center gap-2 select-none ${className ?? ''}`.trim()}
    >
      <PlaynMark className="h-6 w-6 rounded-md" />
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
