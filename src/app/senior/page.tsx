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
  FileText,
  Images,
  Loader2,
  Plus,
  RotateCcw,
  RotateCw,
  Share2,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SafeSignLogo } from '@/components/SafeSignLogo';
import { copyTextWithFallback } from '@/lib/clipboard';
import { redactPii } from '@/lib/redactPii';
import {
  MAX_SENIOR_PHOTOS,
  prepareSeniorPhotosForUpload,
  processSeniorPhotoFile,
  revokePhotoPreviewUrl,
  rotateSeniorPhoto90,
  type SeniorPhotoItem,
} from '@/utils/seniorImage';
import type {
  AnalyzeRequest,
  ContractAnalysisResult,
  OverallStatus,
  RiskLevel,
  UnreadableReason,
} from '@/types/contract';

const SENIOR_SAMPLE_CONTRACT = `부동산(원룸) 임대차 계약서

제1조 (보증금 반환) 임대인은 임차인의 퇴실 후 새로운 세입자가 구해진 시점에 보증금을 반환한다.
제2조 (수리 및 원상복구) 퇴실 시 도배, 장판, 벽지 변색 등 모든 생활 흔적에 대한 수리비는 임차인이 전액 부담하며 보증금에서 공제한다.
제3조 (중도 해지) 임차인이 계약 기간 중 이사할 경우, 남은 기간의 월세 전액과 중개수수료를 위약금으로 지급한다.`;

type SeniorPhase = 'idle' | 'review' | 'analyzing' | 'result';
type TtsState = 'idle' | 'loading' | 'playing';

interface NoticeBanner {
  tone: 'danger' | 'info';
  title: string;
  body: string;
}

const ANALYZE_TIMEOUT_MS = 50_000;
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

const UNREADABLE_REASON_COPY: Record<
  UnreadableReason,
  { title: string; guide: string }
