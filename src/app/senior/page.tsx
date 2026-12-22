'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { resizeImageToBase64 } from '@/utils/imageResize';
import { copyTextWithFallback } from '@/lib/clipboard';
import { redactPii } from '@/lib/redactPii';
import type {
  AnalyzeRequest,
  ContractAnalysisResult,
  OverallStatus,
  RiskLevel,
} from '@/types/contract';

const SENIOR_SAMPLE_CONTRACT = `부동산(원룸) 임대차 계약서

제1조 (보증금 반환) 임대인은 임차인의 퇴실 후 새로운 세입자가 구해진 시점에 보증금을 반환한다.
제2조 (수리 및 원상복구) 퇴실 시 도배, 장판, 벽지 변색 등 모든 생활 흔적에 대한 수리비는 임차인이 전액 부담하며 보증금에서 공제한다.
제3조 (중도 해지) 임차인이 계약 기간 중 이사할 경우, 남은 기간의 월세 전액과 중개수수료를 위약금으로 지급한다.`;

type SeniorPhase = 'idle' | 'loading' | 'success' | 'error';
type TtsState = 'idle' | 'loading' | 'playing';

const CLIENT_TTS_TIMEOUT_MS = 14_000;
const CLAUSE_ORDINALS = [
  '첫 번째로 확인하실 내용입니다.',
  '두 번째로 확인하실 내용입니다.',
  '세 번째로 확인하실 내용입니다.',
] as const;

interface TrafficLightConfig {
  boxClass: string;
  titleClass: string;
  headline: string;
  speechLead: string;
}

const TRAFFIC_LIGHT_MAP: Record<OverallStatus, TrafficLightConfig> = {
  DANGER: {
    boxClass: 'border-[3px] border-[#DC2626] bg-[#FEF2F2]',
    titleClass: 'text-[#991B1B]',
    headline: '🚨 잠깐! 사인하시기 전에 꼭 확인하세요',
    speechLead: '잠깐, 사인하시기 전에 꼭 확인하셔야 할 내용이 있어요.',
  },
  WARNING: {
    boxClass: 'border-[3px] border-[#CA8A04] bg-[#FEFCE8]',
    titleClass: 'text-[#854D0E]',
    headline: '⚠️ 한 번 더 물어보고 사인하세요',
    speechLead: '사인하시기 전에 한 번 더 물어보시는 게 좋아요.',
  },
  SAFE: {
    boxClass: 'border-[3px] border-[#16A34A] bg-[#F0FDF4]',
    titleClass: 'text-[#166534]',
    headline: '✅ 크게 위험한 내용은 보이지 않아요',
    speechLead: '크게 위험한 내용은 보이지 않아요.',
  },
};

const RISK_BADGE_MAP: Record<
  RiskLevel,
  { label: string; badgeClass: string; borderClass: string }
> = {
  HIGH: {
    label: '꼭 확인',
    badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]',
    borderClass: 'border-[#FCA5A5]',
  },
  MEDIUM: {
    label: '물어보기',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]',
    borderClass: 'border-[#FCD34D]',
  },
  LOW: {
    label: '안심',
    badgeClass: 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]',
    borderClass: 'border-[#86EFAC]',
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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
  return isRecord(data.riskCount);
}

function extractErrorMessage(data: unknown): string | null {
  if (!isRecord(data)) return null;
  if (typeof data.error === 'string' && data.error.trim().length > 0) {
    return data.error.trim();
  }
  return null;
}

