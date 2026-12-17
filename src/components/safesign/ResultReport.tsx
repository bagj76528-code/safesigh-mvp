import type { ReactNode } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  FileWarning,
  Info,
  Pencil,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type {
  ContractAnalysisResult,
  ContractCategory,
  OverallStatus,
  UiLang,
} from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { ClauseCard } from './ClauseCard';
import {
  getRecommendedPlanInfo,
  type PricingPlanId,
} from './pricingPlans';

interface OverallBannerStyle {
  icon: LucideIcon;
  containerClass: string;
  badgeClass: string;
  iconWrapClass: string;
}

const OVERALL_STYLE_MAP: Record<OverallStatus, OverallBannerStyle> = {
  DANGER: {
    icon: ShieldAlert,
    containerClass: 'border-rose-200/80 bg-rose-50/75',
    badgeClass: 'bg-rose-600 text-white',
    iconWrapClass: 'bg-rose-100 text-rose-600 ring-1 ring-rose-200/70',
  },
  WARNING: {
    icon: AlertTriangle,
    containerClass: 'border-amber-200/80 bg-amber-50/75',
    badgeClass: 'bg-amber-500 text-white',
    iconWrapClass: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200/70',
  },
  SAFE: {
    icon: ShieldCheck,
    containerClass: 'border-emerald-200/80 bg-emerald-50/75',
    badgeClass: 'bg-emerald-600 text-white',
    iconWrapClass: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200/70',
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

  if (result.status !== 'OK') {
    const primaryMessage = copy.nonOkGuidance[result.status];

    return (
      <section aria-label={copy.guideSectionLabel} className="space-y-4">
        {isSample ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.sampleBadge}</span>
          </div>
        ) : null}

        <div className="rounded-2xl border border-amber-200/80 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
            <FileWarning className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            {primaryMessage}
          </h2>
          {result.summary.trim() ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {result.summary}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onNewAnalysis}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{copy.resetNewBtn}</span>
            </button>
            <button
              type="button"
              onClick={onEditAndReanalyze}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto"
            >
              <Pencil className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{copy.resetEditBtn}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const bannerStyle = OVERALL_STYLE_MAP[result.overallStatus];
  const bannerCopy = copy.overall[result.overallStatus];
  const BannerIcon = bannerStyle.icon;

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
    <section aria-label={copy.sectionLabel} className="space-y-5">
      {/* 상단 메타 배지 영역 (샘플 배지 + 적용 법률 기준 배지) */}
      {isSample || frameworkLabel ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {frameworkLabel ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
              <Scale className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              <span className="text-slate-400">{copy.frameworkBadgePrefix}:</span>
              <span className="text-slate-900">{frameworkLabel}</span>
            </div>
          ) : null}

          {isSample ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50/90 px-3 py-1.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              <span>{copy.sampleBadge}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 종합 안전 배너 */}
      <div
        className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${bannerStyle.containerClass}`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${bannerStyle.iconWrapClass}`}
          >
            <BannerIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-tight ${bannerStyle.badgeClass}`}
              >
                {bannerCopy.label}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {copy.overallHeading}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold leading-snug tracking-tight text-slate-900 sm:text-lg">
              {bannerCopy.headline}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {result.summary}
            </p>
          </div>
        </div>

        {/* 위험 / 주의 / 안전 비율 가로 진행 바 + 수치 카드 */}
        <div className="mt-5 rounded-2xl border border-white/80 bg-white/90 p-4 shadow-xs backdrop-blur-xs">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>{copy.distributionTitle}</span>
            <span className="tabular-nums text-slate-400">
              {copy.totalClauses(totalCount)}
            </span>
          </div>

          <div
            role="img"
            aria-label={copy.progressBarAria(high, medium, low)}
            className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            {high > 0 ? (
              <div
                style={{ width: `${highPct}%` }}
                className="h-full bg-rose-500 transition-all duration-300"
              />
            ) : null}
            {medium > 0 ? (
              <div
                style={{ width: `${mediumPct}%` }}
                className="h-full bg-amber-400 transition-all duration-300"
              />
            ) : null}
            {low > 0 ? (
              <div
                style={{ width: `${lowPct}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
              />
            ) : null}
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl bg-rose-50/70 px-2.5 py-2.5 text-center ring-1 ring-rose-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-rose-700">
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.riskLabels.HIGH}</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-rose-700 sm:text-xl">
                {high}
                {copy.countUnit ? (
                  <span className="ml-0.5 text-xs font-semibold">
                    {copy.countUnit}
                  </span>
                ) : null}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50/70 px-2.5 py-2.5 text-center ring-1 ring-amber-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.riskLabels.MEDIUM}</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-800 sm:text-xl">
                {medium}
                {copy.countUnit ? (
                  <span className="ml-0.5 text-xs font-semibold">
                    {copy.countUnit}
                  </span>
                ) : null}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2.5 text-center ring-1 ring-emerald-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.riskLabels.LOW}</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-700 sm:text-xl">
                {low}
                {copy.countUnit ? (
                  <span className="ml-0.5 text-xs font-semibold">
                    {copy.countUnit}
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 요약 카드 하단 인라인 면책 고지 */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-100/80 px-4 py-3 text-xs leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-slate-700">
            {copy.inlineDisclaimerPrefix}
          </strong>{' '}
          {copy.inlineDisclaimerBody}
        </p>
      </div>

      {/* 조항 카드 리스트 (서버 정렬 순서 그대로 유지) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-800">
            {copy.clausesHeading}
          </h3>
          <span className="text-xs font-semibold text-slate-400">
            {copy.clausesSortMeta(result.clauses.length)}
          </span>
        </div>

        {result.clauses.length > 0 ? (
          <div className="space-y-4">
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
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
            {copy.emptyClauses}
          </div>
        )}
      </div>

      {/* 타깃별 3단계 플랜 선택 카드 섹션 (수요 검증) */}
      <aside
        aria-label={copy.pricing.sectionLabel}
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>{copy.pricing.badge}</span>
          </span>
          <h3 className="mt-2.5 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {copy.pricing.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            {copy.pricing.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {copy.pricing.plans.map((plan) => {
            const isRecommended = plan.id === recommended.planId;
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-4 transition-all ${
                  isRecommended
                    ? 'border-indigo-500 bg-indigo-50/30 shadow-sm ring-1 ring-indigo-500/20'
                    : 'border-slate-200/90 bg-slate-50/40'
                }`}
              >
                <div className="flex min-h-[24px] items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {plan.name}
                  </span>
                  {isRecommended ? (
                    <span className="shrink-0 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {recommendedBadgeText}
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline gap-1.5">
                  <span className="text-xl font-extrabold tracking-tight text-slate-900">
                    {plan.price}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    / {plan.unit}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {plan.targetDescription}
                </p>

                <ul className="mt-3.5 mb-5 flex-1 space-y-2 border-t border-slate-200/70 pt-3.5">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-xs leading-snug text-slate-700"
                    >
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isRecommended
                            ? 'text-indigo-600'
                            : 'text-emerald-600'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenProModal(plan.id)}
                  className={`mt-auto inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
                    isRecommended
                      ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.pricing.ctaBtn}</span>
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 맞춤 제휴 배너 (3단계 플랜 카드 바로 아래, 재분석 버튼 위) */}
      {affiliateBanner ?? null}

      {/* 하단 재분석 버튼 영역 */}
      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex h-12 w-full flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4 text-indigo-300" aria-hidden="true" />
          <span>{copy.resetNewBtn}</span>
        </button>

        <button
          type="button"
          onClick={onEditAndReanalyze}
          className="inline-flex h-12 w-full flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <Pencil className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>{copy.resetEditBtn}</span>
        </button>
      </div>
    </section>
  );
}
