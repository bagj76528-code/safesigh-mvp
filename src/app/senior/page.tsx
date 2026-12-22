'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RotateCcw,
  Share2,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { SafeSignLogo } from '@/components/SafeSignLogo';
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
  iconClass: string;
  titleClass: string;
  headline: string;
  speechLead: string;
  isSafe: boolean;
}

const TRAFFIC_LIGHT_MAP: Record<OverallStatus, TrafficLightConfig> = {
  DANGER: {
    boxClass: 'bg-[#FFF0F0]',
    iconClass: 'text-[#D92D20]',
    titleClass: 'text-[#D92D20]',
    headline: '잠깐! 사인하시기 전에 꼭 확인하세요',
    speechLead: '잠깐, 사인하시기 전에 꼭 확인하셔야 할 내용이 있어요.',
    isSafe: false,
  },
  WARNING: {
    boxClass: 'bg-[#FFF8E6]',
    iconClass: 'text-[#B45309]',
    titleClass: 'text-[#B45309]',
    headline: '한 번 더 물어보고 사인하세요',
    speechLead: '사인하시기 전에 한 번 더 물어보시는 게 좋아요.',
    isSafe: false,
  },
  SAFE: {
    boxClass: 'bg-[#ECFDF3]',
    iconClass: 'text-[#067647]',
    titleClass: 'text-[#067647]',
    headline: '크게 위험한 내용은 보이지 않아요',
    speechLead: '크게 위험한 내용은 보이지 않아요.',
    isSafe: true,
  },
};

const RISK_STYLE_MAP: Record<
  RiskLevel,
  { label: string; numberClass: string; tagClass: string }
