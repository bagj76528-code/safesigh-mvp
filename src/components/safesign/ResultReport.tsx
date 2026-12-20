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
import {
  getRecommendedPlanInfo,
  type PricingPlanId,
} from './pricingPlans';

interface OverallDocumentStyle {
  tagClass: string;
}

const OVERALL_STYLE_MAP: Record<OverallStatus, OverallDocumentStyle> = {
  DANGER: {
    tagClass: 'border-red-200 bg-red-50 text-red-700',
  },
  WARNING: {
    tagClass: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  SAFE: {
    tagClass: 'border-zinc-200 bg-zinc-100 text-zinc-700',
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
        <div className="rounded-lg border border-zinc-200 bg-white p-5 sm:p-6">
          {isSample ? (
            <span className="mb-3 inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600">
              {copy.sampleBadge}
            </span>
          ) : null}

          <h2 className="text-base font-semibold text-zinc-900">
            {primaryMessage}
          </h2>
          {result.summary.trim() ? (
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              {result.summary}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onNewAnalysis}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.resetNewBtn}</span>
            </button>
            <button
              type="button"
              onClick={onEditAndReanalyze}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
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

  const recommended = getRecommendedPlanInfo(category);
  const recommendedBadgeText =
    category === 'FREELANCE'
      ? copy.pricing.freelanceBadge
      : copy.pricing.defaultBadge;

  const frameworkLabel = result.appliedJurisdictionLabel?.trim();

  return (
    <section aria-label={copy.sectionLabel} className="space-y-4">
      {/* 메인 진단 리포트 컨테이너 */}
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {/* 종합 헤더 */}
        <div className="border-b border-zinc-200 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${bannerStyle.tagClass}`}
              >
                {result.overallStatus} · {bannerCopy.label}
              </span>
              {isSample ? (
                <span className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600">
                  {copy.sampleBadge}
                </span>
              ) : null}
            </div>

            {frameworkLabel ? (
              <span className="font-mono text-[11px] text-zinc-500">
                {copy.frameworkBadgePrefix}:{' '}
                <strong className="font-medium text-zinc-800">
                  {frameworkLabel}
                </strong>
              </span>
            ) : null}
          </div>

          <h2 className="mt-2.5 text-base font-semibold tracking-tight text-zinc-900 sm:text-lg">
            {bannerCopy.headline}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            {result.summary}
          </p>

          {/* 위험도 분포 바 */}
          <div
            role="img"
            aria-label={copy.progressBarAria(high, medium, low)}
            className="mt-3.5 flex h-1.5 w-full overflow-hidden rounded-sm bg-zinc-100"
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
                className="h-full bg-zinc-400"
              />
            ) : null}
          </div>
        </div>

        {/* 상단 요약 바: 위험 N건 · 주의 M건 + 전체 협의 멘트 한 번에 복사 */}
        <div className="flex flex-col gap-2.5 border-b border-zinc-200 bg-zinc-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-semibold text-zinc-900">
              {copy.summaryQuickCount(high, medium)}
            </span>
            <span className="text-zinc-400">·</span>
            <span className="text-zinc-500">
              {copy.clausesSortMeta(result.clauses.length)}
            </span>
          </div>

          {negotiableClauses.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleCopyAllReplies()}
              className={`inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:w-auto ${
                allCopied
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              {allCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.copyAllDoneBtn}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  <span>{copy.copyAllBtn}</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {/* 번호별 조항 분석 리스트 */}
        {result.clauses.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {result.clauses.map((clause, index) => (
              <ClauseCard
                key={clause.id}
                clause={clause}
                index={index}
                uiLang={uiLang}
                onNotify={onNotify}
              />
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-zinc-500">
            {copy.emptyClauses}
          </div>
        )}

        {/* 인라인 면책 안내 + 브랜드 시그니처 */}
        <div className="flex flex-col gap-2.5 border-t border-zinc-200 bg-zinc-50/70 px-4 py-3 text-[11px] leading-relaxed text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="min-w-0 flex-1">
            <strong className="font-medium text-zinc-700">
              {copy.inlineDisclaimerPrefix}
            </strong>{' '}
            {copy.inlineDisclaimerBody}
          </p>
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-zinc-400">
            <SafeSignLogo variant="mark" className="h-4 w-4 opacity-75" />
            <span>SafeSign</span>
          </div>
        </div>
      </div>

      {/* 하단 액션 바: 친구 공유 · 다른 계약서 분석 · 수정 후 재분석 */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => void handleShareTool()}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
            shareCopied
              ? 'border-zinc-900 bg-zinc-900 text-white'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
          }`}
        >
          {shareCopied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.shareDoneBtn}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>{copy.shareBtn}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.resetNewBtn}</span>
        </button>

        <button
          type="button"
          onClick={onEditAndReanalyze}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
        >
          <Pencil className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <span>{copy.resetEditBtn}</span>
        </button>
      </div>

      {/* 타깃별 3단계 플랜 선택 카드 */}
      <aside
        aria-label={copy.pricing.sectionLabel}
        className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
      >
        <div className="border-b border-zinc-200 bg-zinc-50/70 px-4 py-3.5 sm:px-5">
          <span className="font-mono text-[11px] font-medium text-zinc-500 uppercase">
            {copy.pricing.badge}
          </span>
          <h3 className="mt-0.5 text-sm font-semibold text-zinc-900">
            {copy.pricing.title}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            {copy.pricing.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-zinc-200 md:grid-cols-3 md:divide-x md:divide-y-0">
          {copy.pricing.plans.map((plan) => {
            const isRecommended = plan.id === recommended.planId;
            return (
              <div
                key={plan.id}
                className={`flex flex-col p-4 ${
                  isRecommended ? 'bg-zinc-50/60' : 'bg-white'
                }`}
              >
                <div className="flex min-h-[22px] items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-900">
                    {plan.name}
                  </span>
                  {isRecommended ? (
                    <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {recommendedBadgeText}
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 flex flex-wrap items-baseline gap-1">
                  <span className="text-lg font-semibold tracking-tight text-zinc-900">
                    {plan.price}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    / {plan.unit}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  {plan.targetDescription}
                </p>

                <ul className="mt-3 mb-4 flex-1 space-y-1.5 border-t border-zinc-200 pt-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-xs leading-snug text-zinc-700"
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenProModal(plan.id)}
                  className={`mt-auto inline-flex h-8 w-full items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                    isRecommended
                      ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  {copy.pricing.ctaBtn}
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 맞춤 제휴 안내 */}
      {affiliateBanner ?? null}
    </section>
  );
}
