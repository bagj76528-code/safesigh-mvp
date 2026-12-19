'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  MessageSquareHeart,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  JURISDICTION_OPTIONS,
  type AnalyzeRequest,
  type ContractAnalysisResult,
  type ContractCategory,
  type JurisdictionOption,
  type UiLang,
} from '@/types/contract';
import { I18N, UI_LANG_STORAGE_KEY } from '@/lib/i18n';
import {
  toAnalyticsPlanKey,
  trackEvent,
  type AnalyticsInputType,
  type AnalyticsLimitScope,
} from '@/lib/analytics';
import { resizeImageToBase64 } from '@/utils/imageResize';
import SafeSignEmblem from '@/components/SafeSignEmblem';
import { AffiliateBanner } from '@/components/AffiliateBanner';
import { LegalModal, type LegalModalTab } from '@/components/LegalModal';
import {
  CategoryTabs,
  getCategoryTabId,
} from '@/components/safesign/CategoryTabs';
import {
  InputPanel,
  isPdfFile,
  type InputMode,
} from '@/components/safesign/InputPanel';
import { ResultReport } from '@/components/safesign/ResultReport';
import { ProWaitlistModal } from '@/components/safesign/ProWaitlistModal';
import {
  SamplePickerModal,
  categoryToSampleKey,
  findSampleByKey,
  type SampleContractOption,
  type SampleKey,
} from '@/components/safesign/SamplePickerModal';
import type { PricingPlanId } from '@/components/safesign/pricingPlans';
import { Toast, type ToastState } from '@/components/safesign/Toast';

type AnalysisPhase = 'idle' | 'loading' | 'success' | 'error';
type IntroStage = 'visible' | 'leaving' | 'hidden';

const CATEGORY_PANEL_ID = 'safesign-input-panel';
const BETA_FEEDBACK_FORM_URLS: Record<UiLang, string> = {
  ko: 'https://docs.google.com/forms/d/e/1FAIpQLSf6dJ4k-k0HmdD7fGdGfAWWzd-FC-sNRhGMToJs11VtnjrAjg/viewform',
  en: 'https://docs.google.com/forms/d/e/1FAIpQLSekj3-CvscSva1kNAbnSYUaI66U4fIw0FyCtKOD1kiI6lEZ4w/viewform',
};
const UI_LANG_EVENT = 'safesign-ui-lang-change';

function subscribeUiLang(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === UI_LANG_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(UI_LANG_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(UI_LANG_EVENT, callback);
  };
}

function getUiLangSnapshot(): UiLang {
  try {
    return window.localStorage.getItem(UI_LANG_STORAGE_KEY) === 'en'
      ? 'en'
      : 'ko';
  } catch {
    return 'ko';
  }
}

function getServerUiLangSnapshot(): UiLang {
  return 'ko';
}

function persistUiLang(nextLang: UiLang): void {
  try {
    window.localStorage.setItem(UI_LANG_STORAGE_KEY, nextLang);
  } catch {
    // private browsing 등으로 localStorage 접근 불가 시 무시
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UI_LANG_EVENT));
  }
}

