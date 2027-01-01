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
  ExternalLink,
  Info,
  Loader2,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import {
  ALLOW_REAL_CONTRACT_UPLOAD,
  BRAND,
  FEEDBACK_FORM_URLS,
} from '@/config/brand';
import type {
  AnalyzeRequest,
  ContractAnalysisResult,
  ContractCategory,
  UiLang,
} from '@/types/contract';
import { getCopy } from '@/lib/i18n';
import { useUiLang, withLangHref } from '@/lib/langStore';
import {
  categoryToSampleKey,
  findSampleByKey,
  getMockContractSamples,
  getSampleByKey,
  type MockContractSample,
  type SampleKey,
} from '@/lib/mockSamples';
import { runRuleEngine } from '@/lib/ruleEngine';
import {
  hasSessionInterestClicked,
  recordInterestClick,
  subscribeInterestClicked,
  trackFeedbackClick,
  trackFunnelEvent,
  trackRateLimited,
  type AnalyticsLimitScope,
  type FunnelSource,
} from '@/lib/analytics';
import type { MockContractDrill } from '@/data/mockContracts';
import { resizeImageToBase64 } from '@/utils/imageResize';
import { BrandLogo } from '@/components/BrandLogo';
import { LegalModal, type LegalModalTab } from '@/components/LegalModal';
import { EditorialEntryScreen } from '@/components/playn/EditorialEntryScreen';
import { LanguageToggle } from '@/components/playn/LanguageToggle';
import { MockDrillSection } from '@/components/playn/MockDrillSection';
import {
  CategoryTabs,
  getCategoryTabId,
} from '@/components/playn/CategoryTabs';
import {
  InputPanel,
  isPdfFile,
  type InputMode,
} from '@/components/playn/InputPanel';
import { ConsentSection } from '@/components/playn/ConsentSection';
import { PreSendMaskPreviewModal } from '@/components/playn/PreSendMaskPreviewModal';
import { ResultReport } from '@/components/playn/ResultReport';
import { SamplePickerModal } from '@/components/playn/SamplePickerModal';
import { Toast, type ToastState } from '@/components/playn/Toast';

type AnalysisPhase = 'idle' | 'loading' | 'success' | 'error';

