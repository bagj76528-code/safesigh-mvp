import type { AnalyzedClause, RiskLevel, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { MessageGenerator } from './MessageGenerator';

interface RiskStyle {
  code: 'DANGER' | 'WARNING' | 'SAFE';
  badgeClass: string;
  quoteBoxClass: string;
  quoteLabelClass: string;
}

const RISK_STYLE_MAP: Record<RiskLevel, RiskStyle> = {
  HIGH: {
    code: 'DANGER',
    badgeClass: 'bg-red-100 text-red-700',
    quoteBoxClass: 'bg-red-50/80 text-red-700 font-medium',
    quoteLabelClass: 'text-[#DC2626] font-semibold',
  },
  MEDIUM: {
    code: 'WARNING',
    badgeClass: 'bg-amber-100 text-amber-800',
    quoteBoxClass: 'bg-amber-50/70 text-slate-800',
    quoteLabelClass: 'text-amber-700 font-semibold',
  },
  LOW: {
    code: 'SAFE',
    badgeClass: 'bg-slate-100 text-slate-600',
    quoteBoxClass: 'bg-[#F8FAFC] text-slate-700',
    quoteLabelClass: 'text-slate-500 font-medium',
  },
};

export interface ClauseCardProps {
  clause: AnalyzedClause;
  uiLang: UiLang;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
}

export function ClauseCard({ clause, uiLang, onNotify }: ClauseCardProps) {
  const style = RISK_STYLE_MAP[clause.riskLevel];
  const reportCopy = I18N[uiLang].report;
  const hasMessage = Boolean(
    clause.politeMessage?.trim() || clause.firmMessage?.trim(),
  );
  const translatedQuote = clause.translatedOriginalText?.trim();

  return (
    <article className="py-7 first:pt-2">
      {/* 상단: 정돈된 위험도 배지 + 조항 제목 */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${style.badgeClass}`}
        >
          {uiLang === 'en' ? style.code : reportCopy.riskLabels[clause.riskLevel]}
        </span>

        {clause.needsReview === true ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {reportCopy.clause.needsReview}
          </span>
        ) : null}
      </div>

      <h3 className="mt-2.5 text-[15px] font-bold leading-snug tracking-tight text-slate-900 sm:text-base">
        {clause.clauseTitle}
      </h3>

      {/* 문제 조항 원문 인용 (빨간 밑줄 없이 연한 형광펜 하이라이트) */}
      <div className="mt-3.5">
        <span className={`text-xs ${style.quoteLabelClass}`}>
          {reportCopy.clause.originalQuoteLabel}
        </span>
        <blockquote
          className={`mt-1.5 rounded-lg px-3.5 py-3 text-xs leading-relaxed sm:text-[13px] ${style.quoteBoxClass}`}
        >
          <p className="whitespace-pre-line">{clause.originalText}</p>
          {translatedQuote ? (
            <p className="mt-2.5 border-t border-slate-200/70 pt-2 text-xs font-normal leading-relaxed text-slate-800">
              <span className="font-medium text-slate-500">
                {reportCopy.clause.translatedQuoteLabel}:
              </span>{' '}
              {translatedQuote}
            </p>
          ) : null}
        </blockquote>
      </div>

      {/* 핵심 이유 */}
      <div className="mt-4">
        <span className="text-xs font-medium text-slate-500">
          {reportCopy.clause.explanationLabel}
        </span>
        <p className="mt-1 text-sm leading-relaxed text-slate-800">
          {clause.plainExplanation}
        </p>
      </div>

      {/* 수정 요청 멘트 + 복사 */}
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
