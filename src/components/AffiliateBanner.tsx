'use client';

import type { MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ContractCategory, OverallStatus, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';

type AffiliateTone = 'risk' | 'safe';

const AFFILIATE_URLS: Record<
  ContractCategory,
  Record<AffiliateTone, string>
> = {
  LABOR: {
    risk: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    safe: 'https://example.com', // TODO: 실제 제휴 링크로 교체
  },
  LEASE: {
    risk: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    safe: 'https://example.com', // TODO: 실제 제휴 링크로 교체
  },
  FREELANCE: {
    risk: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    safe: 'https://example.com', // TODO: 실제 제휴 링크로 교체
  },
  GENERAL: {
    risk: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    safe: 'https://example.com', // TODO: 실제 제휴 링크로 교체
  },
};

const PLACEHOLDER_URL_REGEX = /^https?:\/\/(www\.)?example\.com(\/|$)/i;

function isPlaceholderUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.length === 0 || PLACEHOLDER_URL_REGEX.test(trimmed);
}

export interface AffiliateBannerProps {
  category: ContractCategory;
  status: OverallStatus;
  uiLang: UiLang;
  onNotify?: (message: string, variant?: 'success' | 'error') => void;
}

export function AffiliateBanner({
  category,
  status,
  uiLang,
  onNotify,
}: AffiliateBannerProps) {
  const tone: AffiliateTone = status === 'SAFE' ? 'safe' : 'risk';
  const affiliateCopy = I18N[uiLang].affiliate;
  const item = affiliateCopy.items[category][tone];
  const url = AFFILIATE_URLS[category][tone];
  const isPlaceholder = isPlaceholderUrl(url);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    void fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType: 'AFFILIATE_CLICK',
        contractCategory: category,
        overallStatus: status,
      }),
      keepalive: true,
    }).catch(() => {
      // 클릭 측정 실패가 사용자 경험을 방해하지 않도록 무시
    });

    if (isPlaceholder) {
      event.preventDefault();
      onNotify?.(affiliateCopy.comingSoonToast, 'success');
    }
  };

  return (
    <aside aria-label={affiliateCopy.sectionLabel}>
      <a
        href={isPlaceholder ? '#affiliate-coming-soon' : url}
        target={isPlaceholder ? undefined : '_blank'}
        rel={isPlaceholder ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleClick}
        className="group block rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-medium text-zinc-400">
              {affiliateCopy.badge}
            </span>
            <h3 className="mt-0.5 text-sm font-semibold leading-snug text-zinc-900">
              {item.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              {item.description}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-zinc-900">
            <span>{item.cta}</span>
            <ArrowRight
              className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </a>
    </aside>
  );
}
