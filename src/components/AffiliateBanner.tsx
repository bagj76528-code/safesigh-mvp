'use client';

import type { MouseEvent } from 'react';
import {
  ArrowRight,
  Briefcase,
  FileText,
  Home,
  Laptop,
  type LucideIcon,
} from 'lucide-react';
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

const CATEGORY_ICON_MAP: Record<ContractCategory, LucideIcon> = {
  LABOR: Briefcase,
  LEASE: Home,
  FREELANCE: Laptop,
  GENERAL: FileText,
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
  const CategoryIcon = CATEGORY_ICON_MAP[category];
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
        className="group block rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:p-5"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-colors group-hover:bg-indigo-100">
            <CategoryIcon className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-end">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                {affiliateCopy.badge}
              </span>
            </div>

            <h3 className="text-sm font-bold leading-snug tracking-tight text-slate-900 sm:text-base">
              {item.title}
            </h3>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {item.description}
            </p>

            <div className="mt-3.5 inline-flex min-h-[28px] items-center gap-1.5 text-xs font-semibold text-indigo-600 transition-colors group-hover:text-indigo-700 sm:text-sm">
              <span>{item.cta}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </a>
    </aside>
  );
}
