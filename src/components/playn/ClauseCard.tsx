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
import { resolveVerifiedLaws } from '@/data/lawWhitelist';
import type {
  ClauseBadge,
  ClauseCheckCard,
  ClauseConfidence,
} from '@/types/contract';
import { copyTextWithFallback } from '@/lib/clipboard';

const BADGE_STYLE_MAP: Record<
  ClauseBadge,
  { pillClass: string; quoteBoxClass: string }
> = {
  '확인 필요': {
    pillClass: 'bg-red-100 text-red-700',
    quoteBoxClass: 'border-red-100 bg-red-50/70 text-red-900',
  },
  참고: {
    pillClass: 'bg-amber-100 text-amber-800',
    quoteBoxClass: 'border-amber-100 bg-amber-50/60 text-slate-800',
  },
};

const CONFIDENCE_META_MAP: Record<
  ClauseConfidence,
  { pillClass: string; helper: string }
> = {
  높음: {
    pillClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
    helper: '계약서 문구와 검수된 법령 기준이 비교적 분명하게 맞닿아 있어요.',
  },
  보통: {
    pillClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    helper: '실제 근무·거주 상황이나 특약 배경을 함께 확인할 필요가 있어요.',
  },
  '직접 확인 필요': {
    pillClass: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
    helper: '문맥이나 관련 법령을 공식 기관·전문가와 직접 확인하시길 권장해요.',
  },
};

export interface ClauseCardProps {
  clause: ClauseCheckCard;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
  onScriptCopy?: () => void;
}

/**
 * Playn 5단 조항 확인 카드:
 * ① 계약서 원문 → ② 확인이 필요한 이유 → ③ 근거 조문(화이트리스트) → ④ 확신 정도 → ⑤ 물어볼 말
 */
export function ClauseCard({
  clause,
  onNotify,
  onScriptCopy,
}: ClauseCardProps) {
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

  const handleCopyScript = async () => {
    const succeeded = await copyTextWithFallback(activeScript);
    if (succeeded) {
      setCopied(true);
      onScriptCopy?.();
      onNotify('물어볼 말이 클립보드에 복사되었습니다.', 'success');
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 2000);
    } else {
      onNotify('복사에 실패했습니다. 문구를 직접 선택해 복사해 주세요.', 'error');
    }
  };

  return (
    <article className="space-y-4 py-7 first:pt-2">
      {/* 카드 상단: 배지("확인 필요" | "참고") + 제목 */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyle.pillClass}`}
          >
            {clause.badge}
          </span>
        </div>

        {clause.clauseTitle ? (
          <h3 className="mt-2 text-[15px] font-bold leading-snug tracking-tight text-slate-900 sm:text-base">
            {clause.clauseTitle}
          </h3>
        ) : null}
      </div>

      {/* 1단: 계약서 원문 */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-500">1. 계약서 원문</p>
        <blockquote
          className={`rounded-lg border px-3.5 py-3 text-xs leading-relaxed sm:text-[13px] ${badgeStyle.quoteBoxClass}`}
        >
          <p className="whitespace-pre-line font-medium">{clause.quote}</p>
        </blockquote>
      </div>

      {/* 2단: 확인이 필요한 이유 (쉬운 일상 한국어) */}
      <div className="space-y-1">
        <p className="text-xs font-semibold text-slate-500">
          2. 확인이 필요한 이유
        </p>
        <p className="text-sm leading-relaxed text-slate-800">
          {clause.reasonPlain}
        </p>
      </div>

      {/* 3단: 근거 조문 (검수된 화이트리스트 전용 — 0개일 때 미매핑 안내 배지) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <BookOpen className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
          <span>3. 근거 조문 (검수 목록 기준)</span>
        </div>

        {verifiedLaws.length > 0 ? (
          <ul className="space-y-2">
            {verifiedLaws.map((law) => (
              <li
                key={law.id}
                className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {law.statuteName} {law.article}
                  </span>
                  <a
                    href={law.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A5F] hover:underline"
                  >
                    <span>국가법령정보센터 보기</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {law.plainSummary}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <AlertCircle
              className="h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>관련 법령 직접 확인 필요 (공식 기관 문의 권장)</span>
          </div>
        )}
      </div>

      {/* 4단: 확신 정도 */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Gauge className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
          <span>4. 확신 정도</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${confidenceMeta.pillClass}`}
          >
            {clause.confidence}
          </span>
          <span className="text-xs text-slate-500">{confidenceMeta.helper}</span>
        </div>
      </div>

      {/* 5단: 물어볼 말 ("확인 차 여쭙니다..." 기본 톤) */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <MessageSquare
              className="h-3.5 w-3.5 text-[#1E3A5F]"
              aria-hidden="true"
            />
            <span>5. 물어볼 말</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasFirmScript ? (
              <div className="inline-flex rounded-lg bg-[#F8FAFC] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTone('default');
                    setCopied(false);
                  }}
                  className={`h-7 rounded-md px-2.5 font-medium transition-colors ${
                    tone === 'default'
                      ? 'bg-white font-semibold text-[#1E3A5F]'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  확인 질문형 (기본)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTone('firm');
                    setCopied(false);
                  }}
                  className={`h-7 rounded-md px-2.5 font-medium transition-colors ${
                    tone === 'firm'
                      ? 'bg-white font-semibold text-[#1E3A5F]'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  분명한 확인형
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                copied
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>복사됨 ✓</span>
                </>
              ) : (
                <>
                  <Copy
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>물어볼 말 복사</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-[#F8FAFC] p-4">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-900">
            {activeScript}
          </p>
        </div>
      </div>
    </article>
  );
}
