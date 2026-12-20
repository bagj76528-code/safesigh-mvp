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
  Check,
  ExternalLink,
  Loader2,
  Lock,
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import {
  JURISDICTION_OPTIONS,
  type AnalyzeRequest,
  type ContractAnalysisResult,
  type ContractCategory,
  type JurisdictionOption,
  type UiLang,
} from '@/types/contract';
import { I18N, UI_LANG_STORAGE_KEY } from '@/lib/i18n';
import { redactPii } from '@/lib/redactPii';
import {
  toAnalyticsPlanKey,
  trackEvent,
  type AnalyticsInputType,
  type AnalyticsLimitScope,
} from '@/lib/analytics';
import { resizeImageToBase64 } from '@/utils/imageResize';
import { SafeSignLogo } from '@/components/SafeSignLogo';
import { AffiliateBanner } from '@/components/AffiliateBanner';
import { LegalModal, type LegalModalTab } from '@/components/LegalModal';
import { EditorialEntryScreen } from '@/components/safesign/EditorialEntryScreen';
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
  getSampleByKey,
  getSampleText,
  type SampleContractOption,
  type SampleKey,
} from '@/components/safesign/SamplePickerModal';
import type { PricingPlanId } from '@/components/safesign/pricingPlans';
import { Toast, type ToastState } from '@/components/safesign/Toast';

type AnalysisPhase = 'idle' | 'loading' | 'success' | 'error';

const CATEGORY_PANEL_ID = 'safesign-input-panel';
const QUICK_SAMPLE_KEYS: readonly SampleKey[] = [
  'lease',
  'labor',
  'freelance',
  'terms',
];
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

function subscribeNoop(): () => void {
  return () => {};
}

function getHasSampleQuerySnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    findSampleByKey(new URLSearchParams(window.location.search).get('sample')),
  );
}

