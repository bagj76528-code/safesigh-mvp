'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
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
import {
  CategoryTabs,
  getCategoryTabId,
} from '@/components/safesign/CategoryTabs';
import {
  InputPanel,
  type InputMode,
} from '@/components/safesign/InputPanel';
import { ResultReport } from '@/components/safesign/ResultReport';
import { ProWaitlistModal } from '@/components/safesign/ProWaitlistModal';
import { AffiliateBanner } from '@/components/AffiliateBanner';
import { Toast, type ToastState } from '@/components/safesign/Toast';

type AnalysisPhase = 'idle' | 'loading' | 'success' | 'error';
type IntroStage = 'visible' | 'leaving' | 'hidden';

const NETWORK_ERROR_MESSAGE = '네트워크 연결을 확인하고 다시 시도해 주세요.';
const CATEGORY_PANEL_ID = 'safesign-input-panel';
const LOADING_STEPS = [
  '계약서 조항을 읽고 있습니다...',
  '독소조항 여부를 대조 중입니다...',
  '수정 요청 멘트를 작성 중입니다...',
] as const;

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
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [scrollToResultSeq, setScrollToResultSeq] = useState(0);

  const inputSectionRef = useRef<HTMLElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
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
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setImageFile(file);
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
  const canAnalyze = hasActiveInput && !isLoading;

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
          throw new Error('분석할 계약서 이미지를 선택해 주세요.');
        }
        const resized = await resizeImageToBase64(imageFile);
        payload.imageBase64 = resized.base64Data;
        payload.imageMimeType = resized.mimeType;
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

  const handleReset = useCallback(() => {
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

            <div
              id={CATEGORY_PANEL_ID}
              role="tabpanel"
              aria-labelledby={getCategoryTabId(category)}
            >
              <InputPanel
                category={category}
                inputMode={inputMode}
                onInputModeChange={setInputMode}
                contractText={contractText}
                onContractTextChange={setContractText}
                imageFile={imageFile}
                imagePreviewUrl={imagePreviewUrl}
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
          <div ref={resultSectionRef} className="scroll-mt-24">
            <ResultReport
              result={result}
              isSample={isSample}
              affiliateBanner={
                <AffiliateBanner
                  category={category}
                  status={result.overallStatus}
                  onNotify={showToast}
                />
              }
              onNotify={showToast}
              onOpenProModal={() => setIsProModalOpen(true)}
              onReset={handleReset}
            />
          </div>
        ) : null}
      </main>

      {/* 하단 고정 면책 안내 */}
      <footer className="mt-auto border-t border-slate-100 bg-white/80">
        <div className="mx-auto w-full max-w-3xl px-4 py-4 text-center sm:px-6">
          <p className="text-xs leading-relaxed text-slate-500">
            본 분석 결과는 참고용이며 공식 법률 자문을 대신하지 않습니다.
            개인정보는 가리고 업로드해 주세요.
          </p>
        </div>
      </footer>

      {/* PRO 리포트 사전 신청 모달 */}
      <ProWaitlistModal
        isOpen={isProModalOpen}
        contractCategory={category}
        onClose={() => setIsProModalOpen(false)}
      />

      {/* 복사/알림 토스트 */}
      <Toast toast={toast} />
    </div>
  );
}
