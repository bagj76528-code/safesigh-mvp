'use client';

import Link from 'next/link';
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
  ChevronDown,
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
import { runRuleEngine } from '@/lib/ruleEngine';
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
  const [ruleScanSummary, setRuleScanSummary] = useState<{
    totalClauses: number;
    flaggedCount: number;
  } | null>(null);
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
        const sanitized = redactPii(overrideText.trim()).sanitizedText;
        payload.contractText = sanitized;
        const preScan = runRuleEngine(sanitized, effectiveCategory, uiLang);
        setRuleScanSummary({
          totalClauses: preScan.stats.totalClauses,
          flaggedCount: preScan.stats.flaggedCount,
        });
      } else if (inputMode === 'image') {
        setRuleScanSummary(null);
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
        const sanitized = redactPii(contractText.trim()).sanitizedText;
        payload.contractText = sanitized;
        const preScan = runRuleEngine(sanitized, effectiveCategory, uiLang);
        setRuleScanSummary({
          totalClauses: preScan.stats.totalClauses,
          flaggedCount: preScan.stats.flaggedCount,
        });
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
      setRuleScanSummary(null);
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
    setRuleScanSummary(null);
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
    setRuleScanSummary(null);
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
    <div
      data-ui-lang={uiLang}
      className="flex min-h-screen flex-col bg-white font-sans text-slate-900"
    >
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

      {/* 가벼운 1px 고정 헤더 (border-b border-slate-100) */}
      <header className="sticky top-0 z-20 h-14 border-b border-slate-100 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <button
            type="button"
            onClick={handleNewAnalysis}
            aria-label={
              uiLang === 'en'
                ? 'SafeSign Home & Reset'
                : 'SafeSign 홈으로 초기화'
            }
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <SafeSignLogo variant="compact" priority />
          </button>

          <div className="flex items-center gap-3">
            <Link
              href="/senior"
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {uiLang === 'en' ? 'Large Text (KR)' : '어르신 큰글씨 모드'}
            </Link>

            <div
              role="group"
              aria-label="Language selection"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <button
                type="button"
                aria-pressed={uiLang === 'ko'}
                onClick={() => handleLanguageChange('ko')}
                className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                  uiLang === 'ko'
                    ? 'font-semibold text-[#1E3A5F]'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                KR
              </button>
              <span aria-hidden="true" className="text-slate-200">
                |
              </span>
              <button
                type="button"
                aria-pressed={uiLang === 'en'}
                onClick={() => handleLanguageChange('en')}
                className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                  uiLang === 'en'
                    ? 'font-semibold text-[#1E3A5F]'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 메인 2단 레이아웃: 모바일 여백 확대, 바깥쪽 중첩 테두리 제거 */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-11">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* 좌측: 계약서 입력 영역 */}
          <section
            ref={inputSectionRef}
            aria-label={dict.inputCard.sectionLabel}
            className="scroll-mt-20 lg:sticky lg:top-20 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                {dict.inputCard.sectionLabel}
              </h2>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleSampleExperience()}
                className="rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#1E3A5F] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dict.inputCard.sampleBtn}
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* 4종 계약 유형 선택 */}
              <CategoryTabs
                selected={category}
                uiLang={uiLang}
                onChange={setCategory}
                panelId={CATEGORY_PANEL_ID}
                disabled={isLoading}
              />

              {/* 입력창 (슬림 1줄 마스킹 안내 + 텍스트/파일 업로드) */}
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

              {/* 적용 법률 기준: 컴팩트 인라인 드롭다운 */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                <label
                  htmlFor="safesign-jurisdiction-select"
                  className="text-xs font-medium text-slate-500"
                >
                  {dict.inputCard.jurisdictionLabel}
                </label>
                <div className="relative">
                  <select
                    id="safesign-jurisdiction-select"
                    value={jurisdiction}
                    disabled={isLoading}
                    onChange={(e) =>
                      setJurisdiction(e.target.value as JurisdictionOption)
                    }
                    className="h-8 appearance-none rounded-md border border-slate-200 bg-white pr-7 pl-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus-visible:border-[#1E3A5F] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {JURISDICTION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {dict.inputCard.jurisdictions[option].label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 에러 안내 */}
              <div aria-live="assertive">
                {phase === 'error' && errorMessage ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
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
              <div className="flex items-start gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isAgreed}
                  aria-labelledby="safesign-consent-label"
                  disabled={isLoading}
                  onClick={() => setIsAgreed((prev) => !prev)}
                  className="mt-0.5 -m-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors ${
                      isAgreed
                        ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isAgreed ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                  </span>
                </button>

                <div className="min-w-0 flex-1 text-xs leading-relaxed text-slate-600">
                  <span
                    id="safesign-consent-label"
                    onClick={() => {
                      if (!isLoading) setIsAgreed((prev) => !prev);
                    }}
                    className="cursor-pointer select-none"
                  >
                    <strong className="font-semibold text-slate-900">
                      {dict.inputCard.consentPrefix}
                    </strong>{' '}
                    {dict.inputCard.consentBody}
                  </span>{' '}
                  <button
                    type="button"
                    onClick={() => openLegalModal('privacy')}
                    className="inline font-medium text-[#1E3A5F] underline decoration-slate-300 underline-offset-2 transition-colors hover:decoration-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                  >
                    {dict.inputCard.consentDetails}
                  </button>
                </div>
              </div>

              {/* 메인 CTA 버튼 (딥 네이비 #1E3A5F) */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={!canAnalyze}
                  aria-busy={isLoading}
                  onClick={() => void handleAnalyze()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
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

                <p className="text-center text-[11px] leading-relaxed text-slate-500">
                  {dict.inputCard.analyzeDisclaimer}
                </p>

                <div aria-live="polite" aria-atomic="true" className="sr-only">
                  {isLoading ? currentLoadingMessage : ''}
                </div>
              </div>
            </div>
          </section>

          {/* 우측: 안내 / 진단 리포트 영역 */}
          <div
            ref={resultSectionRef}
            className="scroll-mt-20 space-y-10 border-t border-slate-100 pt-10 lg:col-span-7 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pt-0 lg:pl-14"
          >
            {isLoading ? (
              /* 로딩 진행 상태 */
              <div role="status" aria-live="polite" className="py-4">
                <div className="mb-6 flex flex-col items-center justify-center border-b border-slate-100 pb-6 text-center">
                  <SafeSignLogo variant="stacked" />
                </div>

                <div className="flex items-center gap-2.5">
                  <Loader2
                    className="h-4 w-4 animate-spin text-[#1E3A5F]"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-slate-900">
                    {isSampleLoading
                      ? uiLang === 'en'
                        ? 'Analyzing sample contract...'
                        : '샘플 계약서를 분석하고 있습니다...'
                      : currentLoadingMessage}
                  </span>
                </div>

                {isSampleLoading ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {uiLang === 'en'
                      ? 'Your editor input stays untouched.'
                      : '좌측 입력창 내용은 그대로 유지된 채로 분석 중이에요.'}
                  </p>
                ) : null}

                {ruleScanSummary ? (
                  <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#1E3A5F]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#1E3A5F]"
                    />
                    <span>
                      {ruleScanSummary.flaggedCount > 0
                        ? dict.inputCard.ruleEngineFlaggedStatus(
                            ruleScanSummary.flaggedCount,
                          )
                        : dict.inputCard.ruleEngineCleanStatus(
                            ruleScanSummary.totalClauses,
                          )}
                    </span>
                  </div>
                ) : null}

                <ul className="mt-5 divide-y divide-slate-100">
                  {dict.inputCard.loadingSteps.map((step, idx) => {
                    const isActive = idx === loadingStepIndex;
                    const isDone = idx < loadingStepIndex;
                    return (
                      <li
                        key={step}
                        className="flex items-center justify-between gap-3 py-3.5 text-sm"
                      >
                        <span
                          className={
                            isActive
                              ? 'font-semibold text-slate-900'
                              : isDone
                                ? 'text-slate-600'
                                : 'text-slate-400'
                          }
                        >
                          {step}
                        </span>
                        {isDone ? (
                          <Check
                            className="h-4 w-4 shrink-0 text-[#1E3A5F]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : phase === 'success' && result ? (
              /* 분석 완료: 진단 리포트 + 30초 피드백 섹션 */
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
                  className="border-t border-slate-100 pt-7"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {dict.feedback.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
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
                      className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-[#F8FAFC] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] sm:w-auto"
                    >
                      <span>{dict.feedback.ctaBtn}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </aside>
              </>
            ) : (
              /* 분석 전 안내: 깔끔한 한글 타이포그래피와 넉넉한 여백 */
              <section aria-label={dict.hero.stepsLabel} className="pt-1">
                <h2 className="text-balance text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {dict.hero.tocTitle}
                </h2>
                <p className="mt-2.5 text-balance text-sm leading-relaxed text-slate-500">
                  {dict.hero.subtitle}
                </p>

                <div className="mt-8 divide-y divide-slate-100 border-t border-slate-100">
                  {dict.hero.steps.map((item) => (
                    <div key={item.title} className="py-6">
                      <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* 담백한 하단 푸터 */}
      <footer className="mt-auto border-t border-slate-100 bg-[#F8FAFC]">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <SafeSignLogo variant="mark" className="h-4 w-4" />
              <span>SafeSign</span>
            </div>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <p className="leading-relaxed">{dict.footer.disclaimer}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link
              href="/senior"
              className="font-medium text-[#1E3A5F] transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {uiLang === 'en' ? 'Large Text Mode' : '어르신 큰글씨 모드'}
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('disclaimer')}
              className="text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {dict.footer.disclaimerLink}
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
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
              className="inline-flex items-center gap-1 text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              <span>{dict.footer.feedbackLink}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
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

      {/* 알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
