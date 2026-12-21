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
    tagClass: 'bg-red-50 text-red-700',
  },
  MEDIUM: {
    code: 'WARNING',
    leftBarClass: 'border-l-2 border-l-amber-500',
    tagClass: 'bg-amber-50 text-amber-800',
  },
  LOW: {
    code: 'SAFE',
    leftBarClass: 'border-l-2 border-l-neutral-300',
    tagClass: 'bg-neutral-100 text-neutral-600',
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
    <article className="py-6 first:pt-2">
      {/* 상단: 위험도 라벨 + 조항 제목 (모노스페이스 번호 장식 없음) */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${style.tagClass}`}
        >
          {uiLang === 'en' ? style.code : reportCopy.riskLabels[clause.riskLevel]}
        </span>

        {clause.needsReview === true ? (
          <span className="inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
            {reportCopy.clause.needsReview}
          </span>
        ) : null}
      </div>

      <h3 className="mt-2.5 text-[15px] font-bold leading-snug tracking-tight text-[#141413] sm:text-base">
        {clause.clauseTitle}
      </h3>

      {/* 문제 조항 원문 인용 */}
      <div className="mt-3.5">
        <span className="text-xs font-medium text-neutral-500">
          {reportCopy.clause.originalQuoteLabel}
        </span>
        <blockquote
          className={`mt-1.5 bg-[#FAF9F6] py-3 pr-3.5 pl-3.5 text-xs leading-relaxed text-neutral-700 sm:text-[13px] ${style.leftBarClass}`}
        >
          <p className="whitespace-pre-line">{clause.originalText}</p>
          {translatedQuote ? (
            <p className="mt-2.5 border-t border-neutral-200/80 pt-2 text-xs leading-relaxed text-[#141413]">
              <span className="font-medium text-neutral-500">
                {reportCopy.clause.translatedQuoteLabel}:
              </span>{' '}
              {translatedQuote}
            </p>
          ) : null}
        </blockquote>
      </div>

      {/* 핵심 이유 */}
      <div className="mt-4">
        <span className="text-xs font-medium text-neutral-500">
          {reportCopy.clause.explanationLabel}
        </span>
        <p className="mt-1 text-sm leading-relaxed text-[#141413]">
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
