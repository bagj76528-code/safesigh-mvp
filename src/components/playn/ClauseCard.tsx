'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Gauge,
  MessageSquare,
} from 'lucide-react';
import { getLawDisplay, resolveVerifiedLaws } from '@/data/lawWhitelist';
import type {
  ClauseBadge,
  ClauseCheckCard,
  ClauseConfidence,
  UiLang,
} from '@/types/contract';
import { copyTextWithFallback } from '@/lib/clipboard';

const BADGE_STYLE_MAP: Record<
  ClauseBadge,
  {
    cardClass: string;
    pillClass: string;
    dotClass: string;
    quoteBoxClass: string;
    quoteTextClass: string;
  }
> = {
  '확인 필요': {
    cardClass: 'border-slate-200/90 hover:border-red-200/90',
    pillClass: 'bg-red-50 text-[#B91C1C] ring-1 ring-red-200/80',
    dotClass: 'bg-[#DC2626]',
    quoteBoxClass:
      'border-y border-r border-red-100/90 border-l-[3px] border-l-[#DC2626] bg-[#FEF2F2]/75',
    quoteTextClass: 'text-[#7F1D1D]',
  },
  참고: {
    cardClass: 'border-slate-200/90 hover:border-amber-200/90',
    pillClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80',
    dotClass: 'bg-amber-500',
    quoteBoxClass:
      'border-y border-r border-amber-100/90 border-l-[3px] border-l-amber-500 bg-amber-50/55',
    quoteTextClass: 'text-slate-800',
  },
};

const CONFIDENCE_META_MAP: Record<
  ClauseConfidence,
  { pillClass: string; helperKo: string; helperEn: string; labelEn: string }
> = {
  높음: {
    pillClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80',
    helperKo: '계약서 문구와 검수된 법령 기준이 비교적 분명하게 맞닿아 있어요.',
    helperEn:
      'The clause maps closely to a verified South Korean statutory reference.',
    labelEn: 'High',
  },
  보통: {
    pillClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80',
    helperKo: '실제 근무·거주 상황이나 특약 배경을 함께 확인할 필요가 있어요.',
    helperEn:
      'Check how this applies to your actual workplace or housing context.',
    labelEn: 'Medium',
  },
  '직접 확인 필요': {
    pillClass: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/90',
    helperKo: '문맥이나 관련 법령을 공식 기관·전문가와 직접 확인하시길 권장해요.',
    helperEn:
      'Please verify the context and relevant rules with an official agency or professional.',
    labelEn: 'Verify Directly',
  },
};

export interface ClauseCardProps {
  lang?: UiLang;
  clause: ClauseCheckCard;
  index?: number;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
  onScriptCopy?: () => void;
}

/**
 * Playn 5단 조항 확인 카드:
 * ① 계약서 원문 → ② 확인이 필요한 이유 → ③ 근거 조문(화이트리스트) → ④ 확신 정도 → ⑤ 물어볼 말
 */
