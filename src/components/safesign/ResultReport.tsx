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
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type {
  AnalysisStatus,
  ContractAnalysisResult,
  ContractCategory,
  OverallStatus,
} from '@/types/contract';
import { ClauseCard } from './ClauseCard';
import {
  PRICING_PLANS,
  getRecommendedPlanInfo,
  type PricingPlanId,
} from './pricingPlans';

interface OverallBannerStyle {
  label: string;
  headline: string;
  icon: LucideIcon;
  containerClass: string;
  badgeClass: string;
  iconWrapClass: string;
}

const OVERALL_STYLE_MAP: Record<OverallStatus, OverallBannerStyle> = {
  DANGER: {
    label: '위험',
    headline: '서명 전 꼭 확인이 필요한 조항이 있어요',
    icon: ShieldAlert,
    containerClass: 'border-rose-200/80 bg-rose-50/75',
    badgeClass: 'bg-rose-600 text-white',
    iconWrapClass: 'bg-rose-100 text-rose-600 ring-1 ring-rose-200/70',
  },
  WARNING: {
    label: '주의 필요',
    headline: '모호하거나 조율이 필요한 조항이 있어요',
    icon: AlertTriangle,
    containerClass: 'border-amber-200/80 bg-amber-50/75',
    badgeClass: 'bg-amber-500 text-white',
    iconWrapClass: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200/70',
  },
  SAFE: {
    label: '비교적 안전',
    headline: '큰 독소조항은 발견되지 않았어요',
    icon: ShieldCheck,
    containerClass: 'border-emerald-200/80 bg-emerald-50/75',
    badgeClass: 'bg-emerald-600 text-white',
    iconWrapClass: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200/70',
  },
};

const NON_OK_GUIDANCE: Record<Exclude<AnalysisStatus, 'OK'>, string> = {
  UNREADABLE:
    '글자를 읽기 어려웠어요. 더 선명하게 다시 촬영하거나 텍스트로 붙여넣어 주세요.',
  NOT_A_CONTRACT:
    '계약서나 약관으로 보이지 않아요. 계약서 내용을 다시 확인해 주세요.',
};