function readFileAsBase64(file: File, uiLang: UiLang): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
      if (!base64) {
        reject(
          new Error(
            uiLang === 'en'
              ? 'Failed to read the PDF file. Please try again.'
              : 'PDF 파일을 읽는 데 실패했어요. 다시 시도해 주세요.',
          ),
        );
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => {
      reject(
        new Error(
          uiLang === 'en'
            ? 'An error occurred while reading the PDF file.'
            : 'PDF 파일을 읽는 중 오류가 발생했어요.',
        ),
      );
    };
    reader.readAsDataURL(file);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractApiError(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const errorValue = data.error;
  if (typeof errorValue === 'string' && errorValue.trim().length > 0) {
    return errorValue;
  }
  return null;
}

function extractRateLimitScope(data: unknown): AnalyticsLimitScope {
  if (isRecord(data) && data.limitScope === 'daily') {
    return 'daily';
  }
  return 'minute';
}

function getFriendlyRateLimitMessage(
  scope: AnalyticsLimitScope,
  uiLang: UiLang,
): string {
  if (scope === 'daily') {
    return uiLang === 'en'
      ? "You've reached today's free analysis limit (5/day). Please try again tomorrow."
      : '오늘 무료 분석 한도(5회)를 모두 사용했습니다. 내일 다시 이용해 주세요.';
  }
  return uiLang === 'en'
    ? 'Too many requests. Please wait a moment and try again.'
    : '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.';
}

function isContractAnalysisResult(
  data: unknown,
): data is ContractAnalysisResult {
  if (!isRecord(data)) return false;

  const validStatus =
    data.status === 'OK' ||
    data.status === 'UNREADABLE' ||
    data.status === 'NOT_A_CONTRACT';
  const validOverall =
    data.overallStatus === 'DANGER' ||
    data.overallStatus === 'WARNING' ||
    data.overallStatus === 'SAFE';

  if (!validStatus || !validOverall) return false;
  if (typeof data.summary !== 'string') return false;
  if (!Array.isArray(data.clauses)) return false;

  if (!isRecord(data.riskCount)) return false;
  const { high, medium, low } = data.riskCount;
  return (
    typeof high === 'number' &&
    typeof medium === 'number' &&
    typeof low === 'number'
  );
}

interface LangToggleProps {
  uiLang: UiLang;
  onChange: (lang: UiLang) => void;
  variant?: 'light' | 'dark';
}

function LangToggle({ uiLang, onChange, variant = 'light' }: LangToggleProps) {
  const isDark = variant === 'dark';
  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center rounded-full p-0.5 text-xs font-bold ${
        isDark
          ? 'border border-white/15 bg-white/10 text-slate-300'
          : 'border border-slate-200/90 bg-slate-100 text-slate-500'
      }`}
    >
      <button
        type="button"
        aria-pressed={uiLang === 'ko'}
        onClick={() => onChange('ko')}
        className={`min-h-[34px] min-w-[40px] rounded-full px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          uiLang === 'ko'
            ? isDark
              ? 'bg-white text-slate-950 shadow-xs'
              : 'bg-slate-900 text-white shadow-xs'
            : isDark
              ? 'hover:text-white'
              : 'hover:text-slate-900'
        }`}
      >
        KR
      </button>
      <button
        type="button"
        aria-pressed={uiLang === 'en'}
        onClick={() => onChange('en')}
        className={`min-h-[34px] min-w-[40px] rounded-full px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          uiLang === 'en'
            ? isDark
              ? 'bg-white text-slate-950 shadow-xs'
              : 'bg-slate-900 text-white shadow-xs'
            : isDark
              ? 'hover:text-white'
              : 'hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}

export default function SafeSignPage() {
  const uiLang = useSyncExternalStore(
    subscribeUiLang,
    getUiLangSnapshot,
    getServerUiLangSnapshot,
  );
  const dict = I18N[uiLang];
  const feedbackFormUrl = BETA_FEEDBACK_FORM_URLS[uiLang];

  const [introStage, setIntroStage] = useState<IntroStage>('visible');
  const [category, setCategory] = useState<ContractCategory>('LABOR');
  const [jurisdiction, setJurisdiction] = useState<JurisdictionOption>('AUTO');
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [contractText, setContractText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const [phase, setPhase] = useState<AnalysisPhase>('idle');
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [resultCategory, setResultCategory] = useState<ContractCategory>('LABOR');
  const [isSample, setIsSample] = useState(false);
  const [isSampleLoading, setIsSampleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isAgreed, setIsAgreed] = useState(false);
  const [sampleModal, setSampleModal] = useState<{
    isOpen: boolean;
    sampleKey: SampleKey;
  }>({ isOpen: false, sampleKey: 'labor' });
  const [proModal, setProModal] = useState<{
    isOpen: boolean;
    planId: PricingPlanId;
  }>({ isOpen: false, planId: 'pack3_6900' });
  const [legalModal, setLegalModal] = useState<{
    isOpen: boolean;
    tab: LegalModalTab;
  }>({ isOpen: false, tab: 'disclaimer' });
  const [inputResetSeq, setInputResetSeq] = useState(0);
  const [scrollToResultSeq, setScrollToResultSeq] = useState(0);

  const inputSectionRef = useRef<HTMLElement | null>(null);
  const loadingSectionRef = useRef<HTMLDivElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  const handleLanguageChange = useCallback((nextLang: UiLang) => {
    persistUiLang(nextLang);
  }, []);

  const openProModal = useCallback(
    (planId: PricingPlanId) => {
      setProModal({ isOpen: true, planId });
      trackEvent('pricing_modal_opened', {
        plan: toAnalyticsPlanKey(planId),
        uiLang,
      });
    },
    [uiLang],
  );

  const closeProModal = useCallback(() => {
    setProModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openLegalModal = useCallback((tab: LegalModalTab) => {
    setLegalModal({ isOpen: true, tab });
  }, []);

  const closeLegalModal = useCallback(() => {
    setLegalModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const dismissIntro = useCallback((openSamplePicker = false) => {
    setIntroStage('leaving');
    if (introTimerRef.current !== null) {
      clearTimeout(introTimerRef.current);
    }
    introTimerRef.current = setTimeout(() => {
      setIntroStage('hidden');
      introTimerRef.current = null;
      if (openSamplePicker) {
        setSampleModal({ isOpen: true, sampleKey: 'labor' });
      }
    }, 380);
  }, []);

  const handleImageSelect = useCallback((file: File) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setImageFile(file);

    if (isPdfFile(file)) {
      setImagePreviewUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setImagePreviewUrl(nextUrl);
  }, []);

  const handleImageRemove = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImageFile(null);
    setImagePreviewUrl(null);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  // 로딩 중 2초 간격으로 단계별 상태 문구 전환
  useEffect(() => {
    if (phase !== 'loading') return;

    const interval = setInterval(() => {
      setLoadingStepIndex((prev) => (prev + 1) % 3);
    }, 2000);

    return () => {
      clearInterval(interval);
    };
  }, [phase]);

  // 결과 준비 시 결과 영역으로 부드럽게 스크롤
  useEffect(() => {
    if (scrollToResultSeq === 0 || phase !== 'success' || !result) return;
    resultSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [scrollToResultSeq, phase, result]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
      if (introTimerRef.current !== null) {
        clearTimeout(introTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, variant: 'success' | 'error' = 'success') => {
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message, variant });

      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }

      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2000);
    },
    [],
  );

  // URL 쿼리 파라미터(?sample=labor|lease|freelance|terms) 진입 시 샘플 전용 모달만 오픈 (자동 분석 금지)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchedSample = findSampleByKey(params.get('sample'));
    if (!matchedSample) return;

    const timer = setTimeout(() => {
      setIntroStage('hidden');
      setSampleModal({ isOpen: true, sampleKey: matchedSample.key });
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const isLoading = phase === 'loading';
  const hasActiveInput =
    inputMode === 'text'
      ? contractText.trim().length > 0
      : imageFile !== null;
  const canAnalyze = hasActiveInput && isAgreed && !isLoading;

  const handleSampleExperience = () => {
    if (isLoading) return;
    setSampleModal({
      isOpen: true,
      sampleKey: categoryToSampleKey(category),
    });
  };

  interface HandleAnalyzeOptions {
    isSample?: boolean;
    category?: ContractCategory;
  }

  const handleAnalyze = async (
    overrideText?: string,
    options?: HandleAnalyzeOptions,
  ) => {
    const isSampleRun = options?.isSample === true;
    if (inFlightRef.current) return;

    if (isSampleRun) {
      if (!overrideText || overrideText.trim().length === 0) return;
    } else if (!canAnalyze) {
      return;
    }

    const effectiveCategory = options?.category ?? category;
    const inputType: AnalyticsInputType = isSampleRun
      ? 'sample'
      : inputMode === 'text'
        ? 'text'
        : imageFile && isPdfFile(imageFile)
          ? 'pdf'
          : 'image';

    trackEvent('analyze_started', {
      uiLang,
      jurisdiction,
      inputType,
    });

    inFlightRef.current = true;
    setLoadingStepIndex(0);
    setPhase('loading');
    setErrorMessage(null);
    setIsSampleLoading(isSampleRun);

    if (isSampleRun) {
      setTimeout(() => {
        loadingSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
    }

    try {
      const payload: AnalyzeRequest = {
        category: effectiveCategory,
        uiLang,
        jurisdiction,
      };

      if (isSampleRun && overrideText) {
        payload.contractText = overrideText.trim();
      } else if (inputMode === 'image') {
        if (!imageFile) {
          throw new Error(dict.inputCard.errors.missingFile);
        }
        if (isPdfFile(imageFile)) {
          const pdfBase64 = await readFileAsBase64(imageFile, uiLang);
          payload.imageBase64 = pdfBase64;
          payload.imageMimeType = 'application/pdf';
        } else {
          const resized = await resizeImageToBase64(imageFile);
          payload.imageBase64 = resized.base64Data;
          payload.imageMimeType = resized.mimeType;
        }
      } else {
        payload.contractText = contractText.trim();
      }

      let response: Response;
      try {
        response = await fetch('/api/analyze-contract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        setErrorMessage(dict.inputCard.errors.network);
        setPhase('error');
        return;
      }

      let parsedBody: unknown;
      try {
        parsedBody = await response.json();
      } catch {
        setErrorMessage(dict.inputCard.errors.network);
        setPhase('error');
        return;
      }

      if (!response.ok) {
        if (response.status === 429) {
          const limitScope = extractRateLimitScope(parsedBody);
          trackEvent('analyze_rate_limited', { uiLang, limitScope });
          const apiError = extractApiError(parsedBody);
          setErrorMessage(
            apiError ?? getFriendlyRateLimitMessage(limitScope, uiLang),
          );
          setPhase('error');
          return;
        }
        const apiError = extractApiError(parsedBody);
        setErrorMessage(apiError ?? dict.inputCard.errors.network);
        setPhase('error');
        return;
      }

      if (!isContractAnalysisResult(parsedBody)) {
        setErrorMessage(dict.inputCard.errors.network);
        setPhase('error');
        return;
      }

      trackEvent('analyze_completed', {
        uiLang,
        detectedFramework: parsedBody.appliedJurisdiction ?? 'UNKNOWN',
        dangerCount: parsedBody.riskCount.high,
        warningCount: parsedBody.riskCount.medium,
      });

      setResult(parsedBody);
      setResultCategory(effectiveCategory);
      setIsSample(isSampleRun);
      setPhase('success');
      setScrollToResultSeq((prev) => prev + 1);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : dict.inputCard.errors.network;
      setErrorMessage(message);
      setPhase('error');
    } finally {
      setLoadingStepIndex(0);
      setIsSampleLoading(false);
      inFlightRef.current = false;
    }
  };

  // 샘플 전용 모달에서 [이 샘플로 분석하기] 클릭 시 메인 입력창을 건드리지 않고 독립 분석 시작
  const handleAnalyzeSampleFromModal = (
    sampleText: string,
    sample: SampleContractOption,
  ) => {
    setSampleModal((prev) => ({ ...prev, isOpen: false }));
    void handleAnalyze(sampleText, {
      isSample: true,
      category: sample.category,
    });
  };

  // 다른 계약서 분석하기: 입력·파일·미리보기·동의·법률기준·결과 모두 완전 초기화 후 최상단 이동
  const handleNewAnalysis = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setContractText('');
    setImageFile(null);
    setImagePreviewUrl(null);
    setJurisdiction('AUTO');
    setResult(null);
    setIsSample(false);
    setErrorMessage(null);
    setPhase('idle');
    setIsAgreed(false);
    setInputResetSeq((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // 현재 내용 수정해서 재분석: 기존 입력값은 유지하고 결과만 닫아 입력 화면으로 이동
  const handleEditAndReanalyze = useCallback(() => {
    setResult(null);
    setIsSample(false);
    setErrorMessage(null);
    setPhase('idle');
    inputSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const currentLoadingMessage =
    dict.inputCard.loadingSteps[loadingStepIndex] ??
    dict.inputCard.loadingSteps[0];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 font-sans text-slate-900">
      {/* 풀스크린 인트로(스플래시) 화면 */}
      {introStage !== 'hidden' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dict.intro.dialogLabel}
          className={`fixed inset-0 z-50 flex min-h-screen flex-col items-center justify-center overflow-y-auto bg-slate-950 px-6 py-10 text-center text-white transition-opacity duration-300 ${
            introStage === 'leaving'
              ? 'pointer-events-none opacity-0'
              : 'opacity-100'
          }`}
        >
          {/* 인트로 우측 상단 한/영 전환 토글 */}
          <div className="absolute top-5 right-5 z-20">
            <LangToggle
              uiLang={uiLang}
              onChange={handleLanguageChange}
              variant="dark"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(99,102,241,0.22),rgba(15,23,42,0)_62%)]"
          />

          <div className="relative z-10 flex w-full max-w-md flex-col items-center">
            <div className="mb-8 sm:mb-10">
              <SafeSignEmblem className="h-44 w-44 sm:h-52 sm:w-52" />
            </div>

            <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-[11px] font-semibold tracking-widest text-indigo-200">
              {dict.intro.badge}
            </span>

            <h2 className="mt-4 flex items-baseline justify-center gap-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              <span>SafeSign</span>
              <span className="text-xl font-bold text-slate-300 sm:text-2xl">
                {dict.brandSub}
              </span>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {dict.intro.headline}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              {dict.intro.subline}
            </p>

            <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
              <button
                type="button"
                onClick={() => dismissIntro(false)}
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-slate-950 shadow-lg shadow-indigo-950/40 transition-all hover:bg-slate-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-[15px]"
              >
                <span>{dict.intro.startBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => dismissIntro(true)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-indigo-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                <span>{dict.intro.sampleBtn}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 상단 고정 글래스 헤더 + KR | EN 토글 */}
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm ring-1 ring-slate-900/10">
              <ShieldCheck className="h-5 w-5 text-indigo-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="flex items-baseline gap-1.5 text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                <span>SafeSign</span>
                <span className="text-sm font-bold text-slate-500 sm:text-base">
                  {dict.brandSub}
                </span>
              </h1>
              <p className="truncate text-xs text-slate-500 sm:text-[13px]">
                {dict.subtitle}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <LangToggle uiLang={uiLang} onChange={handleLanguageChange} />
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* 입력 카드 */}
        <section
          ref={inputSectionRef}
          aria-label={dict.inputCard.sectionLabel}
          className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          {/* 상단 타이틀 + 샘플 체험 버튼 */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {dict.inputCard.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                {dict.inputCard.subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleSampleExperience}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-[13px]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <span className="whitespace-nowrap">
                {dict.inputCard.sampleBtn}
              </span>
            </button>
          </div>

          <div className="mt-6 space-y-5">
            <CategoryTabs
              selected={category}
              uiLang={uiLang}
              onChange={setCategory}
              panelId={CATEGORY_PANEL_ID}
              disabled={isLoading}
            />

            {/* 개인정보 마스킹 권고 배너 (업로드/입력 영역 바로 상단) */}
            <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-xs ring-1 ring-indigo-100">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 sm:text-sm">
                  {dict.inputCard.maskingTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {dict.inputCard.maskingBody}
                </p>
              </div>
            </div>

            <div
              id={CATEGORY_PANEL_ID}
              role="tabpanel"
              aria-labelledby={getCategoryTabId(category)}
            >
              <InputPanel
                key={inputResetSeq}
                category={category}
                uiLang={uiLang}
                inputMode={inputMode}
                onInputModeChange={setInputMode}
                contractText={contractText}
                onContractTextChange={setContractText}
                imageFile={imageFile}
                imagePreviewUrl={imagePreviewUrl}
                fileInputRef={fileInputRef}
                onImageSelect={handleImageSelect}
                onImageRemove={handleImageRemove}
                disabled={isLoading}
              />
            </div>

            {/* 적용 법률 기준(Jurisdiction) 선택기 */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Scale className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  <span>{dict.inputCard.jurisdictionLabel}</span>
                </div>
                <span className="text-[11px] text-slate-500">
                  {dict.inputCard.jurisdictionHint}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label={dict.inputCard.jurisdictionLabel}
                className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
              >
                {JURISDICTION_OPTIONS.map((option) => {
                  const isSelected = jurisdiction === option;
                  const optionCopy = dict.inputCard.jurisdictions[option];
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      title={optionCopy.label}
                      disabled={isLoading}
                      onClick={() => setJurisdiction(option)}
                      className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSelected
                          ? 'border-indigo-500 bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-500/20'
                          : 'border-slate-200/80 bg-white/70 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      <span className="whitespace-nowrap">
                        {optionCopy.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              {jurisdiction === 'AUTO' ? (
                <p className="mt-2 text-[11px] text-slate-500">
                  {dict.inputCard.jurisdictions.AUTO.label}
                </p>
              ) : null}
            </div>

            {/* 에러 안내 박스 */}
            <div aria-live="assertive">
              {phase === 'error' && errorMessage ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-700"
                >
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
              ) : null}
            </div>

            {/* 필수 동의 체크박스 (분석 시작 버튼 바로 위) */}
            <div
              className={`rounded-2xl border p-3.5 transition-colors sm:p-4 ${
                isAgreed
                  ? 'border-indigo-300 bg-indigo-50/40'
                  : hasActiveInput
                    ? 'border-amber-300/90 bg-amber-50/50'
                    : 'border-slate-200/90 bg-slate-50/70'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isAgreed}
                  aria-labelledby="safesign-consent-label"
                  disabled={isLoading}
                  onClick={() => setIsAgreed((prev) => !prev)}
                  className="mt-0.5 -m-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                      isAgreed
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isAgreed ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : null}
                  </span>
                </button>

                <div className="min-w-0 flex-1 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                  <span
                    id="safesign-consent-label"
                    onClick={() => {
                      if (!isLoading) setIsAgreed((prev) => !prev);
                    }}
                    className="cursor-pointer select-none"
                  >
                    <strong className="font-bold text-indigo-700">
                      {dict.inputCard.consentPrefix}
                    </strong>{' '}
                    {dict.inputCard.consentBody}
                  </span>{' '}
                  <button
                    type="button"
                    onClick={() => openLegalModal('privacy')}
                    className="inline font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-2 transition-colors hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    {dict.inputCard.consentDetails}
                  </button>
                </div>
              </div>

              {hasActiveInput && !isAgreed && !isLoading ? (
                <p className="mt-2 pl-8 text-[11px] font-medium text-amber-800">
                  {dict.inputCard.consentRequiredHint}
                </p>
              ) : null}
            </div>

            {/* 메인 CTA 버튼 + 단계별 로딩 표시 */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={!canAnalyze}
                aria-busy={isLoading}
                onClick={() => void handleAnalyze()}
                className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none sm:text-[15px]"
              >
                {isLoading ? (
                  <>
                    <span
                      className="inline-flex animate-spin"
                      aria-hidden="true"
                    >
                      <Loader2 className="h-5 w-5 text-indigo-300" />
                    </span>
                    <span className="truncate">{currentLoadingMessage}</span>
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5 text-indigo-300" aria-hidden="true" />
                    <span>{dict.inputCard.analyzeBtn}</span>
                  </>
                )}
              </button>

              {isLoading ? (
                <div
                  className="flex items-center justify-center gap-1.5 pt-0.5"
                  aria-hidden="true"
                >
                  {dict.inputCard.loadingSteps.map((step, index) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        index === loadingStepIndex
                          ? 'w-6 bg-indigo-600'
                          : 'w-1.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              ) : null}

              <div aria-live="polite" aria-atomic="true" className="sr-only">
                {isLoading ? currentLoadingMessage : ''}
              </div>
            </div>
          </div>
        </section>

        {/* 샘플 분석 진행 상태 카드 (메인 입력창과 분리되어 진행 상황 표시) */}
        {isLoading && isSampleLoading ? (
          <div
            ref={loadingSectionRef}
            role="status"
            aria-live="polite"
            className="scroll-mt-24 rounded-3xl border border-indigo-200/80 bg-white p-6 text-center shadow-sm"
          >
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <span>{uiLang === 'en' ? '🧪 Analyzing Sample Contract' : '🧪 샘플 계약서 분석 중'}</span>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2.5 text-sm font-bold text-slate-900 sm:text-base">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
              <span>{currentLoadingMessage}</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {uiLang === 'en'
                ? 'Your main contract editor remains completely untouched.'
                : '메인 화면의 실제 계약서 입력창은 그대로 유지됩니다.'}
            </p>
          </div>
        ) : null}

        {/* 결과 리포트 섹션 */}
        {phase === 'success' && result ? (
          <div ref={resultSectionRef} className="scroll-mt-24 space-y-5">
            <ResultReport
              result={result}
              category={resultCategory}
              uiLang={uiLang}
              isSample={isSample}
              affiliateBanner={
                <AffiliateBanner
                  category={resultCategory}
                  status={result.overallStatus}
                  uiLang={uiLang}
                  onNotify={showToast}
                />
              }
              onNotify={showToast}
              onOpenProModal={openProModal}
              onNewAnalysis={handleNewAnalysis}
              onEditAndReanalyze={handleEditAndReanalyze}
            />

            {/* 분석 결과 최하단 베타 피드백 배너 카드 */}
            <aside
              aria-label={dict.feedback.sectionLabel}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-500">
                    <MessageSquareHeart
                      className="h-3.5 w-3.5 text-indigo-500"
                      aria-hidden="true"
                    />
                    <span>{dict.feedback.badge}</span>
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold leading-snug tracking-tight text-slate-800 sm:text-[15px]">
                    {dict.feedback.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
                    {dict.feedback.description}
                  </p>
                </div>

                <a
                  href={feedbackFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('feedback_form_clicked', {
                      location: 'result_banner',
                      uiLang,
                    })
                  }
                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto sm:text-[13px]"
                >
                  <span>{dict.feedback.ctaBtn}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </aside>
          </div>
        ) : null}
      </main>

      {/* 하단 전역 푸터 */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-3xl space-y-3 px-4 py-6 text-center sm:px-6">
          <p className="text-xs leading-relaxed text-slate-500">
            {dict.footer.disclaimer}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => openLegalModal('disclaimer')}
              className="inline-flex min-h-[44px] items-center px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              {dict.footer.disclaimerLink}
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="inline-flex min-h-[44px] items-center px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              {dict.footer.privacyLink}
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <a
              href={feedbackFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('feedback_form_clicked', {
                  location: 'footer',
                  uiLang,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-1 px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <span>{dict.footer.feedbackLink}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* 샘플 계약서 전용 체험 모달 */}
      <SamplePickerModal
        isOpen={sampleModal.isOpen}
        initialSampleKey={sampleModal.sampleKey}
        uiLang={uiLang}
        isLoading={isLoading}
        onAnalyzeSample={handleAnalyzeSampleFromModal}
        onClose={() =>
          setSampleModal((prev) => ({ ...prev, isOpen: false }))
        }
      />

      {/* 법률 면책 및 개인정보 국외 이전 상세 모달 */}
      <LegalModal
        isOpen={legalModal.isOpen}
        initialTab={legalModal.tab}
        uiLang={uiLang}
        onClose={closeLegalModal}
      />

      {/* 3단계 플랜 사전 신청 모달 */}
      <ProWaitlistModal
        isOpen={proModal.isOpen}
        initialPlanId={proModal.planId}
        contractCategory={result ? resultCategory : category}
        uiLang={uiLang}
        onClose={closeProModal}
      />

      {/* 복사/알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