> = {
  HIGH: {
    label: '꼭 확인',
    numberClass: 'bg-[#FFF0F0] text-[#D92D20]',
    tagClass: 'text-[#D92D20]',
  },
  MEDIUM: {
    label: '물어보기',
    numberClass: 'bg-[#FFF8E6] text-[#B45309]',
    tagClass: 'text-[#B45309]',
  },
  LOW: {
    label: '안심',
    numberClass: 'bg-[#ECFDF3] text-[#067647]',
    tagClass: 'text-[#067647]',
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
    return (
      name.includes('google') &&
      (name.includes('한국') || name.includes('korean'))
    );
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
  const [copiedClauseId, setCopiedClauseId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cachedAudioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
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
      setCopiedClauseId(null);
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
          setErrorMessage('결과를 불러오지 못했어요. 다시 한 번 눌러 주세요.');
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
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage(
        '사진 파일만 올릴 수 있어요. 계약서를 사진으로 찍어 주세요.',
      );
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
    setCopiedClauseId(null);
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

  const playAudioUrl = useCallback(async (audioUrl: string): Promise<boolean> => {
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
  }, []);

  const handleToggleSpeech = async () => {
    if (!result || result.status !== 'OK') return;
    if (ttsState === 'loading') return;

    if (ttsState === 'playing') {
      stopPlayback();
      return;
    }

    setTtsNotice(null);
    const script = buildSpeechScript(result);

    // 같은 결과에 대해 이미 생성한 오디오 URL이 있으면 재요청 없이 즉시 재사용
    if (cachedAudioUrlRef.current) {
      const played = await playAudioUrl(cachedAudioUrlRef.current);
      if (played) return;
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
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      speakWithBrowserFallback(script);
    } finally {
      clearTimeout(timeoutId);
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  };

  const handleCopyClauseMessage = async (clauseId: string, message: string) => {
    const copied = await copyTextWithFallback(message);
    if (!copied) return;
    setCopiedClauseId(clauseId);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedClauseId(null);
      copyTimerRef.current = null;
    }, 2200);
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
        showShareNotice('가족에게 결과를 보냈어요.');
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
      showShareNotice(
        '복사가 되지 않았어요. 화면을 캡처해서 가족에게 보내 주세요.',
      );
    }
  };

  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-[#F2F4F6] font-sans text-[19px] leading-relaxed text-[#191F28] sm:text-[20px]"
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

      {/* 상단 고정 헤더: SafeSign S 로고 + 테두리 없는 일반 화면 텍스트 버튼 */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-xl py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <SafeSignLogo variant="mark" className="h-7 w-7" priority />
            <span className="text-[20px] font-bold tracking-tight text-[#191F28]">
              SafeSign{' '}
              <span className="font-semibold text-[#1E3A5F]">큰글씨</span>
            </span>
          </button>

          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl px-2.5 text-[16px] font-semibold text-[#4E5968] transition-colors hover:bg-[#F2F4F6] hover:text-[#191F28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            일반 화면
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-5 py-7 sm:py-10">
        {phase === 'idle' ? (
          /* 1. 첫 화면: 토스·카카오뱅크 스타일 테두리 없는 화이트 카드 + 차분한 개인정보 캡션 */
          <section aria-label="계약서 확인 시작" className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
              <div className="space-y-3">
                <h1 className="text-balance text-[28px] leading-[1.32] font-bold tracking-tight text-[#191F28] sm:text-[32px]">
                  사인하기 전에
                  <br />
                  사진만 찍어 보세요
                </h1>
                <p className="text-balance text-[19px] leading-relaxed text-[#4E5968] sm:text-[20px]">
                  어려운 계약서를 쉬운 말로 풀어드리고, 큰 소리로 읽어드려요.
                </p>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1E3A5F] px-6 py-4 text-[21px] font-bold tracking-tight text-white transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:text-[22px]"
                >
                  <Camera
                    className="h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>계약서 사진 찍어 확인하기</span>
                </button>

                <button
                  type="button"
                  onClick={handleTrySample}
                  className="flex min-h-[64px] w-full items-center justify-center rounded-2xl bg-[#E5E8EB] px-6 py-4 text-[19px] font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:text-[20px]"
                >
                  예시 계약서로 미리 해보기
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 px-2 text-[15px] leading-relaxed text-[#4E5968] sm:text-[16px]">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A5F]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <p>
                사진 속 이름이나 주민번호는 가리고 찍으시면 더 안전해요. 올리신
                사진은 어디에도 저장되지 않아요.
              </p>
            </div>
          </section>
        ) : phase === 'loading' ? (
          /* 2. 분석 중 화면 */
          <section
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center space-y-6 rounded-3xl bg-white p-8 text-center shadow-sm sm:p-10"
          >
            <Loader2
              className="h-12 w-12 animate-spin text-[#1E3A5F]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <div className="space-y-2">
              <h2 className="text-balance text-[26px] font-bold tracking-tight text-[#191F28] sm:text-[28px]">
                계약서를 꼼꼼히 읽고 있어요
              </h2>
              <p className="text-[19px] text-[#4E5968] sm:text-[20px]">
                잠시만 기다려 주세요. 금방 알려드릴게요.
              </p>
            </div>
            {photoPreviewUrl ? (
              <div className="w-full max-w-xs overflow-hidden rounded-2xl bg-[#F2F4F6] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreviewUrl}
                  alt="찍으신 계약서 사진"
                  className="max-h-52 w-full rounded-xl object-contain"
                />
              </div>
            ) : null}
          </section>
        ) : phase === 'error' ? (
          /* 3. 오류 화면 */
          <section
            role="alert"
            className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="rounded-2xl bg-[#FFF0F0] p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-1 h-6 w-6 shrink-0 text-[#D92D20]"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <h2 className="text-[24px] font-bold tracking-tight text-[#D92D20]">
                    잠시 확인이 어려웠어요
                  </h2>
                  <p className="text-[19px] leading-relaxed text-[#191F28]">
                    {errorMessage ?? '다시 한 번 시도해 주세요.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[68px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1E3A5F] px-6 text-[20px] font-bold text-white transition-colors hover:bg-[#162C49]"
              >
                <Camera
                  className="h-6 w-6 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>사진 다시 찍어 확인하기</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E5E8EB] px-6 text-[19px] font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE]"
              >
                <RotateCcw
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>처음으로 돌아가기</span>
              </button>
            </div>
          </section>
        ) : result && result.status !== 'OK' ? (
          /* 4. 글자 판독 불가 / 계약서 아님 안내 화면 */
          <section className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
            <div className="rounded-2xl bg-[#FFF8E6] p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-1 h-6 w-6 shrink-0 text-[#B45309]"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <h2 className="text-[24px] font-bold tracking-tight text-[#B45309]">
                    {result.status === 'UNREADABLE'
                      ? '글자가 흐려서 잘 보이지 않았어요'
                      : '계약서 사진이 아닌 것 같아요'}
                  </h2>
                  <p className="text-[19px] leading-relaxed text-[#191F28]">
                    {result.status === 'UNREADABLE'
                      ? '밝은 곳에서 계약서 글자가 또렷하게 나오도록 가까이서 다시 찍어 주세요.'
                      : '계약서 내용이 잘 보이도록 종이 전체를 다시 찍어 주세요.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[68px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1E3A5F] px-6 text-[20px] font-bold text-white transition-colors hover:bg-[#162C49]"
              >
                <Camera
                  className="h-6 w-6 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>사진 다시 찍기</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E5E8EB] px-6 text-[19px] font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE]"
              >
                <RotateCcw
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>처음으로 돌아가기</span>
              </button>
            </div>
          </section>
        ) : result ? (
          /* 5. 결과 화면: 큰 소리로 읽어주기 + 테두리 없는 신호등 배너 + 흰색 조항 카드 + 가족 공유 */
          <section aria-label="계약서 확인 결과" className="space-y-5">
            {isSampleRun ? (
              <p className="px-1 text-[16px] font-semibold text-[#1E3A5F]">
                예시 계약서로 미리 해본 화면이에요
              </p>
            ) : null}

            {/* 최상단: 큰 소리로 읽어주기 (/api/tts SunHiNeural + 브라우저 TTS 자동 폴백) */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleToggleSpeech()}
                disabled={ttsState === 'loading'}
                aria-busy={ttsState === 'loading'}
                aria-pressed={ttsState === 'playing'}
                className={`flex min-h-[70px] w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-[21px] font-bold tracking-tight text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-90 sm:text-[22px] ${
                  ttsState === 'playing'
                    ? 'bg-[#D92D20] hover:bg-[#B42318] focus-visible:ring-[#D92D20]'
                    : 'bg-[#1E3A5F] hover:bg-[#162C49] focus-visible:ring-[#1E3A5F]'
                }`}
              >
                {ttsState === 'loading' ? (
                  <>
                    <Loader2
                      className="h-6 w-6 shrink-0 animate-spin"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>목소리 준비 중...</span>
                  </>
                ) : ttsState === 'playing' ? (
                  <>
                    <Square
                      className="h-5 w-5 shrink-0 fill-current"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>읽기 멈추기</span>
                  </>
                ) : (
                  <>
                    <Volume2
                      className="h-6 w-6 shrink-0"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>큰 소리로 읽어주기</span>
                  </>
                )}
              </button>

              {ttsNotice ? (
                <p
                  role="status"
                  className="rounded-2xl bg-white px-4 py-3 text-[16px] font-medium text-[#4E5968] shadow-sm"
                >
                  {ttsNotice}
                </p>
              ) : null}
            </div>

            {/* 신호등 상태 배너 (테두리 제거, 연한 배경 + 선명한 텍스트) */}
            {(() => {
              const traffic = TRAFFIC_LIGHT_MAP[result.overallStatus];
              return (
                <div
                  className={`rounded-3xl p-6 shadow-sm sm:p-7 ${traffic.boxClass}`}
                >
                  <div className="flex items-start gap-3">
                    {traffic.isSafe ? (
                      <CheckCircle2
                        className={`mt-1 h-7 w-7 shrink-0 ${traffic.iconClass}`}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className={`mt-1 h-7 w-7 shrink-0 ${traffic.iconClass}`}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    )}
                    <h1
                      className={`text-balance text-[25px] leading-[1.35] font-bold tracking-tight sm:text-[28px] ${traffic.titleClass}`}
                    >
                      {traffic.headline}
                    </h1>
                  </div>
                  <p className="mt-4 text-[19px] leading-relaxed text-[#191F28] sm:text-[20px]">
                    {result.summary}
                  </p>
                </div>
              );
            })()}

            {/* 핵심 확인 항목 카드 (최대 3개, 테두리 없는 흰색 카드 + 원형 번호 배지) */}
            {result.clauses.length > 0 ? (
              <div className="space-y-4 pt-1">
                <h2 className="px-1 text-[22px] font-bold tracking-tight text-[#191F28] sm:text-[24px]">
                  꼭 살펴보실 내용 {Math.min(result.clauses.length, 3)}가지
                </h2>

                {result.clauses.slice(0, 3).map((clause, idx) => {
                  const style = RISK_STYLE_MAP[clause.riskLevel];
                  const isCopied = copiedClauseId === clause.id;

                  return (
                    <article
                      key={clause.id}
                      className="rounded-3xl bg-white p-6 shadow-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${style.numberClass}`}
                        >
                          {idx + 1}
                        </span>
                        <span className={`text-[15px] font-bold ${style.tagClass}`}>
                          {style.label}
                        </span>
                      </div>

                      <h3 className="mt-3 text-[22px] leading-snug font-bold tracking-tight text-[#191F28]">
                        {clause.clauseTitle}
                      </h3>

                      <p className="mt-3 text-[19px] leading-relaxed text-[#333D4B] sm:text-[20px]">
                        {clause.plainExplanation}
                      </p>

                      {clause.politeMessage ? (
                        <div className="mt-5 rounded-2xl bg-[#F8FAFC] p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[15px] font-bold text-[#1E3A5F]">
                              이렇게 여쭤보세요
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyClauseMessage(
                                  clause.id,
                                  clause.politeMessage ?? '',
                                )
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                                isCopied
                                  ? 'bg-[#1E3A5F] text-white'
                                  : 'bg-white text-[#333D4B] shadow-2xs hover:bg-[#E5E8EB]'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  <span>복사됨</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  <span>문구 복사</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-2.5 text-[18px] leading-relaxed text-[#191F28] sm:text-[19px]">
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
                className="rounded-2xl bg-[#1E3A5F] p-5 text-center text-[19px] font-bold text-white shadow-sm sm:text-[20px]"
              >
                {shareNotice}
              </div>
            ) : null}

            {/* 하단 대형 액션 버튼: 카카오 옐로우 가족 공유 + 연회색 재촬영 + 화이트 처음으로 */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => void handleShareFamily()}
                className="flex min-h-[70px] w-full items-center justify-center gap-3 rounded-2xl bg-[#FEE500] px-6 py-4 text-[21px] font-bold tracking-tight text-[#191F28] shadow-sm transition-colors hover:bg-[#F5DC00] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#191F28] focus-visible:ring-offset-2 sm:text-[22px]"
              >
                <Share2
                  className="h-6 w-6 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>가족에게 결과 보내기</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCamera}
                className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#E5E8EB] px-6 py-4 text-[19px] font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] sm:text-[20px]"
              >
                <Camera
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>다른 계약서 사진 찍기</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-[18px] font-semibold text-[#4E5968] shadow-sm transition-colors hover:bg-[#F9FAFB] hover:text-[#191F28]"
              >
                <RotateCcw
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>처음으로 돌아가기</span>
              </button>
            </div>

            <div className="flex items-start justify-center gap-2 px-2 pt-2 text-[15px] leading-relaxed text-[#6B7684]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7684]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <p>
                이 안내는 이해를 돕기 위한 참고용이에요. 중요한 계약은 꼭 가족이나
                전문가와 함께 확인하세요.
              </p>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
