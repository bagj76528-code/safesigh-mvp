import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Languages,
  type LucideIcon,
} from 'lucide-react';
import type { AnalyzedClause, RiskLevel, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { MessageGenerator } from './MessageGenerator';

interface RiskStyle {
  icon: LucideIcon;
  badgeClass: string;
  accentBorderClass: string;
}

const RISK_STYLE_MAP: Record<RiskLevel, RiskStyle> = {
  HIGH: {
    icon: AlertOctagon,
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    accentBorderClass: 'border-l-rose-500',
  },
  MEDIUM: {
    icon: AlertTriangle,
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    accentBorderClass: 'border-l-amber-500',
  },
  LOW: {
    icon: CheckCircle2,
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    accentBorderClass: 'border-l-emerald-500',
  },
};

export interface ClauseCardProps {
  clause: AnalyzedClause;
  uiLang: UiLang;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
}

export function ClauseCard({ clause, uiLang, onNotify }: ClauseCardProps) {
  const style = RISK_STYLE_MAP[clause.riskLevel];
  const RiskIcon = style.icon;
  const reportCopy = I18N[uiLang].report;
  const hasMessage = Boolean(
    clause.politeMessage?.trim() || clause.firmMessage?.trim(),
  );
  const translatedQuote = clause.translatedOriginalText?.trim();

  return (
    <article
      className={`rounded-2xl border border-slate-200/80 border-l-4 bg-white p-5 shadow-sm transition-shadow hover:shadow-md/40 sm:p-6 ${style.accentBorderClass}`}
    >
      {/* 배지 영역 */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${style.badgeClass}`}
        >
          <RiskIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{reportCopy.riskLabels[clause.riskLevel]}</span>
        </span>

        {clause.needsReview === true ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{reportCopy.clause.needsReview}</span>
          </span>
        ) : null}
      </div>

      {/* 조항 제목 */}
      <h3 className="mt-3 text-base font-bold leading-snug tracking-tight text-slate-900 sm:text-[17px]">
        {clause.clauseTitle}
      </h3>

      {/* 계약서 원문 인용구 박스 (+ 교차 언어 해석) */}
      <blockquote className="mt-3.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-600">
        <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-slate-400">
          {reportCopy.clause.originalQuoteLabel}
        </span>
        <p className="whitespace-pre-line">{clause.originalText}</p>

        {translatedQuote ? (
          <div className="mt-3 border-t border-slate-200/80 pt-2.5">
            <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{reportCopy.clause.translatedQuoteLabel}</span>
            </span>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-[13px]">
              {translatedQuote}
            </p>
          </div>
        ) : null}
      </blockquote>

      {/* 쉬운 말 해설 */}
      <div className="mt-4">
        <span className="mb-1 block text-[11px] font-semibold tracking-wide text-indigo-600">
          {reportCopy.clause.explanationLabel}
        </span>
        <p className="text-sm leading-relaxed text-slate-800 sm:text-[15px]">
          {clause.plainExplanation}
        </p>
      </div>

      {/* 수정 요청 메시지 생성기 (HIGH/MEDIUM 등 메시지가 있을 때만 렌더링) */}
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
