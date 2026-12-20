import type { AnalyzedClause, RiskLevel, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { MessageGenerator } from './MessageGenerator';

interface RiskStyle {
  code: 'DANGER' | 'WARNING' | 'SAFE';
  leftBarClass: string;
  tagClass: string;
}

const RISK_STYLE_MAP: Record<RiskLevel, RiskStyle> = {
  HIGH: {
    code: 'DANGER',
    leftBarClass: 'border-l-2 border-l-red-600',
    tagClass: 'border-red-200 bg-red-50 text-red-700',
  },
  MEDIUM: {
    code: 'WARNING',
    leftBarClass: 'border-l-2 border-l-amber-500',
    tagClass: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  LOW: {
    code: 'SAFE',
    leftBarClass: 'border-l-2 border-l-zinc-300',
    tagClass: 'border-zinc-200 bg-zinc-100 text-zinc-600',
  },
};

export interface ClauseCardProps {
  clause: AnalyzedClause;
  index: number;
  uiLang: UiLang;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
}

export function ClauseCard({
  clause,
  index,
  uiLang,
  onNotify,
}: ClauseCardProps) {
  const style = RISK_STYLE_MAP[clause.riskLevel];
  const reportCopy = I18N[uiLang].report;
  const hasMessage = Boolean(
    clause.politeMessage?.trim() || clause.firmMessage?.trim(),
  );
  const translatedQuote = clause.translatedOriginalText?.trim();
  const itemNumber = String(index + 1).padStart(2, '0');

  return (
    <article
      className={`bg-white px-4 py-4 sm:px-5 sm:py-5 ${style.leftBarClass}`}
    >
      {/* 상단: 번호 + 위험도 배지 + 조항 제목 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs font-medium tabular-nums text-zinc-400">
          {itemNumber}
        </span>

        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${style.tagClass}`}
        >
          {uiLang === 'en'
            ? style.code
            : `${style.code} · ${reportCopy.riskLabels[clause.riskLevel]}`}
        </span>

        {clause.needsReview === true ? (
          <span className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
            {reportCopy.clause.needsReview}
          </span>
        ) : null}
      </div>

      <h3 className="mt-2 text-sm font-semibold leading-snug tracking-tight text-zinc-900 sm:text-base">
        {clause.clauseTitle}
      </h3>

      {/* 블록 1: 문제 조항 원문 인용 */}
      <div className="mt-3">
        <span className="text-[11px] font-medium text-zinc-500">
          {reportCopy.clause.originalQuoteLabel}
        </span>
        <blockquote className="mt-1 rounded-md border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 text-xs leading-relaxed text-zinc-600 sm:text-[13px]">
          <p className="whitespace-pre-line">{clause.originalText}</p>
          {translatedQuote ? (
            <p className="mt-2 border-t border-zinc-200 pt-2 text-xs leading-relaxed text-zinc-800">
              <span className="font-medium text-zinc-500">
                {reportCopy.clause.translatedQuoteLabel}:
              </span>{' '}
              {translatedQuote}
            </p>
          ) : null}
        </blockquote>
      </div>

      {/* 블록 2: 핵심 이유 */}
      <div className="mt-3">
        <span className="text-[11px] font-medium text-zinc-500">
          {reportCopy.clause.explanationLabel}
        </span>
        <p className="mt-1 text-sm leading-relaxed text-zinc-800">
          {clause.plainExplanation}
        </p>
      </div>

      {/* 블록 3: 수정 요청 멘트 + 복사 */}
      {hasMessage ? (
        <MessageGenerator
          uiLang={uiLang}
          politeMessage={clause.politeMessage}
          politeMessageTranslation={clause.politeMessageTranslation}
          firmMessage={clause.firmMessage}
          firmMessageTranslation={clause.firmMessageTranslation}
          onNotify={onNotify}
        />
      ) : null}
    </article>
  );
}
