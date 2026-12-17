'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  MessageSquareHeart,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  SAMPLE_ANALYSIS_RESULT,
  type AnalyzeRequest,
  type ContractAnalysisResult,
  type ContractCategory,
} from '@/types/contract';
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
import type { PricingPlanId } from '@/components/safesign/pricingPlans';
import { Toast, type ToastState } from '@/components/safesign/Toast';

type AnalysisPhase = 'idle' | 'loading' | 'success' | 'error';
type IntroStage = 'visible' | 'leaving' | 'hidden';

const NETWORK_ERROR_MESSAGE = '네트워크 연결을 확인하고 다시 시도해 주세요.';
const CATEGORY_PANEL_ID = 'safesign-input-panel';
const BETA_FEEDBACK_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSf6dJ4k-k0HmdD7fGdGfAWWzd-FC-sNRhGMToJs11VtnjrAjg/viewform';
const LOADING_STEPS = [
  '계약서 조항을 읽고 있습니다...',
  '독소조항 여부를 대조 중입니다...',
  '수정 요청 멘트를 작성 중입니다...',
] as const;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
      if (!base64) {
        reject(new Error('PDF 파일을 읽는 데 실패했어요. 다시 시도해 주세요.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => {
      reject(new Error('PDF 파일을 읽는 중 오류가 발생했어요.'));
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

export default function SafeSignPage() {
  const [introStage, setIntroStage] = useState<IntroStage>('visible');
  const [category, setCategory] = useState<ContractCategory>('LABOR');
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [contractText, setContractText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const [phase, setPhase] = useState<AnalysisPhase>('idle');
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isAgreed, setIsAgreed] = useState(false);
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

  const openProModal = useCallback((planId: PricingPlanId) => {
    setProModal({ isOpen: true, planId });
  }, []);

  const closeProModal = useCallback(() => {
    setProModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openLegalModal = useCallback((tab: LegalModalTab) => {
    setLegalModal({ isOpen: true, tab });
  }, []);

  const closeLegalModal = useCallback(() => {
    setLegalModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const inputSectionRef = useRef<HTMLElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  const dismissIntro = useCallback((openSample = false) => {
    setIntroStage('leaving');
    if (introTimerRef.current !== null) {
      clearTimeout(introTimerRef.current);
    }
    introTimerRef.current = setTimeout(() => {
      setIntroStage('hidden');
      introTimerRef.current = null;
      if (openSample) {
        setErrorMessage(null);
        setResult(SAMPLE_ANALYSIS_RESULT);
        setIsSample(true);
        setPhase('success');
        setScrollToResultSeq((prev) => prev + 1);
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

  // 언마운트 시 이미지 미리보기 Object URL 정리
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
      setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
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

  // 토스트 및 인트로 전환 타이머 정리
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

  const isLoading = phase === 'loading';
  const hasActiveInput =
    inputMode === 'text'
      ? contractText.trim().length > 0
      : imageFile !== null;
  const canAnalyze = hasActiveInput && isAgreed && !isLoading;

  const handleSampleExperience = () => {
    if (isLoading) return;
    setErrorMessage(null);
    setResult(SAMPLE_ANALYSIS_RESULT);
    setIsSample(true);
    setPhase('success');
    setScrollToResultSeq((prev) => prev + 1);
  };

  const handleAnalyze = async () => {
    if (!canAnalyze || inFlightRef.current) return;

    inFlightRef.current = true;
    setLoadingStepIndex(0);
    setPhase('loading');
    setErrorMessage(null);
    setIsSample(false);

    try {
      const payload: AnalyzeRequest = { category };

      if (inputMode === 'image') {
        if (!imageFile) {
          throw new Error('분석할 계약서 사진 또는 PDF 파일을 선택해 주세요.');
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
        setErrorMessage(NETWORK_ERROR_MESSAGE);
        setPhase('error');
        return;
      }

      let parsedBody: unknown;
      try {
        parsedBody = await response.json();
      } catch {
        setErrorMessage(NETWORK_ERROR_MESSAGE);
        setPhase('error');
        return;
      }

      if (!response.ok) {
        const apiError = extractApiError(parsedBody);
        setErrorMessage(apiError ?? NETWORK_ERROR_MESSAGE);
        setPhase('error');
        return;
      }

      if (!isContractAnalysisResult(parsedBody)) {
        setErrorMessage(NETWORK_ERROR_MESSAGE);
        setPhase('error');
        return;
      }

      setResult(parsedBody);
      setIsSample(false);
      setPhase('success');
      setScrollToResultSeq((prev) => prev + 1);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : NETWORK_ERROR_MESSAGE;
      setErrorMessage(message);
      setPhase('error');
    } finally {
      setLoadingStepIndex(0);
      inFlightRef.current = false;
    }
  };

  // 다른 계약서 분석하기: 입력·파일·미리보기·동의·결과 모두 완전 초기화 후 최상단 이동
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
    LOADING_STEPS[loadingStepIndex] ?? LOADING_STEPS[0];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 font-sans text-slate-900">
      {/* 풀스크린 인트로(스플래시) 화면 */}
      {introStage !== 'hidden' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="SafeSign 세이프사인 인트로"
          className={`fixed inset-0 z-50 flex min-h-screen flex-col items-center justify-center overflow-y-auto bg-slate-950 px-6 py-10 text-center text-white transition-opacity duration-300 ${
            introStage === 'leaving'
              ? 'pointer-events-none opacity-0'
              : 'opacity-100'
          }`}
        >
          {/* 배경 은은한 앰비언트 그라데이션 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(99,102,241,0.22),rgba(15,23,42,0)_62%)]"
          />

          <div className="relative z-10 flex w-full max-w-md flex-col items-center">
            {/* 정중앙 메인 문양: SafeSignEmblem (유리 프레임 없이 단독 크게 배치) */}
            <div className="mb-8 sm:mb-10">
              <SafeSignEmblem className="h-44 w-44 sm:h-52 sm:w-52" />
            </div>

            <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-[11px] font-semibold tracking-widest text-indigo-200">
              AI CONTRACT SCANNER
            </span>

            <h2 className="mt-4 flex items-baseline justify-center gap-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              <span>SafeSign</span>
              <span className="text-xl font-bold text-slate-300 sm:text-2xl">
                세이프사인
              </span>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              서명 전 10초, 계약서 독소조항 AI 스캐너
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              사진 한 장이나 텍스트로 불리한 조항과 수정 요청 멘트까지 바로 확인하세요.
            </p>

            <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
              <button
                type="button"
                onClick={() => dismissIntro(false)}
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-slate-950 shadow-lg shadow-indigo-950/40 transition-all hover:bg-slate-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-[15px]"
              >
                <span>계약서 스캔 시작하기</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => dismissIntro(true)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-indigo-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                <span>샘플 위험 계약서로 바로 체험하기</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 상단 고정 글래스 헤더 */}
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
                  세이프사인
                </span>
              </h1>
              <p className="truncate text-xs text-slate-500 sm:text-[13px]">
                서명 전 10초, 계약서 독소조항 AI 스캐너
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* 입력 카드 */}
        <section
          ref={inputSectionRef}
          aria-label="계약서 입력"
          className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          {/* 상단 타이틀 + 인디고 샘플 체험 배지 버튼 */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                계약서를 올려주세요
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                유형을 고른 뒤 텍스트를 붙여넣거나 사진을 올리면 AI가 불리한 조항을 찾아드려요.
              </p>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleSampleExperience}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-[13px]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <span className="whitespace-nowrap">샘플 위험 계약서로 체험하기</span>
            </button>
          </div>

          <div className="mt-6 space-y-5">
            <CategoryTabs
              selected={category}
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
                  개인정보를 가린 뒤 업로드해 주세요
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  이름, 주민등록번호, 연락처, 주소, 계좌번호 등 민감한 개인정보는
                  모자이크하거나 지운 상태로 올려주세요. 입력하신 계약서는 자체
                  서버에 저장되지 않으며, AI 분석을 위해 외부 API(Google Gemini)로
                  전송된 후 즉시 파기됩니다.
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
                  className="mt-0.5 flex h-11 w-11 -m-2.5 shrink-0 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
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
                    <strong className="font-bold text-indigo-700">[필수]</strong>{' '}
                    계약서 내 개인정보(주민번호·연락처·계좌 등)를 직접 가렸으며, AI
                    분석을 위한 해외 서버(Google LLC) 전송 및 AI 분석의 참고용
                    한계(법률 자문 아님)를 확인하고 동의합니다.
                  </span>{' '}
                  <button
                    type="button"
                    onClick={() => openLegalModal('privacy')}
                    className="inline font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-2 transition-colors hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    [상세 보기]
                  </button>
                </div>
              </div>

              {hasActiveInput && !isAgreed && !isLoading ? (
                <p className="mt-2 pl-8 text-[11px] font-medium text-amber-800">
                  위 필수 동의 항목을 체크하면 AI 분석을 시작할 수 있어요.
                </p>
              ) : null}
            </div>

            {/* 메인 CTA 버튼 + 단계별 로딩 표시 */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={!canAnalyze}
                aria-busy={isLoading}
                onClick={handleAnalyze}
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
                    <span>AI 독소조항 정밀 분석하기</span>
                  </>
                )}
              </button>

              {isLoading ? (
                <div
                  className="flex items-center justify-center gap-1.5 pt-0.5"
                  aria-hidden="true"
                >
                  {LOADING_STEPS.map((step, index) => (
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

        {/* 결과 리포트 섹션 */}
        {phase === 'success' && result ? (
          <div ref={resultSectionRef} className="scroll-mt-24 space-y-5">
            <ResultReport
              result={result}
              category={category}
              isSample={isSample}
              affiliateBanner={
                <AffiliateBanner
                  category={category}
                  status={result.overallStatus}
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
              aria-label="베타 사용 후기 설문"
              className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-500">
                    <MessageSquareHeart
                      className="h-3.5 w-3.5 text-indigo-500"
                      aria-hidden="true"
                    />
                    <span>BETA FEEDBACK · 익명 1분 설문</span>
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold leading-snug tracking-tight text-slate-800 sm:text-[15px]">
                    방금 본 분석 결과와 카톡 멘트, 실전에서 쓸 만했나요?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
                    헷갈렸던 점이나 개선 아이디어를 익명으로 남겨주시면 서비스
                    개선에 바로 반영됩니다.
                  </p>
                </div>

                <a
                  href={BETA_FEEDBACK_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto sm:text-[13px]"
                >
                  <span>1분 사용 후기 남기기</span>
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
            세이프사인(SafeSign)은 계약서 검토를 돕는 AI 텍스트 분석 유틸리티이며,
            법무법인 또는 법률·노무 자문 서비스가 아닙니다. 제공되는 분석 결과 및
            수정 멘트 초안은 참고용으로만 활용해 주시기 바라며, 이를 근거로 한 계약
            체결·분쟁 등에 대해 서비스 운영자는 법적 책임을 지지 않습니다.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => openLegalModal('disclaimer')}
              className="inline-flex min-h-[44px] items-center px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              면책 고지 및 이용 안내
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="inline-flex min-h-[44px] items-center px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              개인정보 처리 및 국외 이전 안내
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <a
              href={BETA_FEEDBACK_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 px-2 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <span>베타 피드백 남기기</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* 법률 면책 및 개인정보 국외 이전 상세 모달 */}
      <LegalModal
        isOpen={legalModal.isOpen}
        initialTab={legalModal.tab}
        onClose={closeLegalModal}
      />

      {/* 3단계 플랜 사전 신청 모달 */}
      <ProWaitlistModal
        isOpen={proModal.isOpen}
        initialPlanId={proModal.planId}
        contractCategory={category}
        onClose={closeProModal}
      />

      {/* 복사/알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