function buildSpeechScript(result: ContractAnalysisResult): string {
  const traffic = TRAFFIC_LIGHT_MAP[result.overallStatus];
  const parts: string[] = [
    '분석이 끝났습니다.',
    traffic.speechLead,
    result.summary,
  ];

  result.clauses.slice(0, 3).forEach((clause, index) => {
    const ordinal =
      CLAUSE_ORDINALS[index] ?? `${index + 1}번째로 확인하실 내용입니다.`;
    parts.push(`${ordinal} ${clause.clauseTitle}. ${clause.plainExplanation}`);
  });

  return parts
    .join(' ')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ')
    .replace(/[*#_~`>|[\]]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function selectPreferredKoreanVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  const koreanVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith('ko'),
  );
  if (koreanVoices.length === 0) return undefined;

  const googleKorean = koreanVoices.find((voice) => {
    const name = voice.name.toLowerCase();
    return name.includes('google') && (name.includes('한국') || name.includes('korean'));
  });
  if (googleKorean) return googleKorean;

  const yunaVoice = koreanVoices.find((voice) =>
    voice.name.toLowerCase().includes('yuna'),
  );
  if (yunaVoice) return yunaVoice;

  return koreanVoices[0];
}

function buildFamilyShareText(
  result: ContractAnalysisResult,
  isSampleRun: boolean,
): string {
  const traffic = TRAFFIC_LIGHT_MAP[result.overallStatus];
  const header = isSampleRun
    ? '[세이프사인 예시 계약서 확인 결과]'
    : '[세이프사인 계약서 확인 결과]';

  const lines: string[] = [
    header,
    traffic.headline,
    '',
    `요약: ${result.summary}`,
  ];

  if (result.clauses.length > 0) {
    lines.push('', '꼭 확인해 볼 내용:');
    result.clauses.slice(0, 3).forEach((clause, idx) => {
      lines.push(
        `${idx + 1}. ${clause.clauseTitle}\n- ${clause.plainExplanation}`,
      );
    });
  }

  lines.push(
    '',
    '※ 참고용 안내이며, 중요한 계약은 가족이나 전문가와 함께 확인해 주세요.',
  );
  return lines.join('\n');
}

export default function SeniorSafeSignPage() {
  const [phase, setPhase] = useState<SeniorPhase>('idle');
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [isSampleRun, setIsSampleRun] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ttsState, setTtsState] = useState<TtsState>('idle');
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cachedAudioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPlayback = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // 일부 브라우저 예외 무시
      }
      audioRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // 일부 브라우저 예외 무시
      }
    }

    setTtsState('idle');
  }, []);

  const clearCachedAudio = useCallback(() => {
    stopPlayback();
    if (cachedAudioUrlRef.current) {
      URL.revokeObjectURL(cachedAudioUrlRef.current);
      cachedAudioUrlRef.current = null;
    }
  }, [stopPlayback]);

  useEffect(() => {
    return () => {
      clearCachedAudio();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, [clearCachedAudio]);

  const showShareNotice = useCallback((message: string) => {
    setShareNotice(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setShareNotice(null);
      noticeTimerRef.current = null;
    }, 6000);
  }, []);

  const clearPreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPhotoPreviewUrl(null);
  }, []);

  const runAnalysis = useCallback(
    async (payload: AnalyzeRequest, sampleFlag: boolean) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      clearCachedAudio();
      setPhase('loading');
      setErrorMessage(null);
      setShareNotice(null);
      setTtsNotice(null);
      setIsSampleRun(sampleFlag);

      try {
        const response = await fetch('/api/analyze-contract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            uiLang: 'ko',
            jurisdiction: 'KR',
            mode: 'senior',
          } satisfies AnalyzeRequest),
        });

        let parsed: unknown = null;
        try {
          parsed = await response.json();
        } catch {
          parsed = null;
        }

        if (!response.ok) {
          const apiErr = extractErrorMessage(parsed);
          setErrorMessage(
            apiErr ??
              '계약서를 읽는 중에 잠시 문제가 생겼어요. 조금 뒤에 다시 눌러 주세요.',
          );
          setPhase('error');
          return;
        }

        if (!isContractAnalysisResult(parsed)) {
          setErrorMessage(
            '결과를 불러오지 못했어요. 다시 한 번 눌러 주세요.',
          );
          setPhase('error');
          return;
        }

        setResult(parsed);
        setPhase('success');
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch {
        setErrorMessage(
          '인터넷 연결이 불안정해요. 연결을 확인하고 다시 시도해 주세요.',
        );
        setPhase('error');
      } finally {
        inFlightRef.current = false;
      }
    },
    [clearCachedAudio],
  );

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 사진을 다시 고를 수 있게 input value 초기화
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('사진 파일만 올릴 수 있어요. 계약서를 사진으로 찍어 주세요.');
      setPhase('error');
      return;
    }

    clearPreviewUrl();
    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setPhotoPreviewUrl(objectUrl);

    try {
      const resized = await resizeImageToBase64(file);
      await runAnalysis(
        {
          category: 'GENERAL',
          imageBase64: resized.base64Data,
          imageMimeType: resized.mimeType,
        },
        false,
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : '사진을 불러오지 못했어요. 밝은 곳에서 다시 찍어 주세요.';
      setErrorMessage(msg);
      setPhase('error');
    }
  };

  const handleOpenCamera = () => {
    if (phase === 'loading') return;
    fileInputRef.current?.click();
  };

  const handleTrySample = () => {
    if (phase === 'loading') return;
    clearPreviewUrl();
    const sanitized = redactPii(SENIOR_SAMPLE_CONTRACT).sanitizedText;
    void runAnalysis(
      {
        category: 'LEASE',
        contractText: sanitized,
      },
      true,
    );
  };

  const handleReset = () => {
    clearCachedAudio();
    clearPreviewUrl();
    setResult(null);
    setErrorMessage(null);
    setShareNotice(null);
    setTtsNotice(null);
    setIsSampleRun(false);
    setPhase('idle');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const speakWithBrowserFallback = useCallback((script: string) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      setTtsState('idle');
      setTtsNotice('이 기기에서는 소리 읽어주기 기능이 지원되지 않아요.');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = 'ko-KR';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;

      const preferredVoice = selectPreferredKoreanVoice(
        window.speechSynthesis.getVoices(),
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => setTtsState('playing');
      utterance.onend = () => setTtsState('idle');
      utterance.onerror = () => setTtsState('idle');

      setTtsState('playing');
      window.speechSynthesis.speak(utterance);
    } catch {
      setTtsState('idle');
      setTtsNotice('소리를 재생하지 못했어요. 기기 음량을 확인해 주세요.');
    }
  }, []);

  const playAudioUrl = useCallback(
    async (audioUrl: string): Promise<boolean> => {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {
          // ignore
        }
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
        setTtsState('idle');
      };

      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
        setTtsState('idle');
      };

      try {
        await audio.play();
        setTtsState('playing');
        return true;
      } catch {
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
        return false;
      }
    },
    [],
  );

  const handleToggleSpeech = async () => {
    if (!result || result.status !== 'OK') return;
    if (ttsState === 'loading') return;

    if (ttsState === 'playing') {
      stopPlayback();
      return;
    }

    setTtsNotice(null);
    const script = buildSpeechScript(result);

    // 같은 결과에 대해 이미 생성해 둔 오디오 URL이 있으면 API 재호출 없이 즉시 재사용
    if (cachedAudioUrlRef.current) {
      const played = await playAudioUrl(cachedAudioUrlRef.current);
      if (played) return;
      // 재생 실패 시 캐시를 비우고 폴백으로 전환
      URL.revokeObjectURL(cachedAudioUrlRef.current);
      cachedAudioUrlRef.current = null;
    }

    setTtsState('loading');

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TTS_TIMEOUT_MS);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: script }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`TTS API failed with status ${response.status}`);
      }

      const audioBlob = await response.blob();
      if (audioBlob.size === 0) {
        throw new Error('Empty audio blob received');
      }

      if (controller.signal.aborted) {
        return;
      }

      const objectUrl = URL.createObjectURL(audioBlob);
      cachedAudioUrlRef.current = objectUrl;

      const played = await playAudioUrl(objectUrl);
      if (!played) {
        speakWithBrowserFallback(script);
      }
    } catch {
      // 사용자가 페이지를 나가거나 초기화로 직접 중단한 경우는 폴백 재생하지 않음
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      // /api/tts 실패·타임아웃 시 브라우저 기본 speechSynthesis(Google 한국의 / Yuna 우선)로 자동 폴백
      speakWithBrowserFallback(script);
    } finally {
      clearTimeout(timeoutId);
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  };

  const handleShareFamily = async () => {
    if (!result || result.status !== 'OK') return;

    const shareText = buildFamilyShareText(result, isSampleRun);

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: '세이프사인 계약서 확인 결과',
          text: shareText,
        });
        showShareNotice('가족에게 결과를 보냈어요!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    const copied = await copyTextWithFallback(shareText);
    if (copied) {
      showShareNotice('복사되었습니다! 가족 카톡방에 붙여넣기 하세요');
    } else {
      showShareNotice('복사가 되지 않았어요. 화면을 캡처해서 가족에게 보내 주세요.');
    }
  };

  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-[#FFFFFF] font-sans text-[20px] leading-[1.65] text-[#111111]"
      style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}
    >
      {/* 카메라·앨범 즉시 연결용 숨김 파일 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => void handlePhotoChange(event)}
        aria-label="계약서 사진 찍기 또는 고르기"
        className="sr-only"
      />

      {/* 상단 고정 헤더: 브랜드 + 일반 화면으로 돌아가기 */}
      <header className="sticky top-0 z-20 border-b-2 border-slate-200 bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="text-left text-[22px] font-extrabold tracking-tight text-[#111111] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1E3A5F]"
          >
            세이프사인 <span className="text-[#1E3A5F]">큰글씨</span>
          </button>

          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border-2 border-slate-300 bg-[#FFFFFF] px-3.5 text-[16px] font-bold text-[#111111] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1E3A5F]"
          >
            일반 화면으로 돌아가기
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-5 py-8 sm:py-12">
        {phase === 'idle' ? (
          /* 1. 첫 화면: 거대한 사진 촬영 버튼 + 예시 체험 버튼 2개만 배치 */
          <section aria-label="계약서 확인 시작" className="space-y-8">
            <div className="space-y-3 text-center">
              <h1 className="text-balance text-[30px] leading-[1.3] font-extrabold tracking-tight text-[#111111] sm:text-[34px]">
                사인하기 전에
                <br />
                사진만 찍어 보세요
              </h1>
              <p className="text-balance text-[20px] leading-[1.6] text-[#222222]">
                어려운 계약서를 쉬운 말로 풀어드리고,
                <br className="hidden sm:inline" /> 큰 소리로 읽어드려요.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[88px] w-full items-center justify-center gap-3 rounded-2xl bg-[#111111] px-6 py-5 text-center text-[22px] font-extrabold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:text-[24px]"
              >
                <span aria-hidden="true" className="text-[28px]">
                  📷
                </span>
                <span>계약서 사진 찍어 확인하기</span>
              </button>

              <button
                type="button"
                onClick={handleTrySample}
                className="flex min-h-[68px] w-full items-center justify-center rounded-2xl border-2 border-[#111111] bg-[#FFFFFF] px-6 py-4 text-center text-[20px] font-bold text-[#111111] transition-colors hover:bg-slate-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2"
              >
                예시 계약서로 미리 해보기
              </button>
            </div>

            <p className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 text-[18px] leading-[1.6] text-[#222222]">
              사진 속 이름이나 주민번호는 손가락이나 종이로 가리고 찍으시면 더
              안전해요. 찍으신 사진은 따로 저장되지 않아요.
            </p>
          </section>
        ) : phase === 'loading' ? (
          /* 2. 분석 중 화면 */
          <section
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center space-y-6 py-12 text-center"
          >
            <div
              aria-hidden="true"
              className="h-16 w-16 animate-spin rounded-full border-[5px] border-slate-200 border-t-[#111111]"
            />
            <div className="space-y-2">
              <h2 className="text-balance text-[28px] font-extrabold text-[#111111]">
                계약서를 꼼꼼히 읽고 있어요
              </h2>
              <p className="text-[20px] text-[#333333]">
                잠시만 기다려 주세요. 금방 알려드릴게요.
              </p>
            </div>
            {photoPreviewUrl ? (
              <div className="w-full max-w-xs overflow-hidden rounded-2xl border-2 border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreviewUrl}
                  alt="찍으신 계약서 사진"
                  className="max-h-56 w-full object-contain bg-slate-50"
                />
              </div>
            ) : null}
          </section>
        ) : phase === 'error' ? (
          /* 3. 오류 화면 */
          <section
            role="alert"
            className="space-y-6 rounded-2xl border-[3px] border-[#DC2626] bg-[#FEF2F2] p-6"
          >
            <h2 className="text-[26px] font-extrabold text-[#991B1B]">
              잠시 확인이 어려웠어요
            </h2>
            <p className="text-[20px] leading-[1.6] text-[#111111]">
              {errorMessage ?? '다시 한 번 시도해 주세요.'}
            </p>
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[68px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111111] px-6 text-[21px] font-extrabold text-[#FFFFFF] hover:bg-[#1E293B]"
              >
                <span aria-hidden="true">📷</span>
                <span>사진 다시 찍어 확인하기</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center rounded-2xl border-2 border-[#111111] bg-[#FFFFFF] px-6 text-[20px] font-bold text-[#111111] hover:bg-slate-100"
              >
                처음 화면으로 돌아가기
              </button>
            </div>
          </section>
        ) : result && result.status !== 'OK' ? (
          /* 4. 글자 판독 불가 / 계약서 아님 안내 화면 */
          <section className="space-y-6 rounded-2xl border-[3px] border-[#CA8A04] bg-[#FEFCE8] p-6">
            <h2 className="text-[26px] font-extrabold text-[#854D0E]">
              {result.status === 'UNREADABLE'
                ? '글자가 흐려서 잘 보이지 않았어요'
                : '계약서 사진이 아닌 것 같아요'}
            </h2>
            <p className="text-[20px] leading-[1.6] text-[#111111]">
              {result.status === 'UNREADABLE'
                ? '밝은 곳에서 계약서 글자가 또렷하게 나오도록 가까이서 다시 찍어 주세요.'
                : '계약서 내용이 잘 보이도록 종이 전체를 다시 찍어 주세요.'}
            </p>
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[72px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111111] px-6 text-[22px] font-extrabold text-[#FFFFFF] hover:bg-[#1E293B]"
              >
                <span aria-hidden="true">📷</span>
                <span>사진 다시 찍기</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center rounded-2xl border-2 border-[#111111] bg-[#FFFFFF] px-6 text-[20px] font-bold text-[#111111] hover:bg-slate-100"
              >
                처음 화면으로 돌아가기
              </button>
            </div>
          </section>
        ) : result ? (
          /* 5. 결과 화면: 큰 소리 읽어주기 + 신호등 상태 카드 + 최대 3개 쉬운 해설 + 가족 공유 */
          <section aria-label="계약서 확인 결과" className="space-y-6">
            {isSampleRun ? (
              <div className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-3 text-[18px] font-bold text-[#1E3A5F]">
                예시 계약서로 미리 해본 화면이에요
              </div>
            ) : null}

            {/* 최상단: 거대한 음성 읽어주기 버튼 (/api/tts SunHiNeural + 브라우저 TTS 자동 폴백) */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleToggleSpeech()}
                disabled={ttsState === 'loading'}
                aria-busy={ttsState === 'loading'}
                aria-pressed={ttsState === 'playing'}
                className={`flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-[22px] font-extrabold text-[#FFFFFF] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-90 sm:text-[24px] ${
                  ttsState === 'playing'
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C] focus-visible:ring-[#DC2626]'
                    : 'bg-[#1E3A5F] hover:bg-[#162C49] focus-visible:ring-[#1E3A5F]'
                }`}
              >
                {ttsState === 'loading' ? (
                  <>
                    <Loader2
                      className="h-7 w-7 shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                    <span>목소리 준비 중...</span>
                  </>
                ) : ttsState === 'playing' ? (
                  <>
                    <span aria-hidden="true" className="text-[26px]">
                      ⏹️
                    </span>
                    <span>읽기 멈추기</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="text-[26px]">
                      🔊
                    </span>
                    <span>큰 소리로 읽어주기</span>
                  </>
                )}
              </button>

              {ttsNotice ? (
                <p
                  role="status"
                  className="rounded-xl bg-slate-100 px-4 py-3 text-[18px] font-semibold text-[#111111]"
                >
                  {ttsNotice}
                </p>
              ) : null}
            </div>

            {/* 신호등 상태 카드 */}
            {(() => {
              const traffic = TRAFFIC_LIGHT_MAP[result.overallStatus];
              return (
                <div className={`rounded-2xl p-6 ${traffic.boxClass}`}>
                  <h1
                    className={`text-balance text-[26px] leading-[1.35] font-extrabold sm:text-[30px] ${traffic.titleClass}`}
                  >
                    {traffic.headline}
                  </h1>
                  <p className="mt-4 text-[20px] leading-[1.65] font-medium text-[#111111]">
                    {result.summary}
                  </p>
                </div>
              );
            })()}

            {/* 핵심 확인 항목 (최대 3개) */}
            {result.clauses.length > 0 ? (
              <div className="space-y-4">
                <h2 className="pt-2 text-[24px] font-extrabold text-[#111111]">
                  꼭 살펴보실 내용 ({Math.min(result.clauses.length, 3)}가지)
                </h2>

                {result.clauses.slice(0, 3).map((clause, idx) => {
                  const style = RISK_BADGE_MAP[clause.riskLevel];
                  return (
                    <article
                      key={clause.id}
                      className={`rounded-2xl border-2 bg-[#FFFFFF] p-6 ${style.borderClass}`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex items-center rounded-full px-3.5 py-1 text-[17px] font-extrabold ${style.badgeClass}`}
                        >
                          {idx + 1}. {style.label}
                        </span>
                      </div>

                      <h3 className="mt-3 text-[23px] leading-[1.4] font-extrabold text-[#111111]">
                        {clause.clauseTitle}
                      </h3>

                      <p className="mt-3 text-[20px] leading-[1.7] text-[#111111]">
                        {clause.plainExplanation}
                      </p>

                      {clause.politeMessage ? (
                        <div className="mt-4 rounded-xl bg-[#F8FAFC] p-4">
                          <p className="text-[17px] font-bold text-[#1E3A5F]">
                            이렇게 여쭤보세요
                          </p>
                          <p className="mt-1.5 text-[19px] leading-[1.6] text-[#111111]">
                            “{clause.politeMessage}”
                          </p>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : null}

            {/* 가족 공유 알림 배너 */}
            {shareNotice ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border-[3px] border-[#1E3A5F] bg-[#EFF6FF] p-5 text-center text-[21px] font-extrabold text-[#1E3A5F]"
              >
                {shareNotice}
              </div>
            ) : null}

            {/* 하단 대형 액션 버튼: 가족에게 공유 + 다른 계약서 찍기 */}
            <div className="space-y-4 pt-2">
              <button
                type="button"
                onClick={() => void handleShareFamily()}
                className="flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#111111] bg-[#FEE500] px-6 py-4 text-[22px] font-extrabold text-[#111111] transition-colors hover:bg-[#F5DC00] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#111111] focus-visible:ring-offset-2 sm:text-[24px]"
              >
                <span aria-hidden="true" className="text-[26px]">
                  💬
                </span>
                <span>가족에게 결과 보내기</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[68px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111111] px-6 py-4 text-[21px] font-extrabold text-[#FFFFFF] hover:bg-[#1E293B]"
              >
                <span aria-hidden="true">📷</span>
                <span>다른 계약서 사진 찍기</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center rounded-2xl border-2 border-slate-300 bg-[#FFFFFF] px-6 py-4 text-[20px] font-bold text-[#111111] hover:bg-slate-100"
              >
                처음 화면으로 돌아가기
              </button>
            </div>

            <p className="pt-2 text-center text-[17px] leading-[1.6] text-[#444444]">
              이 안내는 이해를 돕기 위한 참고용이에요. 중요한 계약은 꼭 가족이나
              가까운 법률 상담 기관과 함께 확인하세요.
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}