> = {
  blurry: {
    title: '사진이 흐려서 글자가 잘 안 보여요',
    guide:
      '두 손으로 폰을 고정하고 글자에 초점이 맞은 뒤 다시 찍어 주세요.',
  },
  dark: {
    title: '사진이 어두워서 글자가 잘 안 보여요',
    guide: '밝은 조명 아래로 옮겨서 그림자가 지지 않게 다시 찍어 주세요.',
  },
  glare: {
    title: '빛이 반사되어 글자가 가려졌어요',
    guide: '조명이 종이에 비치지 않도록 각도를 살짝 바꿔 다시 찍어 주세요.',
  },
  cutoff: {
    title: '계약서 끝부분이 잘렸어요',
    guide: '종이 네 모서리와 작은 글씨가 모두 들어오게 다시 찍어 주세요.',
  },
  low_res: {
    title: '작은 글씨가 선명하지 않아요',
    guide: '글자가 크게 보이도록 조금 더 가까이서 찍어 주세요.',
  },
  mixed: {
    title: '글자를 읽기 어려운 사진이 있어요',
    guide: '밝은 곳에서 흔들리지 않게 붉게 표시된 장을 다시 찍어 주세요.',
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
  const [photos, setPhotos] = useState<SeniorPhotoItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [isRotating, setIsRotating] = useState(false);

  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [isSampleRun, setIsSampleRun] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<NoticeBanner | null>(null);

  const [ttsState, setTtsState] = useState<TtsState>('idle');
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [copiedClauseId, setCopiedClauseId] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const retakeInputRef = useRef<HTMLInputElement | null>(null);

  const photosRef = useRef<SeniorPhotoItem[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cachedAudioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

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

  const revokeAllPhotos = useCallback((items: readonly SeniorPhotoItem[]) => {
    for (const item of items) {
      revokePhotoPreviewUrl(item.previewUrl);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (analyzeAbortRef.current) {
        analyzeAbortRef.current.abort();
      }
      clearCachedAudio();
      revokeAllPhotos(photosRef.current);
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, [clearCachedAudio, revokeAllPhotos]);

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

  const handleReset = useCallback(() => {
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
      analyzeAbortRef.current = null;
    }
    inFlightRef.current = false;
    clearCachedAudio();
    revokeAllPhotos(photosRef.current);
    setPhotos([]);
    setActiveIndex(0);
    setShowAddPicker(false);
    setResult(null);
    setNoticeBanner(null);
    setShareNotice(null);
    setTtsNotice(null);
    setCopiedClauseId(null);
    setIsSampleRun(false);
    setPhase('idle');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [clearCachedAudio, revokeAllPhotos]);

  const handleAddFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) {
      // 파일 선택 취소 시 무반응
      return;
    }

    const currentPhotos = photosRef.current;
    const remainingSlots = MAX_SENIOR_PHOTOS - currentPhotos.length;

    if (remainingSlots <= 0) {
      setNoticeBanner({
        tone: 'info',
        title: `사진은 최대 ${MAX_SENIOR_PHOTOS}장까지 올릴 수 있어요`,
        body: '다른 사진을 넣으시려면 먼저 한 장을 지워 주세요.',
      });
      setShowAddPicker(false);
      return;
    }

    const selectedFiles = Array.from(fileList);
    const wasTruncated = selectedFiles.length > remainingSlots;
    const filesToProcess = selectedFiles.slice(0, remainingSlots);

    setIsProcessingPhotos(true);
    setShowAddPicker(false);

    const addedItems: SeniorPhotoItem[] = [];
    let failedCount = 0;

    try {
      for (const file of filesToProcess) {
        try {
          const item = await processSeniorPhotoFile(file);
          addedItems.push(item);
        } catch {
          failedCount += 1;
        }
      }

      if (addedItems.length === 0) {
        setNoticeBanner({
          tone: 'danger',
          title: '사진을 열지 못했어요',
          body: 'JPG/PNG로 고르거나 직접 찍어 주세요.',
        });
        return;
      }

      const nextPhotos = [...currentPhotos, ...addedItems];
      setPhotos(nextPhotos);
      setActiveIndex(currentPhotos.length);
      setResult(null);
      setIsSampleRun(false);
      setPhase('review');

      if (failedCount > 0) {
        setNoticeBanner({
          tone: 'danger',
          title: '일부 사진을 열지 못했어요',
          body: '읽지 못한 파일은 빼고 담았어요. JPG/PNG로 고르거나 직접 찍어 주세요.',
        });
      } else if (wasTruncated) {
        setNoticeBanner({
          tone: 'info',
          title: `최대 ${MAX_SENIOR_PHOTOS}장까지만 담았어요`,
          body: `한 번에 ${MAX_SENIOR_PHOTOS}장까지 확인할 수 있어 앞의 ${MAX_SENIOR_PHOTOS}장만 넣었어요.`,
        });
      } else {
        setNoticeBanner(null);
      }

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleCameraChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    // 같은 사진 재선택 버그 방지를 위해 즉시 초기화
    event.target.value = '';
    void handleAddFiles(files);
  };

  const handleGalleryChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    event.target.value = '';
    void handleAddFiles(files);
  };

  const handleRetakeChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const currentPhotos = photosRef.current;
    const targetIndex = Math.min(activeIndex, currentPhotos.length - 1);
    const targetPhoto = currentPhotos[targetIndex];
    if (!targetPhoto) return;

    setIsProcessingPhotos(true);
    try {
      const replacement = await processSeniorPhotoFile(file, {
        existingId: targetPhoto.id,
      });

      const nextPhotos = currentPhotos.map((item, idx) =>
        idx === targetIndex ? replacement : item,
      );
      setPhotos(nextPhotos);
      revokePhotoPreviewUrl(targetPhoto.previewUrl);

      const stillNeedsRetake = nextPhotos.some((item) => item.needsRetake);
      if (!stillNeedsRetake) {
        setNoticeBanner(null);
      }
    } catch {
      setNoticeBanner({
        tone: 'danger',
        title: '사진을 열지 못했어요',
        body: 'JPG/PNG로 고르거나 직접 찍어 주세요.',
      });
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleRotateActivePhoto = async () => {
    if (isRotating || isProcessingPhotos || phase !== 'review') return;
    const currentPhotos = photosRef.current;
    const targetIndex = Math.min(activeIndex, currentPhotos.length - 1);
    const targetPhoto = currentPhotos[targetIndex];
    if (!targetPhoto) return;

    setIsRotating(true);
    try {
      const rotated = await rotateSeniorPhoto90(targetPhoto);
      setPhotos((prev) =>
        prev.map((item, idx) => (idx === targetIndex ? rotated : item)),
      );
      revokePhotoPreviewUrl(targetPhoto.previewUrl);
    } catch {
      setNoticeBanner({
        tone: 'danger',
        title: '사진을 돌리지 못했어요',
        body: '잠시 후 다시 눌러 보시거나 사진을 다시 찍어 주세요.',
      });
    } finally {
      setIsRotating(false);
    }
  };

  const handleDeleteActivePhoto = () => {
    if (isRotating || isProcessingPhotos) return;
    const currentPhotos = photosRef.current;
    if (currentPhotos.length === 0) return;

    const targetIndex = Math.min(activeIndex, currentPhotos.length - 1);
    const removed = currentPhotos[targetIndex];
    if (removed) {
      revokePhotoPreviewUrl(removed.previewUrl);
    }

    const nextPhotos = currentPhotos.filter((_, idx) => idx !== targetIndex);
    setPhotos(nextPhotos);
    setShowAddPicker(false);

    if (nextPhotos.length === 0) {
      setActiveIndex(0);
      setNoticeBanner(null);
      setPhase('idle');
      return;
    }

    setActiveIndex(Math.min(targetIndex, nextPhotos.length - 1));
    if (!nextPhotos.some((item) => item.needsRetake)) {
      setNoticeBanner(null);
    }
  };

  const callAnalyzeApi = useCallback(
    async (
      payload: AnalyzeRequest,
      sampleFlag: boolean,
      photoCount: number,
    ) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      clearCachedAudio();
      setPhase('analyzing');
      setNoticeBanner(null);
      setShareNotice(null);
      setTtsNotice(null);
      setCopiedClauseId(null);
      setIsSampleRun(sampleFlag);

      const controller = new AbortController();
      analyzeAbortRef.current = controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, ANALYZE_TIMEOUT_MS);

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
          signal: controller.signal,
        });

        let parsed: unknown = null;
        try {
          parsed = await response.json();
        } catch {
          parsed = null;
        }

        if (!response.ok) {
          const apiErr = extractErrorMessage(parsed);
          setNoticeBanner({
            tone: 'danger',
            title: '잠시 확인이 어려웠어요',
            body:
              apiErr ??
              '계약서를 읽는 중에 잠시 문제가 생겼어요. 사진은 그대로 남아 있으니 다시 눌러 주세요.',
          });
          setPhase(sampleFlag ? 'idle' : 'review');
          return;
        }

        if (!isContractAnalysisResult(parsed)) {
          setNoticeBanner({
            tone: 'danger',
            title: '결과를 불러오지 못했어요',
            body: '사진은 그대로 남아 있어요. 다시 한 번 눌러 주세요.',
          });
          setPhase(sampleFlag ? 'idle' : 'review');
          return;
        }

        // 판독 불가 게이트: 정상 사진 보존 + 문제 페이지 표시 및 자동 이동
        if (
          parsed.readability === 'unreadable' ||
          parsed.status === 'UNREADABLE'
        ) {
          if (sampleFlag) {
            setNoticeBanner({
              tone: 'danger',
              title: '예시 계약서를 불러오지 못했어요',
              body: '잠시 후 다시 눌러 주세요.',
            });
            setPhase('idle');
            return;
          }

          const reasonKey: UnreadableReason =
            parsed.unreadableReason ?? 'mixed';
          const reasonCopy = UNREADABLE_REASON_COPY[reasonKey];
          const validPages = (parsed.unreadablePages ?? []).filter(
            (page) => page >= 1 && page <= photoCount,
          );
          const flaggedPages =
            validPages.length > 0
              ? validPages
              : Array.from({ length: photoCount }, (_, idx) => idx + 1);

          setPhotos((prev) =>
            prev.map((item, idx) => {
              const pageNum = idx + 1;
              const isFlagged = flaggedPages.includes(pageNum);
              return {
                ...item,
                needsRetake: isFlagged,
                retakeReason: isFlagged ? reasonCopy.title : undefined,
              };
            }),
          );

          const firstFlaggedIndex = Math.max(
            0,
            Math.min(photoCount - 1, flaggedPages[0] - 1),
          );
          setActiveIndex(firstFlaggedIndex);

          const pageSummary =
            photoCount > 1 && validPages.length > 0
              ? `${validPages.map((p) => `${p}번째 장`).join(', ')}을 다시 찍어 주세요. `
              : '';

          setNoticeBanner({
            tone: 'danger',
            title: reasonCopy.title,
            body: `${pageSummary}${reasonCopy.guide}`,
          });
          setPhase('review');
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }

        // 계약서 아님 게이트: 사진 유지한 채 review 복귀
        if (
          parsed.readability === 'not_contract' ||
          parsed.status === 'NOT_A_CONTRACT'
        ) {
          setNoticeBanner({
            tone: 'danger',
            title: '계약서 사진이 아닌 것 같아요',
            body: '계약서 내용이 잘 보이도록 사진을 바꾸거나 다시 찍어 주세요.',
          });
          setPhase(sampleFlag ? 'idle' : 'review');
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }

        // 정상 분석 완료
        setPhotos((prev) =>
          prev.map((item) => ({
            ...item,
            needsRetake: false,
            retakeReason: undefined,
          })),
        );
        setResult(parsed);
        setPhase('result');
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch {
        if (controller.signal.aborted && !timedOut) {
          return;
        }
        setNoticeBanner({
          tone: 'danger',
          title: timedOut
            ? '확인 시간이 조금 길어졌어요'
            : '인터넷 연결이 불안정해요',
          body: timedOut
            ? '사진은 그대로 남아 있어요. 아래 버튼을 눌러 다시 확인해 주세요.'
            : '연결을 확인하신 뒤 그대로 다시 눌러 주세요.',
        });
        setPhase(sampleFlag ? 'idle' : 'review');
      } finally {
        clearTimeout(timeoutId);
        if (analyzeAbortRef.current === controller) {
          analyzeAbortRef.current = null;
        }
        inFlightRef.current = false;
      }
    },
    [clearCachedAudio],
  );

  const handleAnalyzePhotos = async () => {
    if (
      inFlightRef.current ||
      isProcessingPhotos ||
      isRotating ||
      photos.length === 0
    ) {
      return;
    }

    setShowAddPicker(false);

    try {
      const prepared = await prepareSeniorPhotosForUpload(photos);
      await callAnalyzeApi(
        {
          category: 'GENERAL',
          images: prepared.images,
        },
        false,
        photos.length,
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : '사진을 준비하는 중 문제가 생겼어요. 다시 시도해 주세요.';
      setNoticeBanner({
        tone: 'danger',
        title: '사진을 보낼 수 없어요',
        body: message,
      });
      setPhase('review');
    }
  };

  const handleTrySample = () => {
    if (inFlightRef.current || isProcessingPhotos) return;
    revokeAllPhotos(photosRef.current);
    setPhotos([]);
    setActiveIndex(0);
    setShowAddPicker(false);
    const sanitized = redactPii(SENIOR_SAMPLE_CONTRACT).sanitizedText;
    void callAnalyzeApi(
      {
        category: 'LEASE',
        contractText: sanitized,
      },
      true,
      0,
    );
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

  const safeActiveIndex =
    photos.length > 0 ? Math.min(activeIndex, photos.length - 1) : 0;
  const activePhoto = photos[safeActiveIndex] ?? null;
  const isMaxPhotosReached = photos.length >= MAX_SENIOR_PHOTOS;

  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-[#F2F4F6] font-sans text-[19px] leading-relaxed text-[#191F28] sm:text-[20px]"
      style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}
    >
      {/* 1) 카메라 바로 촬영 입력 (capture="environment") */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCameraChange}
        aria-label="지금 계약서 사진 찍기"
        className="sr-only"
      />

      {/* 2) 저장된 사진 다중 선택 입력 (capture 속성 없음, multiple) */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleGalleryChange}
        aria-label="저장된 계약서 사진 고르기"
        className="sr-only"
      />

      {/* 3) 현재 페이지 1장만 다시 찍기 입력 */}
      <input
        ref={retakeInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => void handleRetakeChange(event)}
        aria-label="선택한 사진 다시 찍기"
        className="sr-only"
      />

      {/* 상단 고정 헤더: SafeSign S 로고 + 일반 화면 텍스트 버튼 */}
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
          /* 1. 첫 화면 (idle): 지금 사진 찍기 / 저장된 사진 고르기 / 예시 체험 */
          <section aria-label="계약서 확인 시작" className="space-y-6">
            {noticeBanner ? (
              <div
                role="alert"
                className={`rounded-3xl p-5 shadow-sm ${
                  noticeBanner.tone === 'danger'
                    ? 'bg-[#FFF0F0] text-[#D92D20]'
                    : 'bg-white text-[#1E3A5F]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-1 h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-[19px] font-bold">{noticeBanner.title}</p>
                    <p className="text-[17px] leading-relaxed text-[#191F28]">
                      {noticeBanner.body}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
              <div className="space-y-3">
                <h1 className="text-balance text-[28px] leading-[1.32] font-bold tracking-tight text-[#191F28] sm:text-[32px]">
                  사인하기 전에
                  <br />
                  사진만 찍어 보세요
                </h1>
                <p className="text-balance text-[19px] leading-relaxed text-[#4E5968] sm:text-[20px]">
                  여러 장 계약서도 최대 5장까지 한 번에 보고, 쉬운 말로 크게
                  읽어드려요.
                </p>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  disabled={isProcessingPhotos}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1E3A5F] px-6 py-4 text-[21px] font-bold tracking-tight text-white transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-70 sm:text-[22px]"
                >
                  {isProcessingPhotos ? (
                    <Loader2
                      className="h-6 w-6 shrink-0 animate-spin"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  ) : (
                    <Camera
                      className="h-6 w-6 shrink-0"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  )}
                  <span>지금 사진 찍기</span>
                </button>

                <button
                  type="button"
                  disabled={isProcessingPhotos}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex min-h-[68px] w-full items-center justify-center gap-3 rounded-2xl bg-[#E5E8EB] px-6 py-4 text-[20px] font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-70 sm:text-[21px]"
                >
                  <Images
                    className="h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>저장된 사진 고르기</span>
                </button>

                <button
                  type="button"
                  disabled={isProcessingPhotos}
                  onClick={handleTrySample}
                  className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#F8FAFC] px-6 py-4 text-[18px] font-bold tracking-tight text-[#4E5968] transition-colors hover:bg-[#EEF2F6] hover:text-[#191F28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-70 sm:text-[19px]"
                >
                  <FileText
                    className="h-5 w-5 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>예시 계약서로 미리 해보기</span>
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 px-2 text-[15px] leading-relaxed text-[#4E5968] sm:text-[16px]">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A5F]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p>
                  이름·주민번호·계좌번호는 종이나 포스트잇으로 가리고 두 손으로
                  찍어 주세요.
                </p>
                <p>사진은 확인하는 동안만 쓰고 서버에 저장하지 않아요.</p>
              </div>
            </div>
          </section>
        ) : phase === 'review' && activePhoto ? (
          /* 2. 미리보기·편집 화면 (review) */
          <section aria-label="계약서 사진 확인 및 정리" className="space-y-5">
            {noticeBanner ? (
              <div
                role="alert"
                className={`rounded-3xl p-5 shadow-sm ${
                  noticeBanner.tone === 'danger'
                    ? 'bg-[#FFF0F0] text-[#D92D20]'
                    : 'bg-white text-[#1E3A5F]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-1 h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-[20px] font-bold tracking-tight">
                      {noticeBanner.title}
                    </p>
                    <p className="text-[18px] leading-relaxed text-[#191F28]">
                      {noticeBanner.body}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-[26px] font-bold tracking-tight text-[#191F28] sm:text-[28px]">
                  글씨가 잘 보이나요?
                </h1>
                <span className="text-[17px] font-bold text-[#1E3A5F]">
                  총 {photos.length}장 중 {safeActiveIndex + 1}번째 장
                </span>
              </div>

              {/* 중앙 큰 미리보기 (실제 회전된 Canvas 결과 이미지 표시) */}
              <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#F2F4F6] p-3">
                {activePhoto.needsRetake ? (
                  <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#D92D20] px-3 py-1 text-[14px] font-bold text-white shadow-xs">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>다시 찍기 필요</span>
                  </span>
                ) : null}

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePhoto.previewUrl}
                  alt={`계약서 ${safeActiveIndex + 1}번째 장 미리보기`}
                  className="mx-auto max-h-[380px] min-h-[220px] w-full rounded-xl object-contain"
                />
              </div>

              {/* 90° 실제 Canvas 회전 버튼 */}
              <button
                type="button"
                disabled={isRotating || isProcessingPhotos}
                onClick={() => void handleRotateActivePhoto()}
                className="mt-4 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F2F4F6] px-5 py-3 text-[18px] font-bold text-[#191F28] transition-colors hover:bg-[#E5E8EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:opacity-60"
              >
                {isRotating ? (
                  <Loader2
                    className="h-5 w-5 shrink-0 animate-spin"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                ) : (
                  <RotateCw
                    className="h-5 w-5 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                )}
                <span>{isRotating ? '돌리는 중...' : '90° 돌리기'}</span>
              </button>

              {/* 하단 썸네일 바 */}
              <div
                aria-label="촬영된 사진 목록"
                className="mt-5 flex items-center gap-2.5 overflow-x-auto pb-1"
              >
                {photos.map((photo, index) => {
                  const isActive = index === safeActiveIndex;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      aria-current={isActive ? 'true' : undefined}
                      aria-label={`${index + 1}번째 장 보기${photo.needsRetake ? ' (다시 찍기 필요)' : ''}`}
                      className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F2F4F6] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                        isActive
                          ? 'ring-[3px] ring-[#1E3A5F]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.previewUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-1 bottom-1 inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#191F28]/80 px-1.5 text-[12px] font-bold text-white">
                        {index + 1}
                      </span>
                      {photo.needsRetake ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 left-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D92D20] text-white"
                        >
                          <AlertTriangle
                            className="h-3.5 w-3.5"
                            strokeWidth={2.4}
                          />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 편집 및 추가 버튼 영역 (높이 56px 이상) */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isProcessingPhotos || isRotating}
                  onClick={() => retakeInputRef.current?.click()}
                  className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-white px-3 py-3 text-[17px] font-bold text-[#191F28] shadow-sm transition-colors hover:bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:opacity-60 sm:text-[18px]"
                >
                  <Camera
                    className="h-5 w-5 shrink-0 text-[#1E3A5F]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>이 사진 다시 찍기</span>
                </button>

                <button
                  type="button"
                  disabled={isProcessingPhotos || isRotating}
                  onClick={handleDeleteActivePhoto}
                  className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-white px-3 py-3 text-[17px] font-bold text-[#D92D20] shadow-sm transition-colors hover:bg-[#FFF5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D92D20] disabled:opacity-60 sm:text-[18px]"
                >
                  <Trash2
                    className="h-5 w-5 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>이 장 지우기</span>
                </button>
              </div>

              {/* 다음 장 추가 (5장이면 비활성화) */}
              {showAddPicker && !isMaxPhotosReached ? (
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="mb-2.5 px-1 text-[16px] font-bold text-[#4E5968]">
                    다음 장을 어떻게 넣을까요? ({photos.length}/{MAX_SENIOR_PHOTOS}장)
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isProcessingPhotos}
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-3 text-[17px] font-bold text-white hover:bg-[#162C49]"
                    >
                      <Camera
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>사진 찍기</span>
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingPhotos}
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#E5E8EB] px-3 text-[17px] font-bold text-[#191F28] hover:bg-[#D5D9DE]"
                    >
                      <Images
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>앨범 고르기</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isMaxPhotosReached || isProcessingPhotos || isRotating}
                  onClick={() => setShowAddPicker(true)}
                  className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E5E8EB] px-5 py-3 text-[19px] font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:bg-[#E5E8EB]/60 disabled:text-[#8B95A1]"
                >
                  <Plus
                    className="h-5 w-5 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>
                    {isMaxPhotosReached
                      ? `최대 ${MAX_SENIOR_PHOTOS}장까지 담았어요`
                      : `다음 장 추가 (${photos.length}/${MAX_SENIOR_PHOTOS}장)`}
                  </span>
                </button>
              )}

              {/* 메인 분석 시작 버튼 */}
              <button
                type="button"
                disabled={isProcessingPhotos || isRotating}
                onClick={() => void handleAnalyzePhotos()}
                className="flex min-h-[70px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1E3A5F] px-6 py-4 text-[21px] font-bold tracking-tight text-white shadow-sm transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-60 sm:text-[22px]"
              >
                {isProcessingPhotos ? (
                  <Loader2
                    className="h-6 w-6 shrink-0 animate-spin"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                )}
                <span>이대로 확인하기 (총 {photos.length}장)</span>
              </button>
            </div>
          </section>
        ) : phase === 'analyzing' ? (
          /* 3. 분석 중 화면 (analyzing) */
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
            {photos[0] ? (
              <div className="w-full max-w-xs overflow-hidden rounded-2xl bg-[#F2F4F6] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photos[0].previewUrl}
                  alt="확인 중인 계약서 사진"
                  className="max-h-52 w-full rounded-xl object-contain"
                />
                {photos.length > 1 ? (
                  <p className="mt-2 text-[15px] font-semibold text-[#4E5968]">
                    총 {photos.length}장 함께 확인 중
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : phase === 'result' && result ? (
          /* 4. 결과 화면 (result): 기존 TTS·신호등 배너·조항 카드·가족 공유 그대로 유지 */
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

            {/* 신호등 상태 배너 */}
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

            {/* 핵심 확인 항목 카드 (최대 3개) */}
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
                        <span
                          className={`text-[15px] font-bold ${style.tagClass}`}
                        >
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

            {/* 하단 대형 액션 버튼 */}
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
                onClick={handleReset}
                className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#E5E8EB] px-6 py-4 text-[19px] font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] sm:text-[20px]"
              >
                <RotateCcw
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>다른 계약서 확인하기</span>
              </button>
            </div>

            <div className="flex items-start justify-center gap-2 px-2 pt-2 text-[15px] leading-relaxed text-[#6B7684]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7684]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <p>
                사진은 확인하는 동안만 쓰고 서버에 저장하지 않아요. 중요한 계약은
                꼭 가족이나 전문가와 함께 확인하세요.
              </p>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
