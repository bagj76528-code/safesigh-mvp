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
import type { ContractCategory } from '@/types/contract';

const FEATURE_OPTIONS = [
  'PDF 저장',
  '수정 특약 생성',
  '다중 페이지 업로드',
] as const;

export interface ProWaitlistModalProps {
  isOpen: boolean;
  contractCategory: ContractCategory;
  onClose: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function ProWaitlistModal({
  isOpen,
  contractCategory,
  onClose,
}: ProWaitlistModalProps) {
  const titleId = useId();
  const emailInputId = useId();
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, isSubmitting, isSubmitted, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    if (isSubmitting) return;
    setEmail('');
    setSelectedFeatures([]);
    setErrorMessage(null);
    setIsSubmitted(false);
    onClose();
  };

  const toggleFeature = (feature: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feature)
        ? prev.filter((item) => item !== feature)
        : [...prev, feature],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('이메일 주소를 입력해 주세요.');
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
          selectedFeatures,
          contractCategory,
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
            : '예약 처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';
        setErrorMessage(apiError);
        return;
      }

      setIsSubmitted(true);
    } catch {
      setErrorMessage('네트워크 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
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
          onClick={handleClose}
          disabled={isSubmitting}
          aria-label="모달 닫기"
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
              예약이 완료되었습니다!
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              예약이 완료되었습니다! 오픈 소식을 가장 먼저 전해드릴게요.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              확인
            </button>
          </div>
        ) : (
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>PRO 사전 신청 혜택</span>
            </span>

            <h3
              id={titleId}
              className="mt-3 pr-8 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
            >
              현재 결제 기능을 준비 중입니다!
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              이메일을 남겨주시면 정식 오픈 시{' '}
              <strong className="font-bold text-indigo-700">
                프리미엄 리포트 3회 무료 이용권
              </strong>
              을 가장 먼저 보내드릴게요.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* 이메일 입력 */}
              <div>
                <label
                  htmlFor={emailInputId}
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  이메일 주소 <span className="text-rose-600">*</span>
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
                  가장 필요한 기능{' '}
                  <span className="font-normal text-slate-400">(복수 선택 가능)</span>
                </legend>
                <div className="space-y-2">
                  {FEATURE_OPTIONS.map((feature) => {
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
                    <span>예약 중...</span>
                  </>
                ) : (
                  <span>3회 무료 이용권 예약하기</span>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
