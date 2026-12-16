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
import type { ContractCategory, OverallStatus } from '@/types/contract';

type AffiliateTone = 'risk' | 'safe';

interface AffiliateItem {
  title: string;
  description: string;
  cta: string;
  url: string;
}

const AFFILIATE_CONFIG: Record<
  ContractCategory,
  Record<AffiliateTone, AffiliateItem>
> = {
  LABOR: {
    risk: {
      title: '이미 서명했거나 임금·수당 문제가 걱정되시나요?',
      description:
        '계약서 내용을 바탕으로 공인노무사 15분 전화상담으로 대응 방법을 확인해 보세요.',
      cta: '비대면 노무 상담 알아보기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
    safe: {
      title: '계약 조건 확인 완료! 이제 일한 만큼 정확히 챙기세요',
      description:
        '출퇴근 기록부터 주휴수당·실수령액 자동 계산까지 한 번에 관리해 보세요.',
      cta: '급여·주휴수당 계산기 보기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
  },
  LEASE: {
    risk: {
      title: '특약만큼 중요한 게 집주인 채무(근저당)입니다',
      description:
        '계약금 입금 전, 등기부등본 기반 보증금 안전도를 1분 만에 조회해 보세요.',
      cta: '보증금 안전도 진단하기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
    safe: {
      title: '깨끗한 계약서네요! 이제 이사 준비만 남았습니다',
      description:
        '원룸 용달 이사부터 입주청소까지 최저가 견적 3곳을 한 번에 비교해 보세요.',
      cta: '원룸 이사·청소 견적 비교',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
  },
  FREELANCE: {
    risk: {
      title: '대금 미지급·무제한 수정 요구가 걱정된다면?',
      description:
        '수정한 특약 조항 그대로 법적 효력 있는 표준 전자계약서를 발송해 보세요.',
      cta: '온라인 전자계약 시작하기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
    safe: {
      title: '외주 대금 3.3% 떼이고 계신가요?',
      description:
        '프리랜서 숨은 세금 환급액을 1분 만에 무료로 조회해 보세요.',
      cta: '내 환급액 무료 조회하기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
  },
  GENERAL: {
    risk: {
      title: '불리한 약관 조항, 전문가 검토가 필요하신가요?',
      description:
        '계약 분쟁 예방을 위한 1:1 비대면 법률 상담 서비스를 확인해 보세요.',
      cta: '비대면 법률 상담 보기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
    safe: {
      title: '안전한 계약 확인 완료! 중요 문서를 체계적으로 보관하세요',
      description:
        '법적 효력이 유지되는 클라우드 전자문서 보관·관리 서비스를 이용해 보세요.',
      cta: '전자문서 보관 서비스 보기',
      url: 'https://example.com', // TODO: 실제 제휴 링크로 교체
    },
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
  onNotify?: (message: string, variant?: 'success' | 'error') => void;
}

export function AffiliateBanner({
  category,
  status,
  onNotify,
}: AffiliateBannerProps) {
  const tone: AffiliateTone = status === 'SAFE' ? 'safe' : 'risk';
  const item = AFFILIATE_CONFIG[category][tone];
  const CategoryIcon = CATEGORY_ICON_MAP[category];
  const isPlaceholder = isPlaceholderUrl(item.url);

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
      onNotify?.('제휴 서비스 연결을 준비 중입니다. 곧 오픈할게요!', 'success');
    }
  };

  return (
    <aside aria-label="추천 제휴 서비스">
      <a
        href={isPlaceholder ? '#affiliate-coming-soon' : item.url}
        target={isPlaceholder ? undefined : '_blank'}
        rel={isPlaceholder ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleClick}
        className="group block rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:p-5"
      >
        <div className="flex items-start gap-3.5">
          {/* 좌측 계약 유형 아이콘 배지 */}
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-colors group-hover:bg-indigo-100">
            <CategoryIcon className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            {/* 우측 상단 제휴 고지 배지 */}
            <div className="mb-1.5 flex items-center justify-end">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                추천 서비스 · 제휴 안내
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
