'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileText, Pencil, RotateCcw, Share2 } from 'lucide-react';
import { BRAND } from '@/config/brand';
import type { ContractAnalysisResult, OverallStatus } from '@/types/contract';
import { COPY } from '@/lib/i18n';
import { copyTextWithFallback } from '@/lib/clipboard';
import { BrandLogo } from '@/components/BrandLogo';
import { ClauseCard } from './ClauseCard';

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
  isSample: boolean;
  interestClicked?: boolean;
  onInterestClick?: () => void;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
  onScriptCopy?: () => void;
  onNewAnalysis: () => void;
  onEditAndReanalyze: () => void;
}

export function ResultReport({
  result,
  isSample,
  interestClicked = false,
  onInterestClick,
  onNotify,
  onScriptCopy,
  onNewAnalysis,
  onEditAndReanalyze,
}: ResultReportProps) {
  const copy = COPY.report;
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

  const questionEntries = result.clauses
    .map((clause, index) => ({
      title: clause.clauseTitle?.trim() || `확인 항목 ${index + 1}`,
      message: clause.questionScript?.trim() || '',
    }))
    .filter((item) => item.message.length > 0);

  const handleCopyAllReplies = async () => {
    if (questionEntries.length === 0) return;

    const combined = questionEntries
      .map((item, index) => `${index + 1}. [${item.title}]\n${item.message}`)
      .join('\n\n');

    const succeeded = await copyTextWithFallback(combined);
    if (succeeded) {
      setAllCopied(true);
      onScriptCopy?.();
      onNotify(copy.copyAllSuccessToast(questionEntries.length), 'success');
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
      typeof window !== 'undefined' ? window.location.href : BRAND.siteUrl;
    const shareText = copy.shareMessage(currentUrl);

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: BRAND.displayName,
          text: shareText,
          url: currentUrl,
        });
        onScriptCopy?.();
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
      onScriptCopy?.();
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

  const needCheckCount = result.clauses.filter(
    (card) => card.badge === '확인 필요',
  ).length;
  const referenceCount = result.clauses.filter(
    (card) => card.badge === '참고',
  ).length;
  const totalCount = needCheckCount + referenceCount;
  const needCheckPct = totalCount > 0 ? (needCheckCount / totalCount) * 100 : 0;
  const referencePct = totalCount > 0 ? (referenceCount / totalCount) * 100 : 0;

  const frameworkLabel =
    result.appliedJurisdictionLabel?.trim() || '대한민국 법령 참고 기준';

  return (
    <section aria-label={copy.sectionLabel} className="space-y-8">
      <div>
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

            <span className="text-xs text-slate-500">
              {copy.frameworkBadgePrefix}:{' '}
              <strong className="font-medium text-slate-800">
                {frameworkLabel}
              </strong>
            </span>
          </div>

          <h2 className="mt-3 text-balance text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {bannerCopy.headline}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {result.summary}
          </p>

          <div
            role="img"
            aria-label={`확인 필요 ${needCheckCount}건, 참고 ${referenceCount}건`}
            className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          >
            {needCheckCount > 0 ? (
              <div
                style={{ width: `${needCheckPct}%` }}
                className="h-full bg-red-600"
              />
            ) : null}
            {referenceCount > 0 ? (
              <div
                style={{ width: `${referencePct}%` }}
                className="h-full bg-amber-500"
              />
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-y border-slate-100 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="font-semibold text-slate-900">
              확인 필요 {needCheckCount}건 · 참고 {referenceCount}건
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-500">
              {copy.clausesSortMeta(result.clauses.length)}
            </span>
          </div>

          {questionEntries.length > 0 ? (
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
                  <Copy
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>{copy.copyAllBtn}</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {result.clauses.length > 0 ? (
          <div className="divide-y divide-slate-100 pt-2">
            {result.clauses.map((clause) => (
              <ClauseCard
                key={clause.id}
                clause={clause}
                onNotify={onNotify}
                onScriptCopy={onScriptCopy}
              />
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            {copy.emptyClauses}
          </div>
        )}

        {/* 결제·이메일 수집 없는 수요 측정 보조 CTA */}
        <div className="mt-5 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onInterestClick}
            aria-pressed={interestClicked}
            disabled={interestClicked}
            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
              interestClicked
                ? 'cursor-default border-[#1E3A5F]/25 bg-[#F8FAFC] text-[#1E3A5F]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#1E3A5F] hover:bg-[#F8FAFC] hover:text-[#1E3A5F]'
            }`}
          >
            {interestClicked ? (
              <Check
                className="h-4 w-4 shrink-0 text-[#1E3A5F]"
                aria-hidden="true"
              />
            ) : (
              <FileText
                className="h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            )}
            <span>{copy.interestCta.buttonLabel}</span>
          </button>

          {interestClicked ? (
            <p
              role="status"
              aria-live="polite"
              className="mt-2.5 rounded-lg border border-[#1E3A5F]/15 bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[#1E3A5F]"
            >
              {copy.interestCta.noticeText}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-2.5 rounded-lg bg-[#F8FAFC] px-4 py-3.5 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 flex-1">
            <strong className="font-semibold text-slate-700">
              {copy.inlineDisclaimerPrefix}
            </strong>{' '}
            {copy.inlineDisclaimerBody}
          </p>
          <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <BrandLogo variant="mark" className="h-4 w-4 opacity-80" />
            <span>{BRAND.brandName}</span>
          </div>
        </div>
      </div>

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
              <Share2
                className="h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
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
    </section>
  );
}
