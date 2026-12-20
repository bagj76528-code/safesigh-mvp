'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { AlertCircle, Check, Loader2, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[1px]"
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
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-zinc-200 bg-white p-5"
      >
        <button
          type="button"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
          disabled={isSubmitting}
          aria-label={copy.closeAria}
          className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {isSubmitted ? (
          <div className="py-3">
            <span className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700">
              REGISTERED
            </span>
            <h3
              id={titleId}
              className="mt-2.5 text-base font-semibold text-zinc-900"
            >
              {copy.doneTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
              {copy.doneBody(
                activeLocalizedPlan.name,
                activeLocalizedPlan.price,
              )}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex h-9 w-full items-center justify-center rounded-md bg-zinc-900 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            >
              {copy.confirmBtn}
            </button>
          </div>
        ) : (
          <div>
            <span className="font-mono text-[11px] font-medium text-zinc-500 uppercase">
              {copy.badge}
            </span>

            <h3
              id={titleId}
              className="mt-1 pr-8 text-base font-semibold tracking-tight text-zinc-900"
            >
              {copy.title}
            </h3>

            <p className="mt-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs leading-relaxed text-zinc-600">
              {copy.mvpNotice}
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <fieldset>
                <legend className="mb-1.5 text-xs font-medium text-zinc-700">
                  {copy.planLegend} <span className="text-red-600">*</span>
                </legend>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {localizedPlans.map((plan) => {
                    const isChecked = selectedPlanId === plan.id;
                    return (
                      <label
                        key={plan.id}
                        className={`flex min-h-[46px] cursor-pointer flex-row items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors sm:flex-col sm:items-start sm:justify-center sm:gap-0.5 ${
                          isChecked
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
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
                        <span className="text-xs font-medium">
                          {plan.shortLabel}
                        </span>
                        <span
                          className={`text-[11px] ${
                            isChecked ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {plan.unit}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor={emailInputId}
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  {copy.emailLabel} <span className="text-red-600">*</span>
                </label>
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
                  className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/10 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <fieldset>
                <legend className="mb-1.5 text-xs font-medium text-zinc-700">
                  {copy.featuresLegend}{' '}
                  <span className="font-normal text-zinc-400">
                    {copy.featuresOptional}
                  </span>
                </legend>
                <div className="space-y-1.5">
                  {copy.featureOptions.map((feature) => {
                    const checked = selectedFeatures.includes(feature);
                    return (
                      <label
                        key={feature}
                        className={`flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          checked
                            ? 'border-zinc-900 bg-zinc-50 text-zinc-900'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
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
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                            checked
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {checked ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <span>{feature}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div aria-live="assertive">
                {errorMessage ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-zinc-900 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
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