function getServerHasSampleQuerySnapshot(): boolean {
  return false;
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
              : 'PDF 파일을 읽는 데 실패했습니다. 다시 시도해 주세요.',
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
            : 'PDF 파일을 읽는 중 오류가 발생했습니다.',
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

interface HandleAnalyzeOptions {
  isSample?: boolean;
  category?: ContractCategory;
}

export default function SafeSignPage() {
  const uiLang = useSyncExternalStore(
    subscribeUiLang,
    getUiLangSnapshot,
    getServerUiLangSnapshot,
  );
  const hasSampleQuery = useSyncExternalStore(
    subscribeNoop,
    getHasSampleQuerySnapshot,
    getServerHasSampleQuerySnapshot,
  );
  const dict = I18N[uiLang];
  const feedbackFormUrl = BETA_FEEDBACK_FORM_URLS[uiLang];

  const [entryDismissed, setEntryDismissed] = useState(false);
  const showEntryScreen = !entryDismissed && !hasSampleQuery;

  const [category, setCategory] = useState<ContractCategory>('LABOR');
  const [jurisdiction, setJurisdiction] = useState<JurisdictionOption>('AUTO');
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [contractText, setContractText] = useState('');
  const [activeSampleId, setActiveSampleId] = useState<SampleKey | null>(null);
  const [loadedTextFileName, setLoadedTextFileName] = useState<string | null>(
    null,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const [phase, setPhase] = useState<AnalysisPhase>('idle');
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [resultCategory, setResultCategory] =
    useState<ContractCategory>('LABOR');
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
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  const handleLanguageChange = useCallback(
    (nextLang: UiLang) => {
      persistUiLang(nextLang);
      if (activeSampleId !== null) {
        const matched = getSampleByKey(activeSampleId);
        setContractText(getSampleText(matched, nextLang));
      }
    },
    [activeSampleId],
  );

  // 사용자가 입력창을 직접 수정하거나 붙여넣기하면 activeSampleId를 즉시 null로 초기화 (사용자 작성본 보호)
  const handleContractTextChange = useCallback((nextText: string) => {
    setContractText(nextText);
    setActiveSampleId(null);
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

  // 모바일 뷰포트에서 결과 준비 시 결과 영역으로 스크롤
  useEffect(() => {
    if (scrollToResultSeq === 0 || phase !== 'success' || !result) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      resultSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [scrollToResultSeq, phase, result]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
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

  // URL 쿼리 파라미터(?sample=labor|lease|freelance|terms) 진입 시 현재 언어에 맞는 전문 자동 로드
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchedSample = findSampleByKey(params.get('sample'));
    if (!matchedSample) return;

    const timer = setTimeout(() => {
      const currentLang = getUiLangSnapshot();
      setCategory(matchedSample.category);
      setInputMode('text');
      setContractText(getSampleText(matchedSample, currentLang));
      setActiveSampleId(matchedSample.key);
      setLoadedTextFileName(null);
      setErrorMessage(null);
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

  const handleSampleExperience = (presetKey?: SampleKey) => {
    if (isLoading) return;
    setSampleModal({
      isOpen: true,
      sampleKey: presetKey ?? categoryToSampleKey(category),
    });
  };

  // 4종 샘플 버튼 클릭 시 현재 언어에 맞는 전문을 입력창에 채우고 activeSampleId 저장
  const handleLoadSample = useCallback(
    (sampleKey: SampleKey) => {
      if (isLoading) return;
      const sample = getSampleByKey(sampleKey);
      setCategory(sample.category);
      setInputMode('text');
      setContractText(getSampleText(sample, uiLang));
      setActiveSampleId(sample.key);
      setLoadedTextFileName(null);
      setErrorMessage(null);
      inputSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    },
    [isLoading, uiLang],
  );

  const handleTxtFileLoad = useCallback(
    (text: string, fileName: string, piiCount: number) => {
      setContractText(text);
      setActiveSampleId(null);
      setLoadedTextFileName(fileName);
      setInputMode('text');
      setErrorMessage(null);
      showToast(dict.inputCard.txtLoadedToast(fileName, piiCount), 'success');
    },
    [dict.inputCard, showToast],
  );

  const handleClearLoadedTextFile = useCallback(() => {
    setLoadedTextFileName(null);
    setContractText('');
    setActiveSampleId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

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

    if (
      isSampleRun &&
      typeof window !== 'undefined' &&
      window.innerWidth < 1024
    ) {
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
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
        payload.contractText = redactPii(overrideText.trim()).sanitizedText;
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
        payload.contractText = redactPii(contractText.trim()).sanitizedText;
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
    setActiveSampleId(null);
    setLoadedTextFileName(null);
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

  const handleEntryStart = useCallback(() => {
    setEntryDismissed(true);
  }, []);

  const handleEntryTrySample = useCallback(() => {
    setEntryDismissed(true);
    setSampleModal({ isOpen: true, sampleKey: 'labor' });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] font-sans text-zinc-900">
      {/* 에디토리얼 시네마틱 입구 화면 (?sample=... 접속 시 자동 건너뜀) */}
      <AnimatePresence>
        {showEntryScreen ? (
          <EditorialEntryScreen
            uiLang={uiLang}
            onLanguageChange={handleLanguageChange}
            onStart={handleEntryStart}
            onTrySample={handleEntryTrySample}
          />
        ) : null}
      </AnimatePresence>

      {/* 얇은 고정 헤더 (h-14 bg-white border-b border-zinc-200) */}
      <header className="sticky top-0 z-20 h-14 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={handleNewAnalysis}
            aria-label={uiLang === 'en' ? 'SafeSign Home & Reset' : 'SafeSign 홈으로 초기화'}
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2A8A]"
          >
            <SafeSignLogo variant="compact" priority />
          </button>

          <div
            role="group"
            aria-label="Language selection"
            className="flex items-center gap-1.5 text-xs font-medium"
          >
            <button
              type="button"
              aria-pressed={uiLang === 'ko'}
              onClick={() => handleLanguageChange('ko')}
              className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                uiLang === 'ko'
                  ? 'font-semibold text-zinc-900'
                  : 'text-zinc-400 hover:text-zinc-700'
              }`}
            >
              KR
            </button>
            <span aria-hidden="true" className="text-zinc-300">
              |
            </span>
            <button
              type="button"
              aria-pressed={uiLang === 'en'}
              onClick={() => handleLanguageChange('en')}
              className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                uiLang === 'en'
                  ? 'font-semibold text-zinc-900'
                  : 'text-zinc-400 hover:text-zinc-700'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* 메인 2단 워크스페이스 (데스크톱 grid-cols-12: 좌측 입력 5 / 우측 진단 리포트 7) */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* 좌측 패널: 계약서 입력 워크스페이스 (5 cols) */}
          <section
            ref={inputSectionRef}
            aria-label={dict.inputCard.sectionLabel}
            className="scroll-mt-20 rounded-lg border border-zinc-200 bg-white p-4 sm:p-5 lg:sticky lg:top-20 lg:col-span-5"
          >
            {/* 상단 헤더 + 우측 상단 미니멀 샘플 보조 버튼 */}
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-tight text-zinc-900">
                {dict.inputCard.sectionLabel}
              </h2>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleSampleExperience()}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dict.inputCard.sampleBtn}
              </button>
            </div>

            <div className="mt-3.5 space-y-3.5">
              {/* 4종 계약 유형 2x2 문서 그리드 */}
              <CategoryTabs
                selected={category}
                uiLang={uiLang}
                onChange={setCategory}
                panelId={CATEGORY_PANEL_ID}
                disabled={isLoading}
              />

              {/* 입력창 (상단 슬림 1줄 개인정보 상태바 + 세그먼트 탭 + 텍스트/파일 업로드) */}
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
                  onContractTextChange={handleContractTextChange}
                  imageFile={imageFile}
                  imagePreviewUrl={imagePreviewUrl}
                  fileInputRef={fileInputRef}
                  onImageSelect={handleImageSelect}
                  onImageRemove={handleImageRemove}
                  onTxtFileLoad={handleTxtFileLoad}
                  loadedTextFileName={loadedTextFileName}
                  onClearLoadedTextFile={handleClearLoadedTextFile}
                  disabled={isLoading}
                />
              </div>

              {/* 적용 법률 기준 콤팩트 행 */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 bg-zinc-50/70 px-3 py-2">
                <span className="text-xs font-medium text-zinc-600">
                  {dict.inputCard.jurisdictionLabel}
                </span>
                <div
                  role="radiogroup"
                  aria-label={dict.inputCard.jurisdictionLabel}
                  className="inline-flex items-center gap-1"
                >
                  {JURISDICTION_OPTIONS.map((option) => {
                    const isSelected = jurisdiction === option;
                    const optionCopy = dict.inputCard.jurisdictions[option];
                    const compactLabel =
                      option === 'AUTO'
                        ? uiLang === 'en'
                          ? 'Auto'
                          : '자동'
                        : option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        title={optionCopy.label}
                        disabled={isLoading}
                        onClick={() => setJurisdiction(option)}
                        className={`h-7 rounded-md border px-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 ${
                          isSelected
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                        }`}
                      >
                        {compactLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 에러 안내 */}
              <div aria-live="assertive">
                {phase === 'error' && errorMessage ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errorMessage}</span>
                  </div>
                ) : null}
              </div>

              {/* 필수 동의 체크박스 */}
              <div className="flex items-start gap-2.5 rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isAgreed}
                  aria-labelledby="safesign-consent-label"
                  disabled={isLoading}
                  onClick={() => setIsAgreed((prev) => !prev)}
                  className="mt-0.5 -m-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors ${
                      isAgreed
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-300 bg-white'
                    }`}
                  >
                    {isAgreed ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                  </span>
                </button>

                <div className="min-w-0 flex-1 text-xs leading-relaxed text-zinc-600">
                  <span
                    id="safesign-consent-label"
                    onClick={() => {
                      if (!isLoading) setIsAgreed((prev) => !prev);
                    }}
                    className="cursor-pointer select-none"
                  >
                    <strong className="font-semibold text-zinc-900">
                      {dict.inputCard.consentPrefix}
                    </strong>{' '}
                    {dict.inputCard.consentBody}
                  </span>{' '}
                  <button
                    type="button"
                    onClick={() => openLegalModal('privacy')}
                    className="inline font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-2 transition-colors hover:decoration-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  >
                    {dict.inputCard.consentDetails}
                  </button>
                </div>
              </div>

              {/* 메인 단색 블랙 CTA 버튼 */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!canAnalyze}
                  aria-busy={isLoading}
                  onClick={() => void handleAnalyze()}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
                >
                  {isLoading ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs">
                        {currentLoadingMessage}
                      </span>
                    </>
                  ) : !isAgreed ? (
                    <>
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{dict.inputCard.analyzeBtnLocked}</span>
                    </>
                  ) : (
                    <span>{dict.inputCard.analyzeBtn}</span>
                  )}
                </button>

                {!isAgreed && !isLoading ? (
                  <p
                    role="status"
                    className="text-center text-xs font-medium text-amber-700"
                  >
                    {dict.inputCard.consentRequiredHint}
                  </p>
                ) : null}

                <p className="text-center text-[11px] leading-relaxed text-zinc-500">
                  {dict.inputCard.analyzeDisclaimer}
                </p>

                <div aria-live="polite" aria-atomic="true" className="sr-only">
                  {isLoading ? currentLoadingMessage : ''}
                </div>
              </div>
            </div>
          </section>

          {/* 우측 패널: 진단 리포트 워크스페이스 (7 cols) */}
          <div
            ref={resultSectionRef}
            className="scroll-mt-20 space-y-4 lg:col-span-7"
          >
            {isLoading ? (
              /* 로딩 진행 패널 (시안 04 Stacked 락업 포함) */
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg border border-zinc-200 bg-white p-6"
              >
                <div className="mb-5 flex flex-col items-center justify-center border-b border-zinc-100 pb-5 text-center">
                  <SafeSignLogo variant="stacked" />
                </div>

                <div className="flex items-center gap-2.5">
                  <Loader2
                    className="h-4 w-4 animate-spin text-zinc-900"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-zinc-900">
                    {isSampleLoading
                      ? uiLang === 'en'
                        ? 'Analyzing sample contract...'
                        : '샘플 계약서를 분석하고 있습니다...'
                      : currentLoadingMessage}
                  </span>
                </div>

                {isSampleLoading ? (
                  <p className="mt-1.5 text-xs text-zinc-500">
                    {uiLang === 'en'
                      ? 'Your left-side editor input stays untouched.'
                      : '좌측 실제 입력창 내용은 건드리지 않고 독립 분석 중입니다.'}
                  </p>
                ) : null}

                <ol className="mt-5 divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-zinc-50/50">
                  {dict.inputCard.loadingSteps.map((step, idx) => {
                    const isActive = idx === loadingStepIndex;
                    const isDone = idx < loadingStepIndex;
                    return (
                      <li
                        key={step}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[11px] text-zinc-400">
                            0{idx + 1}
                          </span>
                          <span
                            className={
                              isActive
                                ? 'font-medium text-zinc-900'
                                : isDone
                                  ? 'text-zinc-600'
                                  : 'text-zinc-400'
                            }
                          >
                            {step}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-zinc-400">
                          {isDone ? 'DONE' : isActive ? '...' : ''}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : phase === 'success' && result ? (
              /* 분석 완료: 진단 리포트 + 30초 피드백 카드 */
              <>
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

                <aside
                  aria-label={dict.feedback.sectionLabel}
                  className="rounded-lg border border-zinc-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[11px] font-medium text-zinc-400">
                        {dict.feedback.badge}
                      </span>
                      <p className="mt-1 text-sm font-medium text-zinc-900">
                        {dict.feedback.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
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
                      className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:w-auto"
                    >
                      <span>{dict.feedback.ctaBtn}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-zinc-400"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </aside>
              </>
            ) : (
              /* 분석 전 우측 문서 목차 패널 (SafeSign 점검 3가지 기준 + 빠른 샘플 런처) */
              <section
                aria-label={dict.hero.stepsLabel}
                className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
              >
                <div className="border-b border-zinc-200 px-5 py-5 sm:px-6">
                  <span className="font-mono text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                    {dict.hero.tocHeading}
                  </span>
                  <h2 className="mt-1.5 text-base font-semibold tracking-tight text-zinc-900 sm:text-lg">
                    {dict.hero.tocTitle}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 sm:text-sm">
                    {dict.hero.subtitle}
                  </p>
                </div>

                {/* 3가지 점검 기준 문서 목차 */}
                <ol className="divide-y divide-zinc-200">
                  {dict.hero.steps.map((item) => (
                    <li
                      key={item.step}
                      className="flex items-start gap-4 px-5 py-4 sm:px-6"
                    >
                      <span className="mt-0.5 font-mono text-xs font-medium tabular-nums text-zinc-400">
                        {item.step}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-zinc-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-500 sm:text-[13px]">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* 하단 4종 샘플 빠른 체험 스트립 */}
                <div className="border-t border-zinc-200 bg-zinc-50/70 px-5 py-4 sm:px-6">
                  <p className="text-xs font-medium text-zinc-600">
                    {dict.inputCard.quickSampleHeading}
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {QUICK_SAMPLE_KEYS.map((key) => {
                      const sample = getSampleByKey(key);
                      return (
                        <button
                          key={sample.key}
                          type="button"
                          onClick={() => handleLoadSample(sample.key)}
                          className={`inline-flex h-8 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                            activeSampleId === sample.key
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                          }`}
                        >
                          {uiLang === 'en' ? sample.labelEn : sample.labelKo}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* 미니멀 푸터 (우측 시안 04 mark + v0.5 · CONTRACT RISK INTELLIGENCE) */}
      <footer className="mt-auto border-t border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-3 px-4 py-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-mono text-[11px]">{dict.footer.disclaimer}</p>
            <span aria-hidden="true" className="hidden text-zinc-300 sm:inline">
              |
            </span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <button
                type="button"
                onClick={() => openLegalModal('disclaimer')}
                className="text-zinc-500 transition-colors hover:text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2A8A]"
              >
                {dict.footer.disclaimerLink}
              </button>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => openLegalModal('privacy')}
                className="text-zinc-500 transition-colors hover:text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2A8A]"
              >
                {dict.footer.privacyLink}
              </button>
              <span aria-hidden="true" className="text-zinc-300">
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
                className="inline-flex items-center gap-1 text-zinc-500 transition-colors hover:text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2A8A]"
              >
                <span>{dict.footer.feedbackLink}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-zinc-500">
            <SafeSignLogo variant="mark" className="h-4 w-4" />
            <span>v0.5 · CONTRACT RISK INTELLIGENCE</span>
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

      {/* 알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