export interface ResultReportProps {
  result: ContractAnalysisResult;
  category: ContractCategory;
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
  isSample,
  affiliateBanner,
  onNotify,
  onOpenProModal,
  onNewAnalysis,
  onEditAndReanalyze,
}: ResultReportProps) {
  if (result.status !== 'OK') {
    const primaryMessage = NON_OK_GUIDANCE[result.status];

    return (
      <section aria-label="분석 안내" className="space-y-4">
        {isSample ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>샘플 결과입니다</span>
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
              <span>다른 계약서 분석하기</span>
            </button>
            <button
              type="button"
              onClick={onEditAndReanalyze}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto"
            >
              <Pencil className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>현재 내용 수정해서 재분석</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const bannerStyle = OVERALL_STYLE_MAP[result.overallStatus];
  const BannerIcon = bannerStyle.icon;

  const { high, medium, low } = result.riskCount;
  const totalCount = high + medium + low;
  const highPct = totalCount > 0 ? (high / totalCount) * 100 : 0;
  const mediumPct = totalCount > 0 ? (medium / totalCount) * 100 : 0;
  const lowPct = totalCount > 0 ? (low / totalCount) * 100 : 0;

  return (
    <section aria-label="계약서 분석 리포트" className="space-y-5">
      {/* 샘플 체험 배지 */}
      {isSample ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/70 bg-indigo-50/80 px-4 py-2.5 text-xs font-semibold text-indigo-700">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>샘플 결과입니다</span>
          </span>
          <span className="font-normal text-indigo-600/80">
            실제 계약서를 입력하면 맞춤 분석을 받을 수 있어요
          </span>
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
                {bannerStyle.label}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                종합 진단 리포트
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold leading-snug tracking-tight text-slate-900 sm:text-lg">
              {bannerStyle.headline}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {result.summary}
            </p>
          </div>
        </div>

        {/* 위험 / 주의 / 안전 비율 가로 진행 바 + 수치 카드 */}
        <div className="mt-5 rounded-2xl border border-white/80 bg-white/90 p-4 shadow-xs backdrop-blur-xs">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>조항 위험도 분포</span>
            <span className="tabular-nums text-slate-400">
              총 {totalCount}개 조항 분석
            </span>
          </div>

          {/* 비율 프로그레스 바 */}
          <div
            role="img"
            aria-label={`위험 ${high}건, 주의 ${medium}건, 안전 ${low}건 비율`}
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

          {/* 위험 / 주의 / 안전 3칸 요약 */}
          <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl bg-rose-50/70 px-2.5 py-2.5 text-center ring-1 ring-rose-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-rose-700">
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>위험</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-rose-700 sm:text-xl">
                {high}
                <span className="ml-0.5 text-xs font-semibold">건</span>
              </p>
            </div>

            <div className="rounded-xl bg-amber-50/70 px-2.5 py-2.5 text-center ring-1 ring-amber-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>주의</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-800 sm:text-xl">
                {medium}
                <span className="ml-0.5 text-xs font-semibold">건</span>
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2.5 text-center ring-1 ring-emerald-100">
              <div className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>안전</span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-700 sm:text-xl">
                {low}
                <span className="ml-0.5 text-xs font-semibold">건</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 요약 카드 하단 인라인 면책 고지 */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-100/80 px-4 py-3 text-xs leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-slate-700">안내:</strong> 본 분석
          결과와 추천 멘트는 AI가 계약서 텍스트를 기반으로 생성한 참고용 정보이며,
          법률적 효력이나 전문가의 법률·노무 자문을 대체하지 않습니다. 실제 계약
          수정, 서명 및 분쟁 대응 시에는 반드시 변호사·공인노무사 등 전문가의 확인을
          거치시기 바랍니다.
        </p>
      </div>

      {/* 조항 카드 리스트 (서버 정렬 순서 그대로 유지) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-800">
            주요 조항 상세 분석
          </h3>
          <span className="text-xs font-semibold text-slate-400">
            위험도 높은 순 · {result.clauses.length}건
          </span>
        </div>

        {result.clauses.length > 0 ? (
          <div className="space-y-4">
            {result.clauses.map((clause) => (
              <ClauseCard
                key={clause.id}
                clause={clause}
                onNotify={onNotify}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
            특별히 표시할 조항이 발견되지 않았습니다.
          </div>
        )}
      </div>

      {/* 타깃별 3단계 플랜 선택 카드 섹션 (수요 검증) */}
      <aside
        aria-label="정식 버전 플랜 안내"
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>정식 오픈 예정 플랜</span>
          </span>
          <h3 className="mt-2.5 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            PDF 정리본과 변경점 대조 도구가 필요하신가요?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            내 상황에 맞는 플랜을 선택해 두시면 정식 오픈 시 얼리버드 혜택을 가장 먼저 보내드려요.
          </p>
        </div>

        {(() => {
          const recommended = getRecommendedPlanInfo(category);
          return (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {PRICING_PLANS.map((plan) => {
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
                          {recommended.badgeText}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2.5 flex items-baseline gap-1.5">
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
                      <span>이 플랜 오픈 알림 받기</span>
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </aside>

      {/* 맞춤 제휴 배너 (PRO 카드 바로 아래, 다시 분석하기 버튼 위) */}
      {affiliateBanner ?? null}

      {/* 하단 재분석 버튼 영역: 새 계약서 전체 초기화 + 현재 내용 수정 재분석 */}
      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex h-12 w-full flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4 text-indigo-300" aria-hidden="true" />
          <span>다른 계약서 분석하기</span>
        </button>

        <button
          type="button"
          onClick={onEditAndReanalyze}
          className="inline-flex h-12 w-full flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <Pencil className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>현재 내용 수정해서 재분석</span>
        </button>
      </div>
    </section>
  );
}