const CATEGORY_PANEL_ID = 'playn-input-panel';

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

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
      if (!base64) {
        reject(
          new Error('PDF 파일을 읽는 데 실패했습니다. 다시 시도해 주세요.'),
        );
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => {
      reject(new Error('PDF 파일을 읽는 중 오류가 발생했습니다.'));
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
  lang: UiLang = 'ko',
): string {
  if (lang === 'en') {
    if (scope === 'daily') {
      return "You have reached today's free demo limit (5 checks). Please try again tomorrow.";
    }
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (scope === 'daily') {
    return '오늘 무료 체험 한도(5회)를 모두 사용했습니다. 내일 다시 이용해 주세요.';
  }
  return '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.';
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
  preMaskedText?: string;
}

export default function PlaynHomePage() {
  const [lang, setLang] = useUiLang();
  const isEn = lang === 'en';
  const copy = getCopy(lang);
  const activeSamples = getMockContractSamples(lang);
  const feedbackFormUrl = FEEDBACK_FORM_URLS[lang];

  const hasSampleQuery = useSyncExternalStore(
    subscribeNoop,
    getHasSampleQuerySnapshot,
    getServerHasSampleQuerySnapshot,
  );
  const interestClicked = useSyncExternalStore(
    subscribeInterestClicked,
    hasSessionInterestClicked,
    getServerHasSampleQuerySnapshot,
  );

  const [entryDismissed, setEntryDismissed] = useState(false);
  const showEntryScreen = !entryDismissed && !hasSampleQuery;

  const [category, setCategory] = useState<ContractCategory>('LABOR');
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
  const [resultSource, setResultSource] = useState<FunnelSource>('mock');
  const [isSample, setIsSample] = useState(false);
  const [isSampleLoading, setIsSampleLoading] = useState(false);
  const [ruleScanSummary, setRuleScanSummary] = useState<{
    totalClauses: number;
    flaggedCount: number;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // 분리된 필수 동의 2건 (개별 체크 필수)
  const [isPrivacyAgreed, setIsPrivacyAgreed] = useState(false);
  const [isCrossBorderAgreed, setIsCrossBorderAgreed] = useState(false);

  // 전송 전 가림 미리보기·직접 편집 모달 상태
  const [isMaskPreviewOpen, setIsMaskPreviewOpen] = useState(false);

  const [sampleModal, setSampleModal] = useState<{
    isOpen: boolean;
    sampleKey: SampleKey;
  }>({ isOpen: false, sampleKey: 'labor' });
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

  const handleLangChange = useCallback(
    (next: UiLang) => {
      setLang(next);
      if (activeSampleId !== null) {
        setContractText(getSampleByKey(activeSampleId, next).text);
      }
    },
    [activeSampleId, setLang],
  );

  const handleContractTextChange = useCallback((nextText: string) => {
    setContractText(nextText);
    setActiveSampleId(null);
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

  useEffect(() => {
    if (phase !== 'loading') return;

    const interval = setInterval(() => {
      setLoadingStepIndex((prev) => (prev + 1) % 3);
    }, 2000);

    return () => {
      clearInterval(interval);
    };
  }, [phase]);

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
      }, 2200);
    },
    [],
  );

  // 1단계 퍼널: 랜딩 방문 기록 (세션 마운트 시 1회, 원문/PII 없음)
  useEffect(() => {
    trackFunnelEvent('funnel_visit', {
      mode: 'standard',
      source: hasSampleQuery ? 'mock' : 'mock',
    });
  }, [hasSampleQuery]);

  // URL 쿼리 파라미터(?sample=labor|lease|freelance|terms) 진입 시 모의 계약서 자동 로드
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramLang: UiLang =
      params.get('lang')?.trim().toLowerCase() === 'en' ? 'en' : 'ko';
    const matchedSample = findSampleByKey(params.get('sample'), paramLang);
    if (!matchedSample) return;

    const timer = setTimeout(() => {
      setCategory(matchedSample.category);
      setInputMode('text');
      setContractText(matchedSample.text);
      setActiveSampleId(matchedSample.key);
      setLoadedTextFileName(null);
      setErrorMessage(null);
      trackFunnelEvent('funnel_sample_select', {
        mode: 'standard',
        source: 'mock',
      });
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const isLoading = phase === 'loading';
  const isAllConsented = isPrivacyAgreed && isCrossBorderAgreed;
  const isLoadedBuiltInSample =
    inputMode === 'text' && activeSampleId !== null && contractText.trim().length > 0;
  const hasActiveInput =
    inputMode === 'text'
      ? contractText.trim().length > 0
      : imageFile !== null;

  const canStartMainAnalysis =
    !isLoading &&
    hasActiveInput &&
    (isLoadedBuiltInSample || (ALLOW_REAL_CONTRACT_UPLOAD && isAllConsented));

  const handleSampleExperience = (presetKey?: SampleKey) => {
    if (isLoading) return;
    trackFunnelEvent('funnel_sample_select', {
      mode: 'standard',
      source: 'mock',
    });
    setSampleModal({
      isOpen: true,
      sampleKey: presetKey ?? categoryToSampleKey(category),
    });
  };

  const handleSelectMockDrill = useCallback(
    (mock: MockContractDrill) => {
      setCategory(mock.category);
      trackFunnelEvent('funnel_sample_select', {
        mode: 'standard',
        source: 'mock',
      });
    },
    [setCategory],
  );

  const handleViewMockPlaynCheck = useCallback(
    (mock: MockContractDrill, mockResult: ContractAnalysisResult) => {
      const startedAt = performance.now();
      setCategory(mock.category);
      trackFunnelEvent('funnel_input_ready', {
        mode: 'standard',
        source: 'mock',
      });
      setResult(mockResult);
      setResultSource('mock');
      setIsSample(true);
      setErrorMessage(null);
      setPhase('success');
      setScrollToResultSeq((prev) => prev + 1);
      trackFunnelEvent('funnel_analyze_complete', {
        mode: 'standard',
        source: 'mock',
        duration_ms: Math.max(1, Math.round(performance.now() - startedAt)),
      });
    },
    [setCategory],
  );

  const handleTxtFileLoad = useCallback(
    (text: string, fileName: string, piiCount: number) => {
      setContractText(text);
      setActiveSampleId(null);
      setLoadedTextFileName(fileName);
      setInputMode('text');
      setErrorMessage(null);
      showToast(copy.inputCard.txtLoadedToast(fileName, piiCount), 'success');
    },
    [copy.inputCard, setInputMode, showToast],
  );

  const handleClearLoadedTextFile = useCallback(() => {
    setLoadedTextFileName(null);
    setContractText('');
    setActiveSampleId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const executeAnalyze = async (
    overrideText?: string,
    options?: HandleAnalyzeOptions,
  ) => {
    const isSampleRun = options?.isSample === true;
    if (inFlightRef.current) return;

    const effectiveCategory = options?.category ?? category;
    const funnelSource: FunnelSource = isSampleRun ? 'mock' : 'upload';
    const startedAt = performance.now();

    trackFunnelEvent('funnel_input_ready', {
      mode: 'standard',
      source: funnelSource,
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
        uiLang: lang,
        isMockSample: isSampleRun,
      };

      if (isSampleRun && overrideText) {
        const trimmedSample = overrideText.trim();
        payload.contractText = trimmedSample;
        const preScan = runRuleEngine(trimmedSample, effectiveCategory);
        setRuleScanSummary({
          totalClauses: preScan.stats.totalClauses,
          flaggedCount: preScan.stats.flaggedCount,
        });
      } else if (options?.preMaskedText) {
        const finalText = options.preMaskedText.trim();
        payload.contractText = finalText;
        const preScan = runRuleEngine(finalText, effectiveCategory);
        setRuleScanSummary({
          totalClauses: preScan.stats.totalClauses,
          flaggedCount: preScan.stats.flaggedCount,
        });
      } else if (inputMode === 'image') {
        setRuleScanSummary(null);
        if (!imageFile) {
          throw new Error(copy.inputCard.errors.missingFile);
        }
        if (isPdfFile(imageFile)) {
          const pdfBase64 = await readFileAsBase64(imageFile);
          payload.imageBase64 = pdfBase64;
          payload.imageMimeType = 'application/pdf';
        } else {
          const resized = await resizeImageToBase64(imageFile);
          payload.imageBase64 = resized.base64Data;
          payload.imageMimeType = resized.mimeType;
        }
      } else {
        throw new Error(
          isEn
            ? 'Please review the pre-send masking preview before checking.'
            : '전송 전 가림 미리보기 단계를 거쳐 분석을 요청해 주세요.',
        );
      }

      let response: Response;
      try {
        response = await fetch('/api/analyze-contract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        setErrorMessage(copy.inputCard.errors.network);
        setPhase('error');
        return;
      }

      let parsedBody: unknown;
      try {
        parsedBody = await response.json();
      } catch {
        setErrorMessage(copy.inputCard.errors.network);
        setPhase('error');
        return;
      }

      if (!response.ok) {
        if (response.status === 429) {
          const limitScope = extractRateLimitScope(parsedBody);
          trackRateLimited(limitScope);
          const apiError = extractApiError(parsedBody);
          setErrorMessage(
            apiError ?? getFriendlyRateLimitMessage(limitScope, lang),
          );
          setPhase('error');
          return;
        }
        const apiError = extractApiError(parsedBody);
        setErrorMessage(apiError ?? copy.inputCard.errors.network);
        setPhase('error');
        return;
      }

      if (!isContractAnalysisResult(parsedBody)) {
        setErrorMessage(copy.inputCard.errors.network);
        setPhase('error');
        return;
      }

      trackFunnelEvent('funnel_analyze_complete', {
        mode: 'standard',
        source: funnelSource,
        duration_ms: Math.max(1, Math.round(performance.now() - startedAt)),
      });

      setResult(parsedBody);
      setResultSource(funnelSource);
      setIsSample(isSampleRun);
      setPhase('success');
      setScrollToResultSeq((prev) => prev + 1);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : copy.inputCard.errors.network;
      setErrorMessage(message);
      setPhase('error');
    } finally {
      setLoadingStepIndex(0);
      setIsSampleLoading(false);
      setRuleScanSummary(null);
      inFlightRef.current = false;
    }
  };

  // 메인 CTA 클릭 처리: 모의 계약서는 즉시 실행, 실제 텍스트 입력은 전송 전 가림 미리보기 모달 경유 필수
  const handlePrimaryAnalyzeClick = () => {
    if (!canStartMainAnalysis) return;

    if (isLoadedBuiltInSample) {
      void executeAnalyze(contractText, {
        isSample: true,
        category,
      });
      return;
    }

    if (!ALLOW_REAL_CONTRACT_UPLOAD || !isAllConsented) {
      return;
    }

    if (inputMode === 'text') {
      setIsMaskPreviewOpen(true);
      return;
    }

    void executeAnalyze(undefined, { isSample: false, category });
  };

  const handleConfirmMaskedTextSend = (finalMaskedText: string) => {
    setIsMaskPreviewOpen(false);
    void executeAnalyze(undefined, {
      isSample: false,
      category,
      preMaskedText: finalMaskedText,
    });
  };

  const handleAnalyzeSampleFromModal = (
    sampleText: string,
    sample: MockContractSample,
  ) => {
    setSampleModal((prev) => ({ ...prev, isOpen: false }));
    void executeAnalyze(sampleText, {
      isSample: true,
      category: sample.category,
    });
  };

  // 전체 초기화: 입력·파일·미리보기·동의 2건·결과 모두 초기화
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
    setResult(null);
    setIsSample(false);
    setRuleScanSummary(null);
    setErrorMessage(null);
    setPhase('idle');
    setIsPrivacyAgreed(false);
    setIsCrossBorderAgreed(false);
    setIsMaskPreviewOpen(false);
    setInputResetSeq((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [setIsCrossBorderAgreed, setIsMaskPreviewOpen, setIsPrivacyAgreed]);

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
    copy.inputCard.loadingSteps[loadingStepIndex] ??
    copy.inputCard.loadingSteps[0];

  const handleInterestClick = useCallback(() => {
    recordInterestClick({
      mode: 'standard',
      source: resultSource,
    });
  }, [resultSource]);

  const handleEntryStart = useCallback(() => {
    setEntryDismissed(true);
  }, []);

  const handleEntryTrySample = useCallback(() => {
    setEntryDismissed(true);
    setSampleModal({ isOpen: true, sampleKey: 'labor' });
  }, [setSampleModal]);

  return (
    <div
      data-ui-lang={lang}
      className={`flex min-h-screen flex-col bg-white font-sans text-slate-900 ${isEn ? 'break-normal' : 'break-keep'}`}
    >
      {/* 에디토리얼 입구 화면 (?sample=... 접속 시 자동 건너뜀) */}
      <AnimatePresence>
        {showEntryScreen ? (
          <EditorialEntryScreen
            lang={lang}
            onLangChange={handleLangChange}
            onStart={handleEntryStart}
            onTrySample={handleEntryTrySample}
          />
        ) : null}
      </AnimatePresence>

      {/* 실제 개인 계약서 업로드 활성화 시 상단 고정 개인정보 안내 */}
      {ALLOW_REAL_CONTRACT_UPLOAD ? (
        <div
          role="note"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>{copy.inputCard.realUploadWarningBanner}</span>
          </span>
        </div>
      ) : null}

      {/* 상단 고정 헤더 */}
      <header className="sticky top-0 z-20 min-h-14 border-b border-slate-200/75 bg-white/95 shadow-[0_1px_2px_rgba(15,23,42,0.02)] backdrop-blur-xs">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-2 px-5 sm:px-8">
          <button
            type="button"
            onClick={handleNewAnalysis}
            aria-label={isEn ? `${BRAND.brandName} reset to home` : `${BRAND.brandName} 홈으로 초기화`}
            className="inline-flex min-h-[44px] items-center rounded-lg px-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2"
          >
            <BrandLogo variant="compact" lang={lang} />
          </button>

          <nav
            aria-label={isEn ? 'Utility menu' : '보조 메뉴'}
            className="flex flex-wrap items-center justify-end gap-2"
          >
            <LanguageToggle lang={lang} onChange={handleLangChange} />
            {isEn ? (
              <a
                href={FEEDBACK_FORM_URLS.en}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackFeedbackClick('header_en')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#1E3A5F]/25 bg-[#F0F4F9] px-2.5 py-1.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
              >
                <span>{copy.footer.feedbackLink}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            ) : null}
            <Link
              href={withLangHref('/senior', lang)}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2"
            >
              {isEn ? BRAND.easyReadShortNameEn : BRAND.easyReadName}
            </Link>
          </nav>
        </div>
      </header>

      {/* 메인 영역: 상단 모의 계약서 실습 3종 + 2단 레이아웃 */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-11">
        <MockDrillSection
          lang={lang}
          onSelectMock={handleSelectMockDrill}
          onViewPlaynCheck={handleViewMockPlaynCheck}
        />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* 좌측: 모의 체험 & 계약서 입력 영역 */}
          <section
            ref={inputSectionRef}
            aria-label={copy.inputCard.sectionLabel}
            className="scroll-mt-20 lg:sticky lg:top-20 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-balance text-base font-bold tracking-tight text-slate-900">
                {copy.inputCard.sectionLabel}
              </h1>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleSampleExperience()}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[36px]"
              >
                {copy.inputCard.sampleBtn}
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* 무료 API 보호 가드: 유료 API 확인 전 모의 체험 안내 배너 + 4종 원클릭 체험 */}
              {!ALLOW_REAL_CONTRACT_UPLOAD ? (
                <div className="rounded-xl border border-[#1E3A5F]/18 bg-[#FAF9F7] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
                  <div className="flex items-start gap-2">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1E3A5F]">
                        {copy.inputCard.mockModeBannerTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {copy.inputCard.mockModeBannerBody}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {activeSamples.map((sample) => (
                      <button
                        key={sample.key}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleSampleExperience(sample.key)}
                        className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#1E3A5F] hover:text-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1 disabled:opacity-50"
                      >
                        <span className="truncate">{sample.label}</span>
                        <span className="shrink-0 text-[10px] font-medium text-slate-500">
                          {copy.inputCard.mockChipAction}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* 4종 계약 유형 선택 */}
              <CategoryTabs
                lang={lang}
                selected={category}
                onChange={setCategory}
                panelId={CATEGORY_PANEL_ID}
                disabled={isLoading}
              />

              {/* 입력창 */}
              <div
                id={CATEGORY_PANEL_ID}
                role="tabpanel"
                aria-labelledby={getCategoryTabId(category)}
              >
                <InputPanel
                  key={inputResetSeq}
                  lang={lang}
                  category={category}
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

              {/* 대한민국 단독 법령 참고 기준 표기 */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs">
                <span className="font-medium text-slate-500">
                  {copy.inputCard.jurisdictionLabel}
                </span>
                <span className="font-medium text-slate-800">
                  {copy.inputCard.jurisdictionValue}
                </span>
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

              {/* 분리된 필수 동의 2건 + [안내] 블록 */}
              <ConsentSection
                lang={lang}
                isPrivacyAgreed={isPrivacyAgreed}
                onPrivacyAgreedChange={setIsPrivacyAgreed}
                isCrossBorderAgreed={isCrossBorderAgreed}
                onCrossBorderAgreedChange={setIsCrossBorderAgreed}
                onOpenPrivacyModal={() => openLegalModal('privacy')}
                disabled={isLoading || !ALLOW_REAL_CONTRACT_UPLOAD}
              />

              {/* 메인 CTA 버튼 */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={!canStartMainAnalysis}
                  aria-busy={isLoading}
                  onClick={handlePrimaryAnalyzeClick}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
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
                  ) : isLoadedBuiltInSample ? (
                    <span>{copy.inputCard.analyzeBtnLoadedMock}</span>
                  ) : !ALLOW_REAL_CONTRACT_UPLOAD ? (
                    <>
                      <Lock
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{copy.inputCard.analyzeBtnMockOnly}</span>
                    </>
                  ) : !isAllConsented ? (
                    <>
                      <Lock
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{copy.inputCard.analyzeBtnLocked}</span>
                    </>
                  ) : inputMode === 'text' ? (
                    <span>{copy.inputCard.analyzeBtnText}</span>
                  ) : (
                    <span>{copy.inputCard.analyzeBtnFile}</span>
                  )}
                </button>

                {ALLOW_REAL_CONTRACT_UPLOAD &&
                !isLoadedBuiltInSample &&
                !isAllConsented &&
                !isLoading ? (
                  <p
                    role="status"
                    className="text-center text-xs font-medium text-amber-700"
                  >
                    {copy.inputCard.consentRequiredHint}
                  </p>
                ) : null}

                <p className="text-center text-[11px] leading-relaxed text-slate-500">
                  {copy.inputCard.analyzeDisclaimer}
                </p>

                <div aria-live="polite" aria-atomic="true" className="sr-only">
                  {isLoading ? currentLoadingMessage : ''}
                </div>
              </div>
            </div>
          </section>

          {/* 우측: 안내 / 확인 리포트 영역 */}
          <div
            ref={resultSectionRef}
            className="scroll-mt-20 space-y-10 border-t border-slate-200/75 pt-10 lg:col-span-7 lg:border-t-0 lg:border-l lg:border-slate-200/75 lg:pt-0 lg:pl-14"
          >
            {isLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.02)] sm:p-8"
              >
                <div className="mb-6 flex flex-col items-center justify-center border-b border-slate-200/70 pb-6 text-center">
                  <BrandLogo variant="stacked" lang={lang} />
                </div>

                <div className="flex items-center gap-2.5">
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin text-[#1E3A5F]"
                    aria-hidden="true"
                  />
                  <span className="text-balance text-sm font-semibold text-slate-900">
                    {isSampleLoading
                      ? copy.inputCard.loadingSampleHeadline
                      : currentLoadingMessage}
                  </span>
                </div>

                {isSampleLoading ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {copy.inputCard.loadingSampleNote}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {copy.inputCard.loadingDefaultNote}
                  </p>
                )}

                {ruleScanSummary ? (
                  <div className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium tabular-nums text-[#1E3A5F]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#1E3A5F]"
                    />
                    <span>
                      {ruleScanSummary.flaggedCount > 0
                        ? copy.inputCard.ruleEngineFlaggedStatus(
                            ruleScanSummary.flaggedCount,
                          )
                        : copy.inputCard.ruleEngineCleanStatus(
                            ruleScanSummary.totalClauses,
                          )}
                    </span>
                  </div>
                ) : null}

                <ul className="mt-5 divide-y divide-slate-200/60">
                  {copy.inputCard.loadingSteps.map((step, idx) => {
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
              <>
                <ResultReport
                  lang={lang}
                  result={result}
                  isSample={isSample}
                  interestClicked={interestClicked}
                  onInterestClick={handleInterestClick}
                  onNotify={showToast}
                  onScriptCopy={() =>
                    trackFunnelEvent('funnel_script_copy', {
                      mode: 'standard',
                      source: resultSource,
                    })
                  }
                  onNewAnalysis={handleNewAnalysis}
                  onEditAndReanalyze={handleEditAndReanalyze}
                />

                <aside
                  aria-label={copy.feedback.sectionLabel}
                  className="border-t border-slate-200/75 pt-7"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {copy.feedback.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {copy.feedback.description}
                      </p>
                    </div>

                    <a
                      href={feedbackFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackFeedbackClick(
                          isEn ? 'result_banner_en' : 'result_banner',
                        )
                      }
                      className={`inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:min-h-[38px] sm:w-auto ${
                        isEn
                          ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162C49]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
                      }`}
                    >
                      <span>{copy.feedback.ctaBtn}</span>
                      <ExternalLink
                        className={`h-3.5 w-3.5 shrink-0 ${isEn ? 'text-white/80' : 'text-slate-500'}`}
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </aside>
              </>
            ) : (
              <section
                aria-label={copy.hero.stepsLabel}
                className="rounded-2xl border border-slate-200/75 bg-[#FAF9F7] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.02)] sm:p-7"
              >
                <p className="text-xs font-semibold tracking-tight text-[#1E3A5F]">
                  {copy.hero.eyebrow}
                </p>
                <h2 className="mt-2 text-balance text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
                  {copy.hero.tocTitle}
                </h2>
                <p className="mt-2.5 text-balance text-sm leading-[1.7] text-slate-600">
                  {copy.hero.subtitle}
                </p>

                <div className="mt-7 divide-y divide-slate-200/70 border-t border-slate-200/70">
                  {copy.hero.steps.map((item) => (
                    <div key={item.title} className="py-5">
                      <h3 className="text-balance text-[15px] font-semibold tracking-tight text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-[1.7] text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 큰글씨·음성 모드 (Easy-Read) 자연 연결 카드 */}
                <div className="mt-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {isEn ? BRAND.easyReadNameEn : BRAND.easyReadName}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {isEn
                          ? 'A dedicated large-text and read-aloud screen for reviewing key clauses calmly and sharing with family.'
                          : '큰 글씨와 음성 읽어주기로 계약서 핵심을 천천히 확인하고 가족과 공유할 수 있는 전용 화면입니다.'}
                      </p>
                    </div>
                    <Link
                      href={withLangHref('/senior', lang)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:min-h-[38px]"
                    >
                      {isEn ? 'Open Easy-Read' : '큰글씨 화면 열기'}
                    </Link>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* 하단 푸터 */}
      <footer className="mt-auto border-t border-slate-200/75 bg-[#F8FAFC]">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <BrandLogo variant="mark" className="h-4 w-4" />
              <span>{isEn ? BRAND.brandName : BRAND.displayName}</span>
            </div>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <p className="leading-relaxed">{copy.footer.disclaimer}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link
              href={withLangHref('/senior', lang)}
              className="font-medium text-[#1E3A5F] transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {isEn ? BRAND.easyReadShortNameEn : BRAND.easyReadName}
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <Link
              href={withLangHref('/about', lang)}
              className="text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {copy.footer.aboutLink}
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <Link
              href={withLangHref('/contact', lang)}
              className="text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {copy.footer.contactLink}
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('disclaimer')}
              className="text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {copy.footer.disclaimerLink}
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <Link
              href={withLangHref('/privacy', lang)}
              className="font-medium text-slate-700 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {copy.footer.privacyLink}
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <a
              href={feedbackFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackFeedbackClick(isEn ? 'footer_en' : 'footer')}
              className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              <span>{copy.footer.feedbackLink}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* 모의 계약서 전용 체험 모달 */}
      <SamplePickerModal
        lang={lang}
        isOpen={sampleModal.isOpen}
        initialSampleKey={sampleModal.sampleKey}
        isLoading={isLoading}
        onAnalyzeSample={handleAnalyzeSampleFromModal}
        onClose={() => setSampleModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* 전송 전 가림 미리보기·직접 편집 모달 */}
      <PreSendMaskPreviewModal
        lang={lang}
        isOpen={isMaskPreviewOpen}
        rawText={contractText}
        isSubmitting={isLoading}
        onConfirmSend={handleConfirmMaskedTextSend}
        onClose={() => setIsMaskPreviewOpen(false)}
      />

      {/* 면책 고지 및 개인정보 국외이전 요약 모달 */}
      <LegalModal
        lang={lang}
        isOpen={legalModal.isOpen}
        initialTab={legalModal.tab}
        onClose={closeLegalModal}
      />

      {/* 알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