export function ClauseCard({
  lang = 'ko',
  clause,
  index,
  onNotify,
  onScriptCopy,
}: ClauseCardProps) {
  const isEn = lang === 'en';
  const [tone, setTone] = useState<'default' | 'firm'>('default');
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const badgeStyle = BADGE_STYLE_MAP[clause.badge] ?? BADGE_STYLE_MAP['참고'];
  const confidenceMeta =
    CONFIDENCE_META_MAP[clause.confidence] ??
    CONFIDENCE_META_MAP['직접 확인 필요'];

  // 화이트리스트에 매핑된 검수 법령만 표시 (없는 ID는 이미 서버에서 제거, 클라이언트에서도 이중 차단)
  const verifiedLaws = resolveVerifiedLaws(clause.lawIds);
  const hasFirmScript = Boolean(clause.firmQuestionScript?.trim());
  const activeScript =
    tone === 'firm' && hasFirmScript
      ? clause.firmQuestionScript!.trim()
      : clause.questionScript;

  const formattedIndex =
    typeof index === 'number' ? String(index + 1).padStart(2, '0') : null;

  const handleCopyScript = async () => {
    const succeeded = await copyTextWithFallback(activeScript);
    if (succeeded) {
      setCopied(true);
      onScriptCopy?.();
      onNotify(
        isEn
          ? 'Question draft copied to clipboard.'
          : '물어볼 말이 클립보드에 복사되었습니다.',
        'success',
      );
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 2000);
    } else {
      onNotify(
        isEn
          ? 'Copy failed. Please select and copy the text manually.'
          : '복사에 실패했습니다. 문구를 직접 선택해 복사해 주세요.',
        'error',
      );
    }
  };

  const badgeLabel = isEn
    ? clause.badge === '확인 필요'
      ? 'Check Needed'
      : 'Reference'
    : clause.badge;

  return (
    <article
      className={`space-y-5 rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors sm:p-6 ${isEn ? 'break-normal' : 'break-keep'} ${badgeStyle.cardClass}`}
    >
      {/* 카드 상단: 인덱스 + 배지("확인 필요" | "참고") + 제목 */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {formattedIndex ? (
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
              {formattedIndex}
            </span>
          ) : null}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyle.pillClass}`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${badgeStyle.dotClass}`}
            />
            <span>{badgeLabel}</span>
          </span>
        </div>

        {clause.clauseTitle ? (
          <h3 className="mt-2.5 text-balance text-base font-bold leading-snug tracking-tight text-slate-950 sm:text-[17px]">
            {clause.clauseTitle}
          </h3>
        ) : null}
      </div>

      {/* 1단: 계약서 원문 하이라이트 */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500">
          <span className="font-mono tabular-nums text-slate-600">01</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{isEn ? 'Original Clause' : '계약서 원문'}</span>
        </p>
        <blockquote
          className={`rounded-r-xl rounded-l-[4px] px-4 py-3.5 text-[13px] leading-[1.7] sm:text-sm ${badgeStyle.quoteBoxClass}`}
        >
          <p
            className={`whitespace-pre-line font-semibold ${badgeStyle.quoteTextClass}`}
          >
            “{clause.quote}”
          </p>
        </blockquote>
      </div>

      {/* 2단: 확인이 필요한 이유 (쉬운 일상 한국어) */}
      <div className="space-y-1.5 border-t border-slate-100 pt-4">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500">
          <span className="font-mono tabular-nums text-slate-600">02</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{isEn ? 'Why It Matters' : '확인이 필요한 이유'}</span>
        </p>
        <p className="text-[15px] leading-[1.74] text-slate-800">
          {clause.reasonPlain}
        </p>
      </div>

      {/* 3단: 근거 조문 (검수된 화이트리스트 전용 — 0개일 때 미매핑 안내 배지) */}
      <div className="space-y-2 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500">
          <BookOpen
            className="h-3.5 w-3.5 shrink-0 text-[#1E3A5F]"
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums text-slate-600">03</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            {isEn
              ? 'Reference Law (Verified Whitelist)'
              : '근거 조문 (검수 목록 기준)'}
          </span>
        </div>

        {verifiedLaws.length > 0 ? (
          <ul className="space-y-2">
            {verifiedLaws.map((law) => {
              const display = getLawDisplay(law, lang);
              return (
                <li
                  key={law.id}
                  className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3.5 py-3 transition-colors hover:border-slate-300/80"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-bold tabular-nums text-slate-900">
                      {display.statuteName} {display.article}
                    </span>
                    <a
                      href={law.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-[#F4F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1"
                    >
                      <span>{isEn ? 'Official Law (KR)' : '국가법령정보센터'}</span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                  <p className="mt-1.5 text-xs leading-[1.68] text-slate-600">
                    {display.plainSummary}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
            <AlertCircle
              className="h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              {isEn
                ? 'Verify relevant law directly (official agency check recommended)'
                : '관련 법령 직접 확인 필요 (공식 기관 문의 권장)'}
            </span>
          </div>
        )}
      </div>

      {/* 4단: 확신 정도 */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl border border-slate-200/70 bg-slate-50/90 px-3.5 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <Gauge
            className="h-3.5 w-3.5 shrink-0 text-[#1E3A5F]"
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums text-slate-600">04</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{isEn ? 'Confidence' : '확신 정도'}</span>
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${confidenceMeta.pillClass}`}
        >
          {isEn ? confidenceMeta.labelEn : clause.confidence}
        </span>
        <span className="text-xs leading-relaxed text-slate-600">
          {isEn ? confidenceMeta.helperEn : confidenceMeta.helperKo}
        </span>
      </div>

      {/* 5단: 물어볼 말 ("확인 차 여쭙니다..." 기본 톤 — 메시지 준비 카드) */}
      <div className="overflow-hidden rounded-xl border border-[#1E3A5F]/18 bg-[#F4F7FA]">
        <div className="flex flex-col gap-2.5 border-b border-[#1E3A5F]/10 bg-white/75 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F]">
            <MessageSquare
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono tabular-nums">05</span>
            <span aria-hidden="true" className="text-[#1E3A5F]/40">
              ·
            </span>
            <span>{isEn ? 'What to Ask' : '물어볼 말'}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasFirmScript ? (
              <div
                role="tablist"
                aria-label={isEn ? 'Select question tone' : '확인 질문 톤 선택'}
                className="inline-flex w-full rounded-lg border border-slate-200/80 bg-slate-100/85 p-0.5 text-[11px] sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tone === 'default'}
                  onClick={() => {
                    setTone('default');
                    setCopied(false);
                  }}
                  className={`min-h-[32px] flex-1 rounded-md px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] sm:flex-none ${
                    tone === 'default'
                      ? 'bg-white font-semibold text-[#1E3A5F] shadow-2xs'
                      : 'font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isEn ? 'Polite (Default)' : '확인 질문형 (기본)'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tone === 'firm'}
                  onClick={() => {
                    setTone('firm');
                    setCopied(false);
                  }}
                  className={`min-h-[32px] flex-1 rounded-md px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] sm:flex-none ${
                    tone === 'firm'
                      ? 'bg-white font-semibold text-[#1E3A5F] shadow-2xs'
                      : 'font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isEn ? 'Clear Request' : '분명한 확인형'}
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1 sm:w-auto ${
                copied
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-[#1E3A5F]/25 bg-white text-[#1E3A5F] hover:border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Copied' : '복사됨'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Copy Script' : '물어볼 말 복사'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="px-4 py-4">
          <p className="whitespace-pre-line text-sm leading-[1.74] font-medium text-slate-900">
            “{activeScript}”
          </p>
        </div>
      </div>
    </article>
  );
}
