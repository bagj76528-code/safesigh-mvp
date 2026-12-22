'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Pencil, RotateCcw, Share2 } from 'lucide-react';
import type {
  ContractAnalysisResult,
  ContractCategory,
  OverallStatus,
  UiLang,
} from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { copyTextWithFallback } from '@/lib/clipboard';
import { SafeSignLogo } from '@/components/SafeSignLogo';
import { ClauseCard } from './ClauseCard';
import type { PricingPlanId } from './pricingPlans';

interface OverallDocumentStyle {
  tagClass: string;
}

const OVERALL_STYLE_MAP: Record<OverallStatus, OverallDocumentStyle> = {
  DANGER: {
    tagClass: 'bg-red-100 text-red-700',
  },
  WARNING: {
    tagClass: 'bg-amber-100 text-amber-800',
  },
  SAFE: {
    tagClass: 'bg-slate-100 text-slate-700',
  },
};

export interface ResultReportProps {
  result: ContractAnalysisResult;
  category: ContractCategory;
  uiLang: UiLang;
  isSample: boolean;
  affiliateBanner?: ReactNode;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
  onOpenProModal: (planId: PricingPlanId) => void;
  onNewAnalysis: () => void;
  onEditAndReanalyze: () => void;
}

export function ResultReport({
  result,
  category,
  uiLang,
  isSample,
  affiliateBanner,
  onNotify,
  onOpenProModal,
  onNewAnalysis,
  onEditAndReanalyze,
}: ResultReportProps) {
  const copy = I18N[uiLang].report;
  const [allCopied, setAllCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const copyAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyAllTimerRef.current !== null) {
        clearTimeout(copyAllTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const negotiableClauses = result.clauses
    .map((clause) => ({
      title: clause.clauseTitle,
      message: clause.politeMessage?.trim() || clause.firmMessage?.trim() || '',
    }))
    .filter((item) => item.message.length > 0);

  const handleCopyAllReplies = async () => {
    if (negotiableClauses.length === 0) return;

    const combined = negotiableClauses
      .map((item, index) => `${index + 1}. [${item.title}]\n${item.message}`)
      .join('\n\n');

    const succeeded = await copyTextWithFallback(combined);
    if (succeeded) {
      setAllCopied(true);
      onNotify(copy.copyAllSuccessToast(negotiableClauses.length), 'success');
      if (copyAllTimerRef.current !== null) {
        clearTimeout(copyAllTimerRef.current);
      }
      copyAllTimerRef.current = setTimeout(() => {
        setAllCopied(false);
        copyAllTimerRef.current = null;
      }, 2000);
    } else {
      onNotify(copy.copyAllFailToast, 'error');
    }
  };

  const handleShareTool = async () => {
    const currentUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : 'https://safesign-mvp.vercel.app/';
    const shareText = copy.shareMessage(currentUrl);

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: 'SafeSign',
          text: shareText,
          url: currentUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    const succeeded = await copyTextWithFallback(shareText);
    if (succeeded) {
      setShareCopied(true);
      onNotify(copy.shareCopiedToast, 'success');
      if (shareTimerRef.current !== null) {
        clearTimeout(shareTimerRef.current);
      }
      shareTimerRef.current = setTimeout(() => {
        setShareCopied(false);
        shareTimerRef.current = null;
      }, 2000);
    } else {
      onNotify(copy.shareFailToast, 'error');
    }
  };

  if (result.status !== 'OK') {
    const primaryMessage = copy.nonOkGuidance[result.status];

    return (
      <section aria-label={copy.guideSectionLabel} className="space-y-4">
        <div className="py-2">
          {isSample ? (
            <span className="mb-3 inline-flex items-center rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {copy.sampleBadge}
            </span>
          ) : null}

          <h2 className="text-base font-bold tracking-tight text-slate-900">
            {primaryMessage}
          </h2>
          {result.summary.trim() ? (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {result.summary}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onNewAnalysis}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162C49]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.resetNewBtn}</span>
            </button>
            <button
              type="button"
              onClick={onEditAndReanalyze}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-[#F8FAFC] hover:text-slate-900"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.resetEditBtn}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const bannerStyle = OVERALL_STYLE_MAP[result.overallStatus];
  const bannerCopy = copy.overall[result.overallStatus];

  const { high, medium, low } = result.riskCount;
  const totalCount = high + medium + low;
  const highPct = totalCount > 0 ? (high / totalCount) * 100 : 0;
  const mediumPct = totalCount > 0 ? (medium / totalCount) * 100 : 0;
  const lowPct = totalCount > 0 ? (low / totalCount) * 100 : 0;

  const creditPlans = copy.pricing.plans.filter(
    (plan) => plan.billingType === 'credit',
  );
  const isFreelanceCategory = category === 'FREELANCE';

  const frameworkLabel = result.appliedJurisdictionLabel?.trim();

  return (
    <section aria-label={copy.sectionLabel} className="space-y-8">
      {/* 메인 진단 리포트 (외곽 박스 테두리 제거, 여백과 얇은 구분선 중심) */}
      <div>
        {/* 종합 헤더 */}
        <div className="pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${bannerStyle.tagClass}`}
              >
                {bannerCopy.label}
              </span>
              {isSample ? (
                <span className="inline-flex items-center rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {copy.sampleBadge}
                </span>
              ) : null}
            </div>

            {frameworkLabel ? (
              <span className="text-xs text-slate-500">
                {copy.frameworkBadgePrefix}:{' '}
                <strong className="font-medium text-slate-800">
                  {frameworkLabel}
                </strong>
              </span>
            ) : null}
          </div>

          <h2 className="mt-3 text-balance text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {bannerCopy.headline}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {result.summary}
          </p>

          {/* 위험도 분포 바 */}
          <div
            role="img"
            aria-label={copy.progressBarAria(high, medium, low)}
            className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          >
            {high > 0 ? (
              <div
                style={{ width: `${highPct}%` }}
                className="h-full bg-red-600"
              />
            ) : null}
            {medium > 0 ? (
              <div
                style={{ width: `${mediumPct}%` }}
                className="h-full bg-amber-500"
              />
            ) : null}
            {low > 0 ? (
              <div
                style={{ width: `${lowPct}%` }}
                className="h-full bg-slate-400"
              />
            ) : null}
          </div>
        </div>

        {/* 요약 카운트 바 + 전체 협의 멘트 한 번에 복사 */}
        <div className="flex flex-col gap-3 border-y border-slate-100 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="font-semibold text-slate-900">
              {copy.summaryQuickCount(high, medium)}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-500">
              {copy.clausesSortMeta(result.clauses.length)}
            </span>
          </div>

          {negotiableClauses.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleCopyAllReplies()}
              className={`inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] sm:w-auto ${
                allCopied
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
              }`}
            >
              {allCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.copyAllDoneBtn}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{copy.copyAllBtn}</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {/* 조항 분석 목록 */}
        {result.clauses.length > 0 ? (
          <div className="divide-y divide-slate-100 pt-2">
            {result.clauses.map((clause) => (
              <ClauseCard
                key={clause.id}
                clause={clause}
                uiLang={uiLang}
                onNotify={onNotify}
              />
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            {copy.emptyClauses}
          </div>
        )}

        {/* 인라인 면책 안내 + 브랜드 시그니처 */}
        <div className="mt-4 flex flex-col gap-2.5 rounded-lg bg-[#F8FAFC] px-4 py-3.5 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 flex-1">
            <strong className="font-semibold text-slate-700">
              {copy.inlineDisclaimerPrefix}
            </strong>{' '}
            {copy.inlineDisclaimerBody}
          </p>
          <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <SafeSignLogo variant="mark" className="h-4 w-4 opacity-75" />
            <span>SafeSign</span>
          </div>
        </div>
      </div>

      {/* 하단 액션 바: 친구 공유 · 다른 계약서 분석 · 수정 후 재분석 */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => void handleShareTool()}
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
            shareCopied
              ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
          }`}
        >
          {shareCopied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.shareDoneBtn}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>{copy.shareBtn}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.resetNewBtn}</span>
        </button>

        <button
          type="button"
          onClick={onEditAndReanalyze}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-[#F8FAFC] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
        >
          <Pencil className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>{copy.resetEditBtn}</span>
        </button>
      </div>

      {/* 하단 건당 결제(크레딧) 중심 2단 플랜 + 프리랜서용 슬림 배너 */}
      <aside
        aria-label={copy.pricing.sectionLabel}
        className="border-t border-slate-100 pt-9"
      >
        <div className="mb-6">
          <h3 className="text-balance text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {copy.pricing.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
            {copy.pricing.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {creditPlans.map((plan) => {
            const isPopular = plan.id === 'pack3_6900';
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-xl border bg-white p-5 sm:p-6 ${
                  isPopular ? 'border-[#1E293B]/35' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold tracking-tight text-slate-900">
                    {plan.name}
                  </span>
                  {isPopular ? (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E293B]">
                      {copy.pricing.popularBadge}
                    </span>
                  ) : plan.tag ? (
                    <span className="text-xs font-medium text-slate-400">
                      {plan.tag}
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {plan.price}
                  </span>
                  <span className="text-xs text-slate-500">
                    / {plan.unit}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {plan.targetDescription}
                </p>

                <ul className="mt-4 mb-6 flex-1 space-y-2 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-700">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 font-bold text-slate-400"
                      >
                        ·
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenProModal(plan.id)}
                  className={`mt-auto inline-flex h-10 w-full items-center justify-center rounded-lg px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E293B] focus-visible:ring-offset-1 ${
                    isPopular
                      ? 'bg-[#1E293B] text-white hover:bg-[#0F172A]'
                      : 'border border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-[#F8FAFC]'
                  }`}
                >
                  {copy.pricing.ctaBtn}
                </button>
              </div>
            );
          })}
        </div>

        {/* 프리랜서·1인 사업자용 월 구독 슬림 배너 */}
        <div
          className={`mt-4 flex flex-col items-start justify-between gap-2.5 rounded-xl border bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 ${
            isFreelanceCategory ? 'border-slate-300' : 'border-slate-200'
          }`}
        >
          <p className="text-xs leading-relaxed text-slate-600 sm:text-[13px]">
            {copy.pricing.freelancerBanner.prompt}
          </p>
          <button
            type="button"
            onClick={() => onOpenProModal('pro_sub_9900')}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1E293B] underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E293B]"
          >
            <span>{copy.pricing.freelancerBanner.cta}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </aside>

      {/* 맞춤 제휴 안내 */}
      {affiliateBanner ?? null}
    </section>
  );
}
