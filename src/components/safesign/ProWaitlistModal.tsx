'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { toAnalyticsPlanKey, trackEvent } from '@/lib/analytics';
import {
  getPricingPlanById,
  type PricingPlanId,
} from './pricingPlans';

export interface ProWaitlistModalProps {
  isOpen: boolean;
  initialPlanId: PricingPlanId;
  contractCategory: ContractCategory;
  uiLang: UiLang;
  onClose: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

interface ProWaitlistModalDialogProps {
  initialPlanId: PricingPlanId;
  contractCategory: ContractCategory;
  uiLang: UiLang;
  onClose: () => void;
}

function ProWaitlistModalDialog({
  initialPlanId,
  contractCategory,
  uiLang,
  onClose,
}: ProWaitlistModalDialogProps) {
  const titleId = useId();
  const emailInputId = useId();
  const planRadioName = useId();
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const copy = I18N[uiLang].waitlistModal;
  const localizedPlans = I18N[uiLang].report.pricing.plans;

  const [selectedPlanId, setSelectedPlanId] =
    useState<PricingPlanId>(initialPlanId);
  const [email, setEmail] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    if (!isSubmitted) {
      emailInputRef.current?.focus();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, isSubmitted, onClose]);

  const toggleFeature = (feature: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feature)
        ? prev.filter((item) => item !== feature)
        : [...prev, feature],
    );
  };

  const canonicalPlan = getPricingPlanById(selectedPlanId);
  const activeLocalizedPlan =
    localizedPlans.find((plan) => plan.id === selectedPlanId) ??
    localizedPlans[1];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage(copy.emailRequiredError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          selected_plan: canonicalPlan.payloadValue,
          contract_type: contractCategory,
          contractCategory,
          ui_lang: uiLang,
          selectedFeatures,
        }),
      });

      let parsed: unknown = null;
      try {
        parsed = await response.json();
      } catch {
        parsed = null;
      }

      if (!response.ok) {
        const apiError =
          isRecord(parsed) && typeof parsed.error === 'string'
            ? parsed.error
            : copy.submitErrorFallback;
        setErrorMessage(apiError);
        return;
      }

      setIsSubmitted(true);
      trackEvent('pricing_waitlist_submitted', {
        plan: toAnalyticsPlanKey(selectedPlanId),
        uiLang,
      });
    } catch {
      setErrorMessage(copy.networkError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
          disabled={isSubmitting}
          aria-label={copy.closeAria}
          className="absolute top-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {isSubmitted ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3
              id={titleId}
              className="mt-4 text-lg font-bold tracking-tight text-slate-900"
            >
              {copy.doneTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {copy.doneBody(
                activeLocalizedPlan.name,
                activeLocalizedPlan.price,
              )}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              {copy.confirmBtn}
            </button>
          </div>
        ) : (
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              <span>{copy.badge}</span>
            </span>

            <h3
              id={titleId}
              className="mt-3 pr-8 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
            >
              {copy.title}
            </h3>

            <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200/70 sm:text-[13px]">
              {copy.mvpNotice}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* 3개 플랜 선택 라디오 그룹 */}
              <fieldset>
                <legend className="mb-2 text-xs font-semibold text-slate-700">
                  {copy.planLegend} <span className="text-rose-600">*</span>
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {localizedPlans.map((plan) => {
                    const isChecked = selectedPlanId === plan.id;
                    return (
                      <label
                        key={plan.id}
                        className={`flex min-h-[48px] cursor-pointer flex-row items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all sm:flex-col sm:items-start sm:justify-center sm:gap-0.5 ${
                          isChecked
                            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-500/20'
                            : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={planRadioName}
                          value={plan.id}
                          checked={isChecked}
                          disabled={isSubmitting}
                          onChange={() => setSelectedPlanId(plan.id)}
                          className="sr-only"
                        />
                        <span className="text-xs font-bold">
                          {plan.shortLabel}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            isChecked ? 'text-indigo-700' : 'text-slate-400'
                          }`}
                        >
                          {plan.unit}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* 이메일 입력 */}
              <div>
                <label
                  htmlFor={emailInputId}
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  {copy.emailLabel} <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={emailInputRef}
                    id={emailInputId}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="you@example.com"
                    className="h-12 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              {/* 선택 설문 체크박스 */}
              <fieldset>
                <legend className="mb-2 text-xs font-semibold text-slate-700">
                  {copy.featuresLegend}{' '}
                  <span className="font-normal text-slate-400">
                    {copy.featuresOptional}
                  </span>
                </legend>
                <div className="space-y-2">
                  {copy.featureOptions.map((feature) => {
                    const checked = selectedFeatures.includes(feature);
                    return (
                      <label
                        key={feature}
                        className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                          checked
                            ? 'border-indigo-300 bg-indigo-50/70 text-indigo-950'
                            : 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isSubmitting}
                          onChange={() => toggleFeature(feature)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                        <span>{feature}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* 에러 안내 */}
              <div aria-live="assertive">
                {errorMessage ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                ) : null}
              </div>

              {/* 제출 버튼 */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <span className="inline-flex animate-spin" aria-hidden="true">
                      <Loader2 className="h-4 w-4" />
                    </span>
                    <span>{copy.submittingBtn}</span>
                  </>
                ) : (
                  <span>{copy.submitBtn}</span>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProWaitlistModal({
  isOpen,
  initialPlanId,
  contractCategory,
  uiLang,
  onClose,
}: ProWaitlistModalProps) {
  if (!isOpen) return null;
  return (
    <ProWaitlistModalDialog
      key={`${initialPlanId}-${uiLang}`}
      initialPlanId={initialPlanId}
      contractCategory={contractCategory}
      uiLang={uiLang}
      onClose={onClose}
    />
  );
}
