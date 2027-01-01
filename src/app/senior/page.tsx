'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type MouseEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  ExternalLink,
  FileText,
  Gauge,
  Images,
  Loader2,
  Plus,
  PlusSquare,
  RotateCcw,
  RotateCw,
  Share,
  Share2,
  ShieldCheck,
  Smartphone,
  Square,
  Trash2,
  Type,
  Volume2,
} from 'lucide-react';
import {
  ALLOW_REAL_CONTRACT_UPLOAD,
  BRAND,
  FEEDBACK_FORM_URLS,
} from '@/config/brand';
import { getLawDisplay, resolveVerifiedLaws } from '@/data/lawWhitelist';
import {
  buildMockAnalysisResult,
  findMockContractById,
} from '@/data/mockContracts';
import { BrandLogo } from '@/components/BrandLogo';
import { ConsentSection } from '@/components/playn/ConsentSection';
import { LanguageToggle } from '@/components/playn/LanguageToggle';
import { useUiLang, withLangHref } from '@/lib/langStore';
import {
  hasSessionInterestClicked,
  recordInterestClick,
  subscribeInterestClicked,
  trackFeedbackClick,
  trackFunnelEvent,
  type FunnelSource,
} from '@/lib/analytics';
import { copyTextWithFallback } from '@/lib/clipboard';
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
  ClauseBadge,
  ClauseCheckCard,
  ContractAnalysisResult,
  OverallStatus,
  UiLang,
  UnreadableReason,
} from '@/types/contract';

type SeniorPhase = 'idle' | 'review' | 'analyzing' | 'result';
type AudioStatus = 'idle' | 'loading' | 'playing';
type CloseGuardTarget = 'new' | 'home' | null;
type InstallGuideEnv = 'kakaotalk' | 'ios' | 'other' | null;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NoticeBanner {
  tone: 'danger' | 'info';
  title: string;
  body: string;
}

const STORAGE_KEY_EXTRA_LARGE = 'playn_senior_extra_large';
const STORAGE_KEY_SLOW_TTS = 'playn_senior_slow_tts';
const SENIOR_PREFS_EVENT = 'playn-senior-prefs-change';

const ANALYZE_TIMEOUT_MS = 50_000;
const CLIENT_TTS_TIMEOUT_MS = 14_000;
const SLOW_PLAYBACK_RATE = 0.82;
const NORMAL_PLAYBACK_RATE = 1.0;

const ANALYZING_STEPS_KO = [
  '1단계: 계약서 글씨를 차근차근 읽고 있어요',
  '2단계: 법령상 확인이 필요한 항목을 찾고 있어요',
  '3단계: 쉬운 말로 알기 쉽게 정리하고 있어요',
] as const;

const ANALYZING_STEPS_EN = [
  'Step 1: Reading the contract text carefully',
  'Step 2: Checking clauses against South Korean statutes',
  'Step 3: Summarizing everything in plain English',
] as const;

const SENIOR_STATIC_FAQS_KO = [
  {
    question: '계약서가 여러 장이어도 한 번에 볼 수 있나요?',
    answer:
      '네, 실제 사진 업로드가 열린 환경에서는 한 번에 최대 5장까지 찍거나 앨범에서 골라 함께 확인할 수 있어요. 미리보기 화면에서 90° 돌리기나 흐린 장만 다시 찍기도 가능해요.',
  },
  {
    question: '소리로 듣는 기능은 어떻게 쓰나요?',
    answer:
      '결과 화면 맨 위의 [큰 소리로 읽어주기]나 각 항목 아래 [이 부분만 듣기]를 누르면 한국어 음성으로 읽어드려요. 위쪽 [느리게 듣기]를 켜면 천천히 들으실 수 있어요.',
  },
  {
    question: '찍은 계약서 사진은 어디에 저장되나요?',
    answer: `${BRAND.displayName} 자체 서버에는 저장하지 않고, 확인하는 동안만 AI 분석(Google LLC)에 일시 전송돼요. ${BRAND.photoPdfMaskingNotice}.`,
  },
  {
    question: '여기서 괜찮다고 나오면 바로 사인해도 되나요?',
    answer:
      '이 화면은 어려운 계약서를 쉽게 이해하도록 돕는 참고용 정보이며 법률 자문이 아니에요. 중요한 계약은 [가족에게 결과 보내기]로 가족과 나누거나 전문가와 꼭 함께 확인하신 뒤 사인해 주세요.',
  },
] as const;

const SENIOR_STATIC_FAQS_EN = [
  {
    question: 'Can I check multiple pages at once?',
    answer:
      'Yes, when photo upload is enabled, you can take or pick up to 5 pages at once, rotate any page 90°, or retake just a blurry page.',
  },
  {
    question: 'How does the read-aloud voice work?',
    answer:
      'Tap [Read Aloud] at the top of the report or [Listen to This Item] inside any card. Turn on [Slower Voice] above to listen at a calmer pace.',
  },
  {
    question: 'Are uploaded contract photos saved?',
    answer: `${BRAND.brandName} never stores your photos on its own servers. They are only processed transiently for AI review via Google LLC. ${BRAND.photoPdfMaskingNoticeEn}`,
  },
  {
    question: 'Does a clear check mean it is guaranteed safe to sign?',
    answer:
      'No. This is a reference reading helper, not legal advice. Always share important contracts with family or consult a qualified professional before signing.',
  },
] as const;

const CLAUSE_ORDINALS_KO = [
  '첫 번째로 확인하실 내용입니다.',
  '두 번째로 확인하실 내용입니다.',
  '세 번째로 확인하실 내용입니다.',
] as const;

const CLAUSE_ORDINALS_EN = [
  'First item to check.',
  'Second item to check.',
  'Third item to check.',
] as const;

interface TrafficLightConfig {
  boxClass: string;
  iconClass: string;
  titleClass: string;
  headline: string;
  speechLead: string;
  isSafe: boolean;
}

const TRAFFIC_LIGHT_MAP_KO: Record<OverallStatus, TrafficLightConfig> = {
  DANGER: {
    boxClass: 'bg-[#FFF0F0]',
    iconClass: 'text-[#B42318]',
    titleClass: 'text-[#B42318]',
    headline: '잠깐! 사인하시기 전에 꼭 확인하세요',
    speechLead: '잠깐, 사인하시기 전에 꼭 확인하셔야 할 내용이 있어요.',
    isSafe: false,
  },
  WARNING: {
    boxClass: 'bg-[#FFF8E6]',
    iconClass: 'text-[#92400E]',
    titleClass: 'text-[#92400E]',
    headline: '한 번 더 물어보고 사인하세요',
    speechLead: '사인하시기 전에 한 번 더 물어보시는 게 좋아요.',
    isSafe: false,
  },
  SAFE: {
    boxClass: 'bg-[#ECFDF3]',
    iconClass: 'text-[#067647]',
    titleClass: 'text-[#067647]',
    headline: '눈에 띄는 주요 확인 항목이 보이지 않아요',
    speechLead: '눈에 띄는 주요 확인 항목이 보이지 않아요.',
    isSafe: true,
  },
};

const TRAFFIC_LIGHT_MAP_EN: Record<OverallStatus, TrafficLightConfig> = {
  DANGER: {
    boxClass: 'bg-[#FFF0F0]',
    iconClass: 'text-[#B42318]',
    titleClass: 'text-[#B42318]',
    headline: 'Wait — check these points before signing',
    speechLead: 'Hold on. There are important points to check before signing.',
    isSafe: false,
  },
  WARNING: {
    boxClass: 'bg-[#FFF8E6]',
    iconClass: 'text-[#92400E]',
    titleClass: 'text-[#92400E]',
    headline: 'Double-check a few details before signing',
    speechLead: 'It is a good idea to ask about a few details before signing.',
    isSafe: false,
  },
  SAFE: {
    boxClass: 'bg-[#ECFDF3]',
    iconClass: 'text-[#067647]',
    titleClass: 'text-[#067647]',
    headline: 'No major points stood out',
    speechLead: 'No major points stood out in this contract.',
    isSafe: true,
  },
};

const BADGE_STYLE_MAP: Record<
  ClauseBadge,
  {
    numberClass: string;
    tagClass: string;
    pillClass: string;
    quoteBoxClass: string;
    quoteTextClass: string;
  }
> = {
  '확인 필요': {
    numberClass: 'bg-[#FFF0F0] text-[#B42318] ring-1 ring-[#FECDCA]',
    tagClass: 'text-[#B42318]',
    pillClass: 'bg-[#FFF0F0] text-[#B42318] ring-1 ring-[#FECDCA]',
    quoteBoxClass: 'border-l-4 border-[#D92D20] bg-[#FFF5F5]',
    quoteTextClass: 'text-[#7A271A]',
  },
  참고: {
    numberClass: 'bg-[#FFF8E6] text-[#92400E] ring-1 ring-[#FEDF89]',
    tagClass: 'text-[#92400E]',
    pillClass: 'bg-[#FFF8E6] text-[#92400E] ring-1 ring-[#FEDF89]',
    quoteBoxClass: 'border-l-4 border-[#D97706] bg-[#FFFBEB]',
    quoteTextClass: 'text-[#191F28]',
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

function subscribeSeniorPrefs(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === STORAGE_KEY_EXTRA_LARGE ||
      event.key === STORAGE_KEY_SLOW_TTS
    ) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(SENIOR_PREFS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(SENIOR_PREFS_EVENT, callback);
  };
}

function readStoredFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeStoredFlag(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // private browsing 등 무시
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SENIOR_PREFS_EVENT));
  }
}

function getServerFalse(): boolean {
  return false;
}

function subscribeStandalone(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mql = window.matchMedia('(display-mode: standalone)');
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', callback);
    return () => mql.removeEventListener('change', callback);
  }
  return () => {};
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  return mediaStandalone || iosStandalone;
}

function detectInstallGuideEnv(): Exclude<InstallGuideEnv, null> {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (/KAKAOTALK/i.test(ua)) {
    return 'kakaotalk';
  }
  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIosDevice) {
    return 'ios';
  }
  return 'other';
}

function applyAudioPlaybackRate(audio: HTMLAudioElement, isSlow: boolean): void {
  const rate = isSlow ? SLOW_PLAYBACK_RATE : NORMAL_PLAYBACK_RATE;
  const audioWithPitch = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    if ('preservesPitch' in audioWithPitch) {
      audioWithPitch.preservesPitch = true;
    }
    if ('mozPreservesPitch' in audioWithPitch) {
      audioWithPitch.mozPreservesPitch = true;
    }
    if ('webkitPreservesPitch' in audioWithPitch) {
      audioWithPitch.webkitPreservesPitch = true;
    }
    audio.playbackRate = rate;
  } catch {
    // 일부 브라우저 예외 무시
  }
}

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

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ')
    .replace(/[*#_~`>|[\]]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildFullSpeechScript(
  result: ContractAnalysisResult,
  lang: UiLang = 'ko',
): string {
  const isEn = lang === 'en';
  const traffic = (isEn ? TRAFFIC_LIGHT_MAP_EN : TRAFFIC_LIGHT_MAP_KO)[
    result.overallStatus
  ];
  const ordinals = isEn ? CLAUSE_ORDINALS_EN : CLAUSE_ORDINALS_KO;
  const parts: string[] = [
    isEn ? 'Your contract check is ready.' : '분석이 끝났습니다.',
    traffic.speechLead,
    result.summary,
  ];

  result.clauses.slice(0, 3).forEach((clause, index) => {
    const ordinal =
      ordinals[index] ??
      (isEn
        ? `Item ${index + 1} to check.`
        : `${index + 1}번째로 확인하실 내용입니다.`);
    const title = clause.clauseTitle ? `${clause.clauseTitle}. ` : '';
    parts.push(`${ordinal} ${title}${clause.reasonPlain}`);
  });

  return cleanSpeechText(parts.join(' '));
}

function buildClauseSpeechScript(
  clause: ClauseCheckCard,
  lang: UiLang = 'ko',
): string {
  const isEn = lang === 'en';
  const parts: string[] = [];
  if (clause.clauseTitle) {
    parts.push(clause.clauseTitle);
  }
  parts.push(clause.reasonPlain);
  if (clause.questionScript && clause.questionScript.trim().length > 0) {
    parts.push(
      isEn
        ? `Here is a polite question you can ask. ${clause.questionScript}`
        : `상대방에게는 이렇게 여쭤보시면 좋아요. ${clause.questionScript}`,
    );
  }
  return cleanSpeechText(parts.join('. '));
}

function selectPreferredVoice(
  voices: SpeechSynthesisVoice[],
  lang: UiLang,
): SpeechSynthesisVoice | undefined {
  if (lang === 'en') {
    const enVoices = voices.filter((voice) =>
      voice.lang.toLowerCase().startsWith('en'),
    );
    if (enVoices.length === 0) return undefined;
    const usPreferred = enVoices.find((voice) =>
      /en-us/i.test(voice.lang) && /google|samantha|jenny|aria/i.test(voice.name),
    );
    return usPreferred ?? enVoices[0];
  }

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
  lang: UiLang = 'ko',
): string {
  const isEn = lang === 'en';
  const traffic = (isEn ? TRAFFIC_LIGHT_MAP_EN : TRAFFIC_LIGHT_MAP_KO)[
    result.overallStatus
  ];
  const header = isEn
    ? isSampleRun
      ? `[${BRAND.brandName} Mock Contract Check Result]`
      : `[${BRAND.brandName} Contract Check Result]`
    : isSampleRun
      ? `[${BRAND.displayName} 모의 계약서 확인 결과]`
      : `[${BRAND.displayName} 계약서 확인 결과]`;

  const lines: string[] = [
    header,
    traffic.headline,
    '',
    isEn ? `Summary: ${result.summary}` : `요약: ${result.summary}`,
  ];

  if (result.clauses.length > 0) {
    lines.push('', isEn ? 'Key points to check:' : '꼭 확인해 볼 내용:');
    result.clauses.slice(0, 3).forEach((clause, idx) => {
      const heading =
        clause.clauseTitle ||
        (isEn ? `Item ${idx + 1}` : `확인 항목 ${idx + 1}`);
      lines.push(`${idx + 1}. ${heading}\n- ${clause.reasonPlain}`);
    });
  }

  lines.push(
    '',
    isEn
      ? `Note: ${BRAND.disclaimerShortEn}. Please review important contracts with family or a professional.`
      : `※ ${BRAND.disclaimerShort}. 중요한 계약은 가족이나 전문가와 함께 확인해 주세요.`,
  );
  return lines.join('\n');
}

export default function SeniorPlaynPage() {
  const router = useRouter();
  const [lang, setLang] = useUiLang();
  const isEn = lang === 'en';
  const trafficMap = isEn ? TRAFFIC_LIGHT_MAP_EN : TRAFFIC_LIGHT_MAP_KO;
  const analyzingSteps = isEn ? ANALYZING_STEPS_EN : ANALYZING_STEPS_KO;
  const staticFaqs = isEn ? SENIOR_STATIC_FAQS_EN : SENIOR_STATIC_FAQS_KO;

  // 하이드레이션 안전 로컬 설정 ([글씨 더 크게], [느리게 듣기])
  const isExtraLarge = useSyncExternalStore(
    subscribeSeniorPrefs,
    () => readStoredFlag(STORAGE_KEY_EXTRA_LARGE),
    getServerFalse,
  );
  const isSlowTts = useSyncExternalStore(
    subscribeSeniorPrefs,
    () => readStoredFlag(STORAGE_KEY_SLOW_TTS),
    getServerFalse,
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getServerFalse,
  );
  const interestClicked = useSyncExternalStore(
    subscribeInterestClicked,
    hasSessionInterestClicked,
    getServerFalse,
  );

  const [phase, setPhase] = useState<SeniorPhase>('idle');
  const [photos, setPhotos] = useState<SeniorPhotoItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [isRotating, setIsRotating] = useState(false);

  const [analyzingStep, setAnalyzingStep] = useState<0 | 1 | 2>(0);
  const [isAnalyzingLong, setIsAnalyzingLong] = useState(false);

  const [result, setResult] = useState<ContractAnalysisResult | null>(null);
  const [resultSource, setResultSource] = useState<FunnelSource>('mock');
  const [isSampleRun, setIsSampleRun] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<NoticeBanner | null>(null);
  const [isPrivacyAgreed, setIsPrivacyAgreed] = useState(false);
  const [isCrossBorderAgreed, setIsCrossBorderAgreed] = useState(false);

  // 오디오 단일 재생 제어(Mutex): 'full' | clause.id | null
  const [activeAudioKey, setActiveAudioKey] = useState<'full' | string | null>(
    null,
  );
  const [activeAudioStatus, setActiveAudioStatus] =
    useState<AudioStatus>('idle');
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [copiedClauseId, setCopiedClauseId] = useState<string | null>(null);

  // 실수 방지 확인창 & 가족 공유 2단계 붙여넣기 안내 모달 & 홈 화면 추가 모달
  const [closeGuardTarget, setCloseGuardTarget] =
    useState<CloseGuardTarget>(null);
  const [isSharePasteModalOpen, setIsSharePasteModalOpen] = useState(false);
  const [installGuideEnv, setInstallGuideEnv] = useState<InstallGuideEnv>(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);

  const cameraInputId = 'senior-camera-file-input';
  const galleryInputId = 'senior-gallery-file-input';
  const retakeInputId = 'senior-retake-file-input';

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const retakeInputRef = useRef<HTMLInputElement | null>(null);

  const deferredInstallPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const urlCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const photosRef = useRef<SeniorPhotoItem[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const isSlowTtsRef = useRef(isSlowTts);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // 재생 중 [느리게 듣기] 토글 시 즉시 playbackRate 반영 (음정 유지, API 재호출 없음)
  useEffect(() => {
    isSlowTtsRef.current = isSlowTts;
    if (audioRef.current) {
      applyAudioPlaybackRate(audioRef.current, isSlowTts);
    }
  }, [isSlowTts]);

  // 1단계 퍼널: 큰글씨 모드 방문 기록 + ?mock=senior-telecom 자동 진입
  useEffect(() => {
    trackFunnelEvent('funnel_visit', {
      mode: 'senior',
      source: 'mock',
    });

    const params = new URLSearchParams(window.location.search);
    const paramLang: UiLang =
      params.get('lang')?.trim().toLowerCase() === 'en' ? 'en' : 'ko';
    const matchedMock = findMockContractById(params.get('mock'), paramLang);
    if (!matchedMock) return;

    const timer = setTimeout(() => {
      const startedAt = performance.now();
      trackFunnelEvent('funnel_sample_select', {
        mode: 'senior',
        source: 'mock',
      });
      trackFunnelEvent('funnel_input_ready', {
        mode: 'senior',
        source: 'mock',
      });
      setResult(buildMockAnalysisResult(matchedMock, paramLang));
      setResultSource('mock');
      setIsSampleRun(true);
      setPhase('result');
      trackFunnelEvent('funnel_analyze_complete', {
        mode: 'senior',
        source: 'mock',
        duration_ms: Math.max(1, Math.round(performance.now() - startedAt)),
      });
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // 단계별 분석 로딩 타이머 (0초 → 3.5초 → 8초, 15초 이상 시 안내 문구 표시)
  useEffect(() => {
    if (phase !== 'analyzing') {
      return;
    }

    const step2Timer = setTimeout(() => {
      setAnalyzingStep(1);
    }, 3_500);

    const step3Timer = setTimeout(() => {
      setAnalyzingStep(2);
    }, 8_000);

    const longWaitTimer = setTimeout(() => {
      setIsAnalyzingLong(true);
    }, 15_000);

    return () => {
      clearTimeout(step2Timer);
      clearTimeout(step3Timer);
      clearTimeout(longWaitTimer);
    };
  }, [phase]);

  // 안드로이드 크롬 beforeinstallprompt 및 설치 완료 이벤트 감지
  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredInstallPromptRef.current = event as BeforeInstallPromptEvent;
    };
    const handleAppInstalled = () => {
      deferredInstallPromptRef.current = null;
      setIsAppInstalled(true);
      setInstallGuideEnv(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // ESC 키로 모달 닫기
  useEffect(() => {
    if (!closeGuardTarget && !isSharePasteModalOpen && !installGuideEnv) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCloseGuardTarget(null);
        setIsSharePasteModalOpen(false);
        setInstallGuideEnv(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeGuardTarget, isSharePasteModalOpen, installGuideEnv]);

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

    setActiveAudioKey(null);
    setActiveAudioStatus('idle');
  }, []);

  const clearCachedAudios = useCallback(() => {
    stopPlayback();
    for (const url of audioCacheRef.current.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
    audioCacheRef.current.clear();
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
      clearCachedAudios();
      revokeAllPhotos(photosRef.current);
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      if (urlCopyTimerRef.current) {
        clearTimeout(urlCopyTimerRef.current);
      }
    };
  }, [clearCachedAudios, revokeAllPhotos]);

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

  const executeResetToIdle = useCallback(() => {
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
      analyzeAbortRef.current = null;
    }
    inFlightRef.current = false;
    clearCachedAudios();
    revokeAllPhotos(photosRef.current);
    setPhotos([]);
    setActiveIndex(0);
    setShowAddPicker(false);
    setResult(null);
    setNoticeBanner(null);
    setShareNotice(null);
    setTtsNotice(null);
    setCopiedClauseId(null);
    setCloseGuardTarget(null);
    setIsSharePasteModalOpen(false);
    setIsSampleRun(false);
    setIsPrivacyAgreed(false);
    setIsCrossBorderAgreed(false);
    setAnalyzingStep(0);
    setIsAnalyzingLong(false);
    setPhase('idle');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [clearCachedAudios, revokeAllPhotos]);

  const handleInterestClick = useCallback(() => {
    recordInterestClick({
      mode: 'senior',
      source: resultSource,
    });
  }, [resultSource]);

  const handleRequestNewContract = () => {
    if (phase === 'result') {
      setCloseGuardTarget('new');
      return;
    }
    executeResetToIdle();
  };

  const handleHeaderHomeClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (phase === 'result') {
      event.preventDefault();
      setCloseGuardTarget('home');
    } else {
      stopPlayback();
    }
  };

  const handleConfirmCloseGuard = () => {
    const target = closeGuardTarget;
    setCloseGuardTarget(null);
    clearCachedAudios();

    if (target === 'home') {
      router.push(withLangHref('/', lang));
      return;
    }
    executeResetToIdle();
  };

  const handleAddFiles = async (pickedFiles: File[]) => {
    if (pickedFiles.length === 0) {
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

    const wasTruncated = pickedFiles.length > remainingSlots;
    const filesToProcess = pickedFiles.slice(0, remainingSlots);

    setIsProcessingPhotos(true);
    setShowAddPicker(false);

    const addedItems: SeniorPhotoItem[] = [];
    let failedCount = 0;
    let lastErrorReason = '';

    try {
      for (const file of filesToProcess) {
        try {
          const item = await processSeniorPhotoFile(file);
          addedItems.push(item);
        } catch (err) {
          failedCount += 1;
          if (err instanceof Error && err.message.trim().length > 0) {
            lastErrorReason = err.message.trim();
          }
        }
      }

      if (addedItems.length === 0) {
        setNoticeBanner({
          tone: 'danger',
          title: '사진을 열지 못했어요',
          body: lastErrorReason || 'JPG/PNG로 고르거나 직접 찍어 주세요.',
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
          body:
            lastErrorReason ||
            '읽지 못한 파일은 빼고 담았어요. JPG/PNG로 고르거나 직접 찍어 주세요.',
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
    // 반드시 라이브 FileList를 배열로 먼저 복사한 뒤 input.value를 초기화해야 함
    const pickedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';
    void handleAddFiles(pickedFiles);
  };

  const handleGalleryChange = (event: ChangeEvent<HTMLInputElement>) => {
    const pickedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';
    void handleAddFiles(pickedFiles);
  };

  const handleRetakeChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const pickedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';
    const file = pickedFiles[0];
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
    } catch (err) {
      const reason =
        err instanceof Error && err.message.trim().length > 0
          ? err.message.trim()
          : 'JPG/PNG로 고르거나 직접 찍어 주세요.';
      setNoticeBanner({
        tone: 'danger',
        title: '사진을 열지 못했어요',
        body: reason,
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
      const funnelSource: FunnelSource = sampleFlag ? 'mock' : 'upload';
      const startedAt = performance.now();
      trackFunnelEvent('funnel_input_ready', {
        mode: 'senior',
        source: funnelSource,
      });
      clearCachedAudios();
      setAnalyzingStep(0);
      setIsAnalyzingLong(false);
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
            isMockSample: sampleFlag,
            mode: 'senior',
            uiLang: lang,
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

        setPhotos((prev) =>
          prev.map((item) => ({
            ...item,
            needsRetake: false,
            retakeReason: undefined,
          })),
        );
        setResult(parsed);
        setResultSource(funnelSource);
        setPhase('result');
        trackFunnelEvent('funnel_analyze_complete', {
          mode: 'senior',
          source: funnelSource,
          duration_ms: Math.max(1, Math.round(performance.now() - startedAt)),
        });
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
    [clearCachedAudios, lang],
  );

  const handleAnalyzePhotos = async () => {
    if (
      !ALLOW_REAL_CONTRACT_UPLOAD ||
      !isPrivacyAgreed ||
      !isCrossBorderAgreed ||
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
    const seniorMock = findMockContractById('senior-telecom', lang);
    if (!seniorMock) return;

    const startedAt = performance.now();
    clearCachedAudios();
    revokeAllPhotos(photosRef.current);
    setPhotos([]);
    setActiveIndex(0);
    setShowAddPicker(false);
    setNoticeBanner(null);

    trackFunnelEvent('funnel_sample_select', {
      mode: 'senior',
      source: 'mock',
    });
    trackFunnelEvent('funnel_input_ready', {
      mode: 'senior',
      source: 'mock',
    });

    setResult(buildMockAnalysisResult(seniorMock, lang));
    setResultSource('mock');
    setIsSampleRun(true);
    setPhase('result');

    trackFunnelEvent('funnel_analyze_complete', {
      mode: 'senior',
      source: 'mock',
      duration_ms: Math.max(1, Math.round(performance.now() - startedAt)),
    });

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const speakWithBrowserFallback = useCallback(
    (audioKey: 'full' | string, script: string) => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        setActiveAudioKey(null);
        setActiveAudioStatus('idle');
        setTtsNotice('이 기기에서는 소리 읽어주기 기능이 지원되지 않아요.');
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(script);
        utterance.lang = lang === 'en' ? 'en-US' : 'ko-KR';
        // [느리게 듣기] 켜짐: 0.75 / 꺼짐: 0.9
        utterance.rate = isSlowTtsRef.current ? 0.75 : 0.9;
        utterance.pitch = 1.0;

        const preferredVoice = selectPreferredVoice(
          window.speechSynthesis.getVoices(),
          lang,
        );
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        utterance.onstart = () => {
          setActiveAudioKey(audioKey);
          setActiveAudioStatus('playing');
        };
        utterance.onend = () => {
          setActiveAudioKey((prev) => (prev === audioKey ? null : prev));
          setActiveAudioStatus('idle');
        };
        utterance.onerror = () => {
          setActiveAudioKey((prev) => (prev === audioKey ? null : prev));
          setActiveAudioStatus('idle');
        };

        setActiveAudioKey(audioKey);
        setActiveAudioStatus('playing');
        window.speechSynthesis.speak(utterance);
      } catch {
        setActiveAudioKey(null);
        setActiveAudioStatus('idle');
        setTtsNotice('소리를 재생하지 못했어요. 기기 음량을 확인해 주세요.');
      }
    },
    [lang],
  );

  const playCachedAudioUrl = useCallback(
    async (audioKey: 'full' | string, audioUrl: string): Promise<boolean> => {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {
          // ignore
        }
      }

      const audio = new Audio(audioUrl);
      applyAudioPlaybackRate(audio, isSlowTtsRef.current);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
        setActiveAudioKey((prev) => (prev === audioKey ? null : prev));
        setActiveAudioStatus('idle');
      };

      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
        setActiveAudioKey((prev) => (prev === audioKey ? null : prev));
        setActiveAudioStatus('idle');
      };

      try {
        await audio.play();
        applyAudioPlaybackRate(audio, isSlowTtsRef.current);
        setActiveAudioKey(audioKey);
        setActiveAudioStatus('playing');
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

  const handlePlayAudioForKey = async (
    audioKey: 'full' | string,
    script: string,
  ) => {
    if (!script.trim()) return;

    // 같은 키가 재생 중이면 즉시 멈춤
    if (activeAudioKey === audioKey && activeAudioStatus === 'playing') {
      stopPlayback();
      return;
    }

    // 같은 키가 로딩 중이면 중복 클릭 무시
    if (activeAudioKey === audioKey && activeAudioStatus === 'loading') {
      return;
    }

    // 다른 오디오/TTS가 재생·로딩 중이면 즉시 중단 (단일 재생 Mutex)
    stopPlayback();
    setTtsNotice(null);

    // Map 캐시 히트 시 /api/tts 재호출 없이 즉시 재생
    const cacheKey = `${lang}:${audioKey}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      const played = await playCachedAudioUrl(audioKey, cachedUrl);
      if (played) return;
      URL.revokeObjectURL(cachedUrl);
      audioCacheRef.current.delete(cacheKey);
    }

    setActiveAudioKey(audioKey);
    setActiveAudioStatus('loading');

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
        body: JSON.stringify({ text: script, lang }),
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
      audioCacheRef.current.set(cacheKey, objectUrl);

      const played = await playCachedAudioUrl(audioKey, objectUrl);
      if (!played) {
        speakWithBrowserFallback(audioKey, script);
      }
    } catch {
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      speakWithBrowserFallback(audioKey, script);
    } finally {
      clearTimeout(timeoutId);
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  };

  const handleToggleFullSpeech = () => {
    if (!result || result.status !== 'OK') return;
    void handlePlayAudioForKey('full', buildFullSpeechScript(result, lang));
  };

  const handleToggleClauseSpeech = (clause: ClauseCheckCard) => {
    void handlePlayAudioForKey(
      clause.id,
      buildClauseSpeechScript(clause, lang),
    );
  };

  const handleCopyClauseMessage = async (clauseId: string, message: string) => {
    const copied = await copyTextWithFallback(message);
    if (!copied) return;
    trackFunnelEvent('funnel_script_copy', {
      mode: 'senior',
      source: resultSource,
    });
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

    const shareText = buildFamilyShareText(result, isSampleRun, lang);

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: isEn
            ? `${BRAND.brandName} Contract Check Result`
            : `${BRAND.displayName} 계약서 확인 결과`,
          text: shareText,
        });
        trackFunnelEvent('funnel_script_copy', {
          mode: 'senior',
          source: resultSource,
        });
        showShareNotice(
          isEn ? 'Shared with your family.' : '가족에게 결과를 보냈어요.',
        );
        return;
      } catch (err) {
        // 사용자가 공유창을 직접 닫은 경우 조용히 무시 (에러/복사창 표시 금지)
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    const copied = await copyTextWithFallback(shareText);
    if (copied) {
      trackFunnelEvent('funnel_script_copy', {
        mode: 'senior',
        source: resultSource,
      });
      setIsSharePasteModalOpen(true);
    } else {
      showShareNotice(
        '복사가 되지 않았어요. 화면을 캡처해서 가족에게 보내 주세요.',
      );
    }
  };

  const handleInstallShortcutClick = async () => {
    const deferredPrompt = deferredInstallPromptRef.current;
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredInstallPromptRef.current = null;
        if (choice.outcome === 'accepted') {
          setIsAppInstalled(true);
        }
        return;
      } catch {
        deferredInstallPromptRef.current = null;
      }
    }

    setUrlCopied(false);
    setInstallGuideEnv(detectInstallGuideEnv());
  };

  const handleCopySeniorUrl = async () => {
    const targetUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/senior`
        : `${BRAND.siteUrl}/senior`;
    const copied = await copyTextWithFallback(targetUrl);
    if (!copied) return;
    setUrlCopied(true);
    if (urlCopyTimerRef.current) {
      clearTimeout(urlCopyTimerRef.current);
    }
    urlCopyTimerRef.current = setTimeout(() => {
      setUrlCopied(false);
      urlCopyTimerRef.current = null;
    }, 2500);
  };

  // [글씨 더 크게] 동적 타이포그래피 클래스
  const bodySizeClass = isExtraLarge
    ? 'text-[23px] leading-[1.68] sm:text-[25px]'
    : 'text-[19px] leading-relaxed sm:text-[20px]';
  const heroTitleClass = isExtraLarge
    ? 'text-[32px] leading-[1.3] sm:text-[36px]'
    : 'text-[28px] leading-[1.32] sm:text-[32px]';
  const sectionTitleClass = isExtraLarge
    ? 'text-[26px] leading-snug sm:text-[30px]'
    : 'text-[22px] leading-snug sm:text-[24px]';
  const cardTitleClass = isExtraLarge
    ? 'text-[26px] leading-snug sm:text-[28px]'
    : 'text-[22px] leading-snug';
  const primaryBtnTextClass = isExtraLarge
    ? 'text-[22px] sm:text-[24px]'
    : 'text-[20px] sm:text-[21px]';
  const secondaryBtnTextClass = isExtraLarge
    ? 'text-[20px] sm:text-[22px]'
    : 'text-[18px] sm:text-[19px]';
  const subTextClass = isExtraLarge
    ? 'text-[19px] leading-relaxed sm:text-[21px]'
    : 'text-[16px] leading-relaxed sm:text-[17px]';
  const metaLabelClass = isExtraLarge
    ? 'text-[18px] leading-snug'
    : 'text-[15px] leading-snug';
  const badgePillTextClass = isExtraLarge
    ? 'text-[18px] leading-snug'
    : 'text-[15px] leading-snug';
  const quoteTextClass = isExtraLarge
    ? 'text-[21px] leading-[1.65]'
    : 'text-[18px] leading-[1.65]';

  const safeActiveIndex =
    photos.length > 0 ? Math.min(activeIndex, photos.length - 1) : 0;
  const activePhoto = photos[safeActiveIndex] ?? null;
  const isMaxPhotosReached = photos.length >= MAX_SENIOR_PHOTOS;

  const isFullLoading =
    activeAudioKey === 'full' && activeAudioStatus === 'loading';
  const isFullPlaying =
    activeAudioKey === 'full' && activeAudioStatus === 'playing';

  const handleSeniorLangChange = (next: UiLang) => {
    clearCachedAudios();
    setLang(next);
    if (phase === 'result' && isSampleRun) {
      const seniorMock = findMockContractById('senior-telecom', next);
      if (seniorMock) {
        setResult(buildMockAnalysisResult(seniorMock, next));
      }
    }
  };

  return (
    <div
      data-ui-lang={lang}
      className={`min-h-screen overflow-x-clip bg-[#F2F4F6] font-sans text-[#191F28] ${bodySizeClass}`}
      style={{
        wordBreak: isEn ? 'normal' : 'keep-all',
        overflowWrap: 'break-word',
      }}
    >
      {/* 1) 카메라 바로 촬영 입력 (sr-only + label htmlFor 직접 연결, capture="environment") */}
      <input
        id={cameraInputId}
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={isProcessingPhotos}
        onChange={handleCameraChange}
        aria-label="지금 계약서 사진 찍기"
        className="sr-only"
      />

      {/* 2) 저장된 사진 다중 선택 입력 (sr-only + label htmlFor 직접 연결, capture 속성 없음, multiple) */}
      <input
        id={galleryInputId}
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={isProcessingPhotos}
        onChange={handleGalleryChange}
        aria-label="저장된 계약서 사진 고르기"
        className="sr-only"
      />

      {/* 3) 현재 페이지 1장만 다시 찍기 입력 */}
      <input
        id={retakeInputId}
        ref={retakeInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={isProcessingPhotos || isRotating}
        onChange={(event) => void handleRetakeChange(event)}
        aria-label="선택한 사진 다시 찍기"
        className="sr-only"
      />

      {/* 상단 고정 헤더: Playn 로고 + KR/EN + 일반 화면 텍스트 버튼 */}
      <header className="sticky top-0 z-20 border-b border-[#E5E8EB]/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-5 py-3">
          <button
            type="button"
            onClick={handleRequestNewContract}
            className="inline-flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <BrandLogo variant="mark" className="h-7 w-7 shrink-0" />
            <span
              className={`truncate font-bold tracking-tight text-[#191F28] ${isExtraLarge ? 'text-[19px]' : 'text-[17px]'}`}
            >
              {BRAND.brandName}{' '}
              <span className="font-semibold text-[#1E3A5F]">
                {isEn ? 'Easy-Read' : '큰글씨·음성'}
              </span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageToggle lang={lang} onChange={handleSeniorLangChange} />
            <Link
              href={withLangHref('/', lang)}
              onClick={handleHeaderHomeClick}
              className={`inline-flex min-h-[40px] shrink-0 items-center rounded-xl px-2.5 font-semibold text-[#333D4B] transition-colors hover:bg-[#F2F4F6] hover:text-[#191F28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${isExtraLarge ? 'text-[15px]' : 'text-[14px]'}`}
            >
              {isEn ? 'Standard' : '일반 화면'}
            </Link>
          </div>
        </div>
      </header>

      {/* 상단 컴팩트 접근성 토글 바: [글씨 더 크게] · [느리게 듣기] */}
      <div className="mx-auto w-full max-w-lg px-5 pt-4">
        <div
          role="group"
          aria-label="읽기 및 듣기 맞춤 설정"
          className="grid grid-cols-2 gap-2.5"
        >
          <button
            type="button"
            aria-pressed={isExtraLarge}
            onClick={() =>
              writeStoredFlag(STORAGE_KEY_EXTRA_LARGE, !isExtraLarge)
            }
            className={`flex min-h-[52px] min-w-0 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${isExtraLarge ? 'text-[18px] sm:text-[19px]' : 'text-[16px] sm:text-[17px]'} ${
              isExtraLarge
                ? 'bg-[#1E3A5F] text-white shadow-sm'
                : 'bg-white text-[#191F28] shadow-2xs hover:bg-[#E5E8EB]'
            }`}
          >
            <Type
              className="h-5 w-5 shrink-0"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>{isEn ? 'Larger Text' : '글씨 더 크게'}</span>
          </button>

          <button
            type="button"
            aria-pressed={isSlowTts}
            onClick={() => writeStoredFlag(STORAGE_KEY_SLOW_TTS, !isSlowTts)}
            className={`flex min-h-[52px] min-w-0 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${isExtraLarge ? 'text-[18px] sm:text-[19px]' : 'text-[16px] sm:text-[17px]'} ${
              isSlowTts
                ? 'bg-[#1E3A5F] text-white shadow-sm'
                : 'bg-white text-[#191F28] shadow-2xs hover:bg-[#E5E8EB]'
            }`}
          >
            <Gauge
              className="h-5 w-5 shrink-0"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>{isEn ? 'Slower Voice' : '느리게 듣기'}</span>
          </button>
        </div>
      </div>

      <main className="mx-auto w-full max-w-lg px-5 py-6 sm:py-8">
        {isProcessingPhotos ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-center justify-center gap-3 rounded-2xl bg-[#1E3A5F] px-5 py-4 font-bold text-white shadow-sm"
          >
            <Loader2
              className="h-6 w-6 shrink-0 animate-spin"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>
              {isEn ? 'Loading photo(s)...' : '사진을 불러오는 중이에요...'}
            </span>
          </div>
        ) : null}

        {phase === 'idle' ? (
          /* 1. 첫 화면 (idle): 지금 사진 찍기 / 저장된 사진 고르기 / 예시 체험 */
          <section aria-label="계약서 확인 시작" className="space-y-6">
            {noticeBanner ? (
              <div
                role="alert"
                className={`rounded-3xl p-5 shadow-sm ${
                  noticeBanner.tone === 'danger'
                    ? 'bg-[#FFF0F0] text-[#B42318]'
                    : 'bg-white text-[#1E3A5F]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-1 h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold">{noticeBanner.title}</p>
                    <p className="text-[#191F28]">{noticeBanner.body}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
              <div className="space-y-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full bg-[#F0F4F9] px-3.5 py-1.5 font-bold text-[#1E3A5F] ${badgePillTextClass}`}
                >
                  <Volume2
                    className="h-4 w-4 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>
                    {isEn ? 'Large Text · Voice Guidance' : '큰 글씨 · 한국어 음성 안내'}
                  </span>
                </span>
                <h1
                  className={`text-balance font-bold tracking-[-0.025em] text-[#191F28] ${heroTitleClass}`}
                >
                  {isEn ? (
                    <>
                      Read once before signing,
                      <br />
                      in large text &amp; clear voice
                    </>
                  ) : (
                    <>
                      서명 전에 한 번만,
                      <br />
                      쉬운 말과 큰 소리로
                    </>
                  )}
                </h1>
                <p className="text-balance text-[#333D4B]">
                  {isEn
                    ? 'Review key points in Korean contracts calmly with large text and read-aloud audio.'
                    : '어려운 계약서를 큰 글씨와 한국어 음성으로 차근차근 읽어드려요.'}
                </p>
              </div>

              {!ALLOW_REAL_CONTRACT_UPLOAD ? (
                <div
                  className={`mt-6 rounded-2xl bg-[#F8FAFC] p-4 text-[#333D4B] ${subTextClass}`}
                >
                  <p className="font-bold text-[#1E3A5F]">
                    {isEn
                      ? 'Mock contract demo mode is active'
                      : '지금은 모의 계약서 체험 기간이에요'}
                  </p>
                  <p className="mt-1">
                    {isEn
                      ? 'Personal photo uploads will open after security verification. Try the sample agreement below to test large text and voice read-aloud.'
                      : '개인 계약서 사진 확인은 보안 확인 후 열릴 예정이에요. 아래 예시 계약서로 먼저 큰 글씨와 음성 안내를 체험해 보세요.'}
                  </p>
                </div>
              ) : null}

              <div className="mt-7 space-y-3">
                {ALLOW_REAL_CONTRACT_UPLOAD ? (
                  <>
                    <div
                      className={`rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 font-semibold text-amber-950 ${metaLabelClass}`}
                    >
                      {BRAND.photoPdfMaskingNotice}.
                    </div>

                    <label
                      htmlFor={cameraInputId}
                      aria-disabled={isProcessingPhotos}
                      className={`flex min-h-[72px] w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#1E3A5F] px-5 py-4 text-center font-bold tracking-tight text-white transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-within:ring-2 focus-within:ring-[#1E3A5F] focus-within:ring-offset-2 ${
                        isProcessingPhotos ? 'pointer-events-none opacity-70' : ''
                      } ${primaryBtnTextClass}`}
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
                    </label>

                    <label
                      htmlFor={galleryInputId}
                      aria-disabled={isProcessingPhotos}
                      className={`flex min-h-[68px] w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#E5E8EB] px-5 py-4 text-center font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] active:scale-[0.99] focus-within:ring-2 focus-within:ring-[#1E3A5F] focus-within:ring-offset-2 ${
                        isProcessingPhotos ? 'pointer-events-none opacity-70' : ''
                      } ${primaryBtnTextClass}`}
                    >
                      <Images
                        className="h-6 w-6 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>저장된 사진 고르기</span>
                    </label>

                    <button
                      type="button"
                      disabled={isProcessingPhotos}
                      onClick={handleTrySample}
                      className={`flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#F8FAFC] px-5 py-4 text-center font-bold tracking-tight text-[#333D4B] transition-colors hover:bg-[#EEF2F6] hover:text-[#191F28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-70 ${secondaryBtnTextClass}`}
                    >
                      <FileText
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>
                        {isEn
                          ? 'Try Telecom & Life-Care Sample'
                          : '어르신 통신·생활 약관 미리 해보기'}
                      </span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isProcessingPhotos}
                    onClick={handleTrySample}
                    className={`flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1E3A5F] px-5 py-4 text-center font-bold tracking-tight text-white transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-70 ${primaryBtnTextClass}`}
                  >
                    <FileText
                      className="h-6 w-6 shrink-0"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>
                      {isEn
                        ? 'Try Telecom & Life-Care Sample'
                        : '어르신 통신·생활 약관 미리 해보기'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div
              className={`flex items-start gap-2.5 px-2 text-[#333D4B] ${subTextClass}`}
            >
              <ShieldCheck
                className="mt-1 h-5 w-5 shrink-0 text-[#1E3A5F]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p>
                  {isEn
                    ? BRAND.photoPdfMaskingNoticeEn
                    : `${BRAND.photoPdfMaskingNotice}.`}
                </p>
                <p>
                  {isEn
                    ? 'Photos are never stored on Playn servers.'
                    : '사진은 확인하는 동안만 쓰고 자체 서버에 저장하지 않아요.'}
                </p>
              </div>
            </div>

            {!isStandalone && !isAppInstalled ? (
              <button
                type="button"
                onClick={() => void handleInstallShortcutClick()}
                className={`flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-3.5 text-center font-bold tracking-tight text-[#1E3A5F] shadow-sm transition-colors hover:bg-[#E5E8EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass}`}
              >
                <Smartphone
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>바탕화면에 앱처럼 두기</span>
              </button>
            ) : null}

            {/* 하단 정적 안내 및 자주 묻는 질문 (기존 촬영·TTS UI와 분리된 보조 안내) */}
            <div className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
              <div className="space-y-1.5">
                <h2
                  className={`font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                >
                  {isEn
                    ? `${BRAND.brandName} ${BRAND.easyReadNameEn}`
                    : `${BRAND.displayName} ${BRAND.easyReadName} 안내`}
                </h2>
                <p className={`text-[#333D4B] ${subTextClass}`}>
                  {isEn
                    ? `Summarizes up to 3 key points in plain English and reads them aloud. ${BRAND.disclaimerShortEn}.`
                    : '어려운 계약서 내용을 쉬운 말로 최대 3가지 핵심만 추려 설명하고, 큰 소리로 읽어드리는 참고용 정보이며 법률 자문이 아닙니다.'}
                </p>
              </div>

              <div className="divide-y divide-[#E5E8EB] border-t border-[#E5E8EB]">
                {staticFaqs.map((item) => (
                  <details key={item.question} className="group py-2">
                    <summary
                      className={`flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 rounded-xl py-2 font-bold text-[#191F28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] [&::-webkit-details-marker]:hidden ${isExtraLarge ? 'text-[20px] sm:text-[22px]' : 'text-[17px] sm:text-[18px]'}`}
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className="h-5 w-5 shrink-0 text-[#4E5968] transition-transform group-open:rotate-180"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </summary>
                    <p className={`mt-2 pb-2 text-[#333D4B] ${subTextClass}`}>
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>

              <div
                className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[#E5E8EB] pt-4 font-semibold text-[#1E3A5F] ${metaLabelClass}`}
              >
                <Link
                  href="/ko/lease"
                  className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                >
                  원룸·전월세 안내
                </Link>
                <span aria-hidden="true" className="text-[#B0B8C1]">
                  ·
                </span>
                <Link
                  href="/ko/labor"
                  className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                >
                  근로·알바 안내
                </Link>
                <span aria-hidden="true" className="text-[#B0B8C1]">
                  ·
                </span>
                <Link
                  href="/ko/freelance"
                  className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                >
                  프리랜서 안내
                </Link>
                <span aria-hidden="true" className="text-[#B0B8C1]">
                  ·
                </span>
                <Link
                  href="/ko/terms"
                  className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                >
                  일반약관 안내
                </Link>
                <span aria-hidden="true" className="text-[#B0B8C1]">
                  ·
                </span>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                >
                  개인정보 처리방침
                </Link>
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
                    ? 'bg-[#FFF0F0] text-[#B42318]'
                    : 'bg-white text-[#1E3A5F]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-1 h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold tracking-tight">
                      {noticeBanner.title}
                    </p>
                    <p className="text-[#191F28]">{noticeBanner.body}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1
                  className={`font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                >
                  글씨가 잘 보이나요?
                </h1>
                <span
                  className={`font-bold tabular-nums text-[#1E3A5F] ${subTextClass}`}
                >
                  총 {photos.length}장 중 {safeActiveIndex + 1}번째 장
                </span>
              </div>

              {/* 중앙 큰 미리보기 (실제 Canvas 회전 반영) */}
              <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#F2F4F6] p-3">
                {activePhoto.needsRetake ? (
                  <span
                    className={`absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#B42318] px-3.5 py-1 font-bold text-white shadow-xs ${metaLabelClass}`}
                  >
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
                className={`mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F2F4F6] px-5 py-3 font-bold text-[#191F28] transition-colors hover:bg-[#E5E8EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:opacity-60 ${secondaryBtnTextClass}`}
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

            {/* 편집 및 추가 버튼 영역 */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  htmlFor={retakeInputId}
                  aria-disabled={isProcessingPhotos || isRotating}
                  className={`flex min-h-[60px] min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold text-[#191F28] shadow-sm transition-colors hover:bg-[#F9FAFB] focus-within:ring-2 focus-within:ring-[#1E3A5F] ${
                    isProcessingPhotos || isRotating
                      ? 'pointer-events-none opacity-60'
                      : ''
                  } ${secondaryBtnTextClass}`}
                >
                  <Camera
                    className="h-5 w-5 shrink-0 text-[#1E3A5F]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>이 사진 다시 찍기</span>
                </label>

                <button
                  type="button"
                  disabled={isProcessingPhotos || isRotating}
                  onClick={handleDeleteActivePhoto}
                  className={`flex min-h-[60px] min-w-0 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold text-[#B42318] shadow-sm transition-colors hover:bg-[#FFF5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] disabled:opacity-60 ${secondaryBtnTextClass}`}
                >
                  <Trash2
                    className="h-5 w-5 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>이 장 지우기</span>
                </button>
              </div>

              {showAddPicker && !isMaxPhotosReached ? (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <p
                    className={`mb-3 px-1 font-bold tabular-nums text-[#333D4B] ${subTextClass}`}
                  >
                    다음 장을 어떻게 넣을까요? ({photos.length}/
                    {MAX_SENIOR_PHOTOS}장)
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label
                      htmlFor={cameraInputId}
                      aria-disabled={isProcessingPhotos}
                      className={`flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-3 font-bold text-white hover:bg-[#162C49] focus-within:ring-2 focus-within:ring-[#1E3A5F] focus-within:ring-offset-2 ${secondaryBtnTextClass} ${
                        isProcessingPhotos ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <Camera
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>사진 찍기</span>
                    </label>
                    <label
                      htmlFor={galleryInputId}
                      aria-disabled={isProcessingPhotos}
                      className={`flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E5E8EB] px-4 py-3 font-bold text-[#191F28] hover:bg-[#D5D9DE] focus-within:ring-2 focus-within:ring-[#1E3A5F] focus-within:ring-offset-2 ${secondaryBtnTextClass} ${
                        isProcessingPhotos ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <Images
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>앨범 고르기</span>
                    </label>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={
                    isMaxPhotosReached || isProcessingPhotos || isRotating
                  }
                  onClick={() => setShowAddPicker(true)}
                  className={`flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E5E8EB] px-5 py-3 font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:bg-[#E5E8EB]/60 disabled:text-[#8B95A1] ${secondaryBtnTextClass}`}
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

              {/* 분리된 필수 동의 2건 + [안내] 블록 (실제 사진 전송 직전 필수) */}
              <div className="rounded-3xl bg-white p-5 shadow-sm">
                <ConsentSection
                  lang={lang}
                  isPrivacyAgreed={isPrivacyAgreed}
                  onPrivacyAgreedChange={setIsPrivacyAgreed}
                  isCrossBorderAgreed={isCrossBorderAgreed}
                  onCrossBorderAgreedChange={setIsCrossBorderAgreed}
                  disabled={isProcessingPhotos || isRotating}
                  size="large"
                />
              </div>

              <button
                type="button"
                disabled={
                  isProcessingPhotos ||
                  isRotating ||
                  !isPrivacyAgreed ||
                  !isCrossBorderAgreed
                }
                onClick={() => void handleAnalyzePhotos()}
                className={`flex min-h-[70px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1E3A5F] px-5 py-4 font-bold tracking-tight text-white shadow-sm transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#D5D9DE] disabled:text-[#6B7684] ${primaryBtnTextClass}`}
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
                <span>
                  {!isPrivacyAgreed || !isCrossBorderAgreed
                    ? '위 필수 동의 2건을 먼저 체크해 주세요'
                    : `이대로 확인하기 (총 ${photos.length}장)`}
                </span>
              </button>
            </div>
          </section>
        ) : phase === 'analyzing' ? (
          /* 3. 단계별 분석 로딩 화면 (analyzing) */
          <section
            role="status"
            aria-live="polite"
            className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="space-y-2">
              <h1
                className={`text-balance font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
              >
                조항을 꼼꼼히 확인하고 있어요
              </h1>
              <p className="text-[#4E5968]">
                보통 5~10초 정도 걸려요. 화면을 닫지 말고 잠시만 기다려 주세요.
              </p>
            </div>

            <ol className="space-y-3">
              {analyzingSteps.map((label, idx) => {
                const isDone = idx < analyzingStep;
                const isActive = idx === analyzingStep;

                return (
                  <li
                    key={label}
                    className={`flex items-start gap-3.5 rounded-2xl p-4 transition-colors ${
                      isActive
                        ? 'bg-[#EEF2F6] text-[#191F28]'
                        : isDone
                          ? 'bg-[#ECFDF3]/70 text-[#067647]'
                          : 'bg-[#F8FAFC] text-[#8B95A1]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2
                        className="mt-0.5 h-6 w-6 shrink-0 text-[#067647]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    ) : isActive ? (
                      <Loader2
                        className="mt-0.5 h-6 w-6 shrink-0 animate-spin text-[#1E3A5F]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-6 w-6 shrink-0 text-[#B0B8C1]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`min-w-0 font-bold leading-snug ${
                        isActive ? 'text-[#1E3A5F]' : ''
                      }`}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ol>

            {isAnalyzingLong ? (
              <p className="rounded-2xl bg-[#FFF8E6] px-4 py-3.5 text-center font-bold text-[#92400E]">
                거의 다 됐어요. 조금만 기다려 주세요.
              </p>
            ) : null}

            {photos[0] ? (
              <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl bg-[#F2F4F6] p-2.5 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photos[0].previewUrl}
                  alt="확인 중인 계약서 사진"
                  className="mx-auto max-h-44 w-full rounded-xl object-contain"
                />
                {photos.length > 1 ? (
                  <p
                    className={`mt-2 font-semibold tabular-nums text-[#333D4B] ${metaLabelClass}`}
                  >
                    총 {photos.length}장 함께 확인 중
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : phase === 'result' && result ? (
          /* 4. 결과 화면 (result): 전체 듣기 + 신호등 배너 + 카드별 듣기 + 가족 공유 */
          <section aria-label="계약서 확인 결과" className="space-y-5">
            {isSampleRun ? (
              <p className={`px-1 font-semibold text-[#1E3A5F] ${subTextClass}`}>
                {isEn
                  ? 'Previewing a mock sample agreement'
                  : '예시 계약서로 미리 해본 화면이에요'}
              </p>
            ) : null}

            {/* 최상단: 전체 큰 소리로 읽어주기 */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleToggleFullSpeech}
                disabled={isFullLoading}
                aria-busy={isFullLoading}
                aria-pressed={isFullPlaying}
                className={`flex min-h-[70px] w-full items-center justify-center gap-3 rounded-2xl px-5 py-4 font-bold tracking-tight text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-90 ${primaryBtnTextClass} ${
                  isFullPlaying
                    ? 'bg-[#D92D20] hover:bg-[#B42318] focus-visible:ring-[#D92D20]'
                    : 'bg-[#1E3A5F] hover:bg-[#162C49] focus-visible:ring-[#1E3A5F]'
                }`}
              >
                {isFullLoading ? (
                  <>
                    <Loader2
                      className="h-6 w-6 shrink-0 animate-spin"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>{isEn ? 'Preparing voice...' : '목소리 준비 중...'}</span>
                  </>
                ) : isFullPlaying ? (
                  <>
                    <Square
                      className="h-5 w-5 shrink-0 fill-current"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>{isEn ? 'Stop Reading' : '읽기 멈추기'}</span>
                  </>
                ) : (
                  <>
                    <Volume2
                      className="h-6 w-6 shrink-0"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>{isEn ? 'Read Aloud' : '큰 소리로 읽어주기'}</span>
                  </>
                )}
              </button>

              {ttsNotice ? (
                <p
                  role="status"
                  className={`rounded-2xl bg-white px-4 py-3 font-medium text-[#333D4B] shadow-sm ${subTextClass}`}
                >
                  {ttsNotice}
                </p>
              ) : null}
            </div>

            {/* 신호등 상태 배너 */}
            {(() => {
              const traffic = trafficMap[result.overallStatus];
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
                      className={`min-w-0 text-balance font-bold tracking-tight ${heroTitleClass} ${traffic.titleClass}`}
                    >
                      {traffic.headline}
                    </h1>
                  </div>
                  <p className="mt-4 text-[#191F28]">{result.summary}</p>
                </div>
              );
            })()}

            {/* 핵심 확인 항목 카드 (최대 3개 + 카드별 [이 부분만 듣기]) */}
            {result.clauses.length > 0 ? (
              <div className="space-y-4 pt-1">
                <h2
                  className={`px-1 font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                >
                  {isEn
                    ? `${Math.min(result.clauses.length, 3)} key point(s) to check`
                    : `꼭 살펴보실 내용 ${Math.min(result.clauses.length, 3)}가지`}
                </h2>

                {result.clauses.slice(0, 3).map((clause, idx) => {
                  const style =
                    BADGE_STYLE_MAP[clause.badge] ?? BADGE_STYLE_MAP['참고'];
                  const verifiedLaws = resolveVerifiedLaws(clause.lawIds);
                  const isCopied = copiedClauseId === clause.id;
                  const isCardLoading =
                    activeAudioKey === clause.id &&
                    activeAudioStatus === 'loading';
                  const isCardPlaying =
                    activeAudioKey === clause.id &&
                    activeAudioStatus === 'playing';

                  return (
                    <article
                      key={clause.id}
                      className="space-y-5 rounded-3xl border border-[#E5E8EB]/80 bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono font-bold tabular-nums ${isExtraLarge ? 'h-10 w-10 text-[18px]' : 'h-9 w-9 text-[16px]'} ${style.numberClass}`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-3.5 py-1 font-bold ${badgePillTextClass} ${style.pillClass}`}
                        >
                          {isEn
                            ? clause.badge === '확인 필요'
                              ? 'Check Needed'
                              : 'Reference'
                            : clause.badge}
                        </span>
                      </div>

                      {clause.clauseTitle ? (
                        <h3
                          className={`text-balance font-bold tracking-[-0.02em] text-[#191F28] ${cardTitleClass}`}
                        >
                          {clause.clauseTitle}
                        </h3>
                      ) : null}

                      {/* 1. 계약서 원문 하이라이트 */}
                      <div
                        className={`rounded-r-2xl rounded-l-[6px] p-4 ${style.quoteBoxClass}`}
                      >
                        <p
                          className={`font-bold tabular-nums text-[#333D4B] ${metaLabelClass}`}
                        >
                          {isEn ? '1. Original Clause' : '1. 계약서 원문'}
                        </p>
                        <p
                          className={`mt-2 whitespace-pre-line font-semibold ${quoteTextClass} ${style.quoteTextClass}`}
                        >
                          “{clause.quote}”
                        </p>
                      </div>

                      {/* 2. 확인이 필요한 이유 */}
                      <div className="space-y-1.5">
                        <p
                          className={`font-bold tabular-nums text-[#333D4B] ${metaLabelClass}`}
                        >
                          {isEn ? '2. Why It Matters' : '2. 확인이 필요한 이유'}
                        </p>
                        <p className="leading-[1.68] text-[#191F28]">
                          {clause.reasonPlain}
                        </p>
                      </div>

                      {/* 3. 근거 조문 (화이트리스트 검증) */}
                      <div className="space-y-2.5">
                        <p
                          className={`flex items-center gap-1.5 font-bold tabular-nums text-[#333D4B] ${metaLabelClass}`}
                        >
                          <BookOpen
                            className="h-4 w-4 shrink-0 text-[#1E3A5F]"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                          <span>{isEn ? '3. Reference Law' : '3. 근거 조문'}</span>
                        </p>
                        {verifiedLaws.length > 0 ? (
                          <ul className="space-y-2.5">
                            {verifiedLaws.map((law) => {
                              const display = getLawDisplay(law, lang);
                              return (
                                <li
                                  key={law.id}
                                  className="rounded-2xl border border-[#E5E8EB] bg-[#F8FAFC] p-4"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                                    <span
                                      className={`font-bold tabular-nums text-[#191F28] ${isExtraLarge ? 'text-[20px]' : 'text-[17px]'}`}
                                    >
                                      {display.statuteName} {display.article}
                                    </span>
                                    <a
                                      href={law.officialUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#1E3A5F]/25 bg-white px-3.5 py-2 font-bold text-[#1E3A5F] transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${metaLabelClass}`}
                                    >
                                      <span>
                                        {isEn ? 'Official Law' : '공식 조문 보기'}
                                      </span>
                                      <ExternalLink
                                        className="h-4 w-4 shrink-0"
                                        aria-hidden="true"
                                      />
                                    </a>
                                  </div>
                                  <p
                                    className={`mt-2.5 text-[#333D4B] ${subTextClass}`}
                                  >
                                    {display.plainSummary}
                                  </p>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p
                            className={`rounded-2xl border border-[#FEDF89] bg-[#FFF8E6] px-4 py-3 font-bold text-[#92400E] ${subTextClass}`}
                          >
                            {isEn
                              ? 'Verify relevant law directly (official agency check recommended)'
                              : '관련 법령 직접 확인 필요 (공식 기관 문의 권장)'}
                          </p>
                        )}
                      </div>

                      {/* 4. 확신 정도 */}
                      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E5E8EB] bg-[#F8FAFC] px-4 py-3">
                        <span
                          className={`font-bold tabular-nums text-[#333D4B] ${metaLabelClass}`}
                        >
                          {isEn ? '4. Confidence:' : '4. 확신 정도:'}
                        </span>
                        <span
                          className={`rounded-full bg-white px-3.5 py-1 font-bold text-[#1E3A5F] ring-1 ring-[#D5D9DE] ${badgePillTextClass}`}
                        >
                          {isEn
                            ? clause.confidence === '높음'
                              ? 'High'
                              : clause.confidence === '보통'
                                ? 'Medium'
                                : 'Verify Directly'
                            : clause.confidence}
                        </span>
                      </div>

                      {/* 5. 물어볼 말 (네이비 틴트 대화 카드) */}
                      {clause.questionScript ? (
                        <div className="rounded-2xl border border-[#1E3A5F]/20 bg-[#F0F4F9] p-4 sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <p
                              className={`font-bold tabular-nums text-[#1E3A5F] ${isExtraLarge ? 'text-[20px]' : 'text-[17px]'}`}
                            >
                              {isEn ? '5. What to Ask' : '5. 이렇게 물어보세요'}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyClauseMessage(
                                  clause.id,
                                  clause.questionScript,
                                )
                              }
                              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-4 py-2 font-bold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${metaLabelClass} ${
                                isCopied
                                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                                  : 'border-[#1E3A5F]/25 bg-white text-[#1E3A5F] shadow-2xs hover:bg-[#1E3A5F] hover:text-white'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  <span>{isEn ? 'Copied' : '복사됨'}</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {isEn ? 'Copy Script' : '물어볼 말 복사'}
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-3 whitespace-pre-line font-medium leading-[1.68] text-[#191F28]">
                            “{clause.questionScript}”
                          </p>
                        </div>
                      ) : null}

                      {/* 카드별 [이 부분만 듣기] / [멈추기] 버튼 */}
                      <button
                        type="button"
                        onClick={() => handleToggleClauseSpeech(clause)}
                        disabled={isCardLoading}
                        aria-busy={isCardLoading}
                        aria-pressed={isCardPlaying}
                        className={`flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-wait disabled:opacity-80 ${secondaryBtnTextClass} ${
                          isCardPlaying
                            ? 'bg-[#D92D20] text-white hover:bg-[#B42318]'
                            : 'bg-[#F2F4F6] text-[#1E3A5F] hover:bg-[#E5E8EB]'
                        }`}
                      >
                        {isCardLoading ? (
                          <>
                            <Loader2
                              className="h-5 w-5 shrink-0 animate-spin"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                            <span>
                              {isEn ? 'Preparing...' : '목소리 준비 중...'}
                            </span>
                          </>
                        ) : isCardPlaying ? (
                          <>
                            <Square
                              className="h-4 w-4 shrink-0 fill-current"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                            <span>{isEn ? 'Stop' : '멈추기'}</span>
                          </>
                        ) : (
                          <>
                            <Volume2
                              className="h-5 w-5 shrink-0"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                            <span>
                              {isEn ? 'Listen to This Item' : '이 부분만 듣기'}
                            </span>
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : null}

            {/* 수요 측정 보조 CTA (결제·개인정보 수집 없음) */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={handleInterestClick}
                aria-pressed={interestClicked}
                disabled={interestClicked}
                className={`flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-4 font-bold tracking-tight shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass} ${
                  interestClicked
                    ? 'cursor-default bg-[#EEF2F6] text-[#1E3A5F]'
                    : 'bg-white text-[#1E3A5F] hover:bg-[#EEF2F6]'
                }`}
              >
                {interestClicked ? (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-[#1E3A5F]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                ) : (
                  <FileText
                    className="h-5 w-5 shrink-0 text-[#1E3A5F]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isEn
                    ? 'Detailed Report & Guides (Coming Soon)'
                    : '정밀 리포트 · 상황별 상세 가이드 (준비 중)'}
                </span>
              </button>

              {interestClicked ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl bg-white p-5 font-semibold leading-relaxed text-[#1E3A5F] shadow-sm"
                >
                  {isEn
                    ? 'Detailed reports and guides are in preparation. Thank you for your interest!'
                    : '현재 정밀 리포트와 상황별 상세 가이드를 준비 중입니다. 관심을 표시해 주셔서 감사합니다.'}
                </p>
              ) : null}
            </div>

            {isEn ? (
              <a
                href={FEEDBACK_FORM_URLS.en}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackFeedbackClick('senior_result_en')}
                className={`flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#1E3A5F] bg-white px-5 py-3.5 font-bold text-[#1E3A5F] shadow-sm transition-colors hover:bg-[#1E3A5F] hover:text-white ${secondaryBtnTextClass}`}
              >
                <span>Send English Feedback</span>
                <ExternalLink className="h-5 w-5 shrink-0" aria-hidden="true" />
              </a>
            ) : null}

            {/* 공유 확인 알림 (네이티브 공유 완료 또는 복사 실패 시) */}
            {shareNotice ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl bg-[#1E3A5F] p-5 text-center font-bold text-white shadow-sm"
              >
                {shareNotice}
              </div>
            ) : null}

            {/* 하단 대형 액션 버튼 */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => void handleShareFamily()}
                className={`flex min-h-[70px] w-full items-center justify-center gap-3 rounded-2xl bg-[#FEE500] px-5 py-4 font-bold tracking-tight text-[#191F28] shadow-sm transition-colors hover:bg-[#F5DC00] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#191F28] focus-visible:ring-offset-2 ${primaryBtnTextClass}`}
              >
                <Share2
                  className="h-6 w-6 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>
                  {isEn ? 'Share Result with Family' : '가족에게 결과 보내기'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRequestNewContract}
                className={`flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#E5E8EB] px-5 py-4 font-bold tracking-tight text-[#191F28] transition-colors hover:bg-[#D5D9DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 ${secondaryBtnTextClass}`}
              >
                <RotateCcw
                  className="h-5 w-5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>
                  {isEn ? 'Check Another Contract' : '다른 계약서 사진 찍기'}
                </span>
              </button>
            </div>

            <div
              className={`flex items-start justify-center gap-2 px-2 pt-2 text-[#4E5968] ${metaLabelClass}`}
            >
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#4E5968]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <p>
                {isEn
                  ? `${BRAND.disclaimerShortEn}. Always review important contracts with family or a professional.`
                  : `${BRAND.disclaimerShort}. 중요한 계약은 꼭 가족이나 전문가와 함께 확인하세요.`}
              </p>
            </div>
          </section>
        ) : null}
      </main>

      {/* 실수 방지 모달: 결과 화면 이탈·초기화 확인 */}
      {closeGuardTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setCloseGuardTarget(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="senior-close-guard-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl sm:p-7"
          >
            <h2
              id="senior-close-guard-title"
              className={`font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
            >
              지금 보신 결과를 닫을까요?
            </h2>
            <p className="mt-3 text-[#4E5968]">
              화면을 나가면 지금 확인한 내용은 사라져요.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setCloseGuardTarget(null)}
                className={`flex min-h-[58px] items-center justify-center rounded-2xl bg-[#E5E8EB] px-4 py-3 font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass}`}
              >
                계속 보기
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseGuard}
                className={`flex min-h-[58px] items-center justify-center rounded-2xl bg-[#1E3A5F] px-4 py-3 font-bold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass}`}
              >
                {closeGuardTarget === 'home' ? '네, 이동하기' : '네, 새로 찍기'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 가족 공유 클립보드 폴백: 큰 2단계 붙여넣기 안내 모달 */}
      {isSharePasteModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsSharePasteModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="senior-share-paste-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl sm:p-7"
          >
            <div className="flex items-center gap-2.5 text-[#067647]">
              <CheckCircle2
                className="h-7 w-7 shrink-0"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <h2
                id="senior-share-paste-title"
                className={`font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
              >
                결과가 복사되었어요!
              </h2>
            </div>

            <ol className="mt-5 space-y-3 rounded-2xl bg-[#F8FAFC] p-4 text-[#191F28]">
              <li className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                >
                  1
                </span>
                <span className="min-w-0 font-semibold">
                  가족과 나누는 카카오톡 방을 열어 주세요.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                >
                  2
                </span>
                <span className="min-w-0 font-semibold">
                  글 쓰는 칸을 2초간 꾹 누른 뒤 [붙여넣기]를 눌러 주세요.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setIsSharePasteModalOpen(false)}
              className={`mt-6 flex min-h-[62px] w-full items-center justify-center rounded-2xl bg-[#1E3A5F] px-5 py-3.5 font-bold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${primaryBtnTextClass}`}
            >
              확인했어요
            </button>
          </div>
        </div>
      ) : null}

      {/* 환경별 홈 화면 추가 안내 모달 (카카오톡 인앱 / iOS 사파리 / 그 외 브라우저) */}
      {installGuideEnv ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setInstallGuideEnv(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="senior-install-guide-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl sm:p-7"
          >
            {installGuideEnv === 'kakaotalk' ? (
              <>
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-1 h-6 w-6 shrink-0 text-[#B45309]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <h2
                    id="senior-install-guide-title"
                    className={`min-w-0 font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                  >
                    카카오톡 안에서는 바로가기를 만들 수 없어요
                  </h2>
                </div>

                <ol className="mt-5 space-y-3 rounded-2xl bg-[#F8FAFC] p-4 text-[#191F28]">
                  <li className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                    >
                      1
                    </span>
                    <span className="min-w-0 font-semibold">
                      오른쪽 아래 [⋮] 또는 공유 버튼을 눌러 주세요.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                    >
                      2
                    </span>
                    <span className="min-w-0 font-semibold">
                      [다른 브라우저로 열기]를 누른 뒤 다시 시도해 주세요.
                    </span>
                  </li>
                </ol>

                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopySeniorUrl()}
                    className={`flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1E3A5F] px-5 py-3.5 font-bold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass}`}
                  >
                    {urlCopied ? (
                      <>
                        <Check
                          className="h-5 w-5 shrink-0"
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                        <span>주소가 복사되었어요</span>
                      </>
                    ) : (
                      <>
                        <Copy
                          className="h-5 w-5 shrink-0"
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                        <span>주소 복사하기</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallGuideEnv(null)}
                    className={`flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#E5E8EB] px-5 py-3 font-bold text-[#191F28] transition-colors hover:bg-[#D5D9DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${secondaryBtnTextClass}`}
                  >
                    닫기
                  </button>
                </div>
              </>
            ) : installGuideEnv === 'ios' ? (
              <>
                <div className="flex items-center gap-2.5 text-[#1E3A5F]">
                  <Smartphone
                    className="h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <h2
                    id="senior-install-guide-title"
                    className={`min-w-0 font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                  >
                    바탕화면에 앱처럼 두는 방법
                  </h2>
                </div>

                <ol className="mt-5 space-y-3 rounded-2xl bg-[#F8FAFC] p-4 text-[#191F28]">
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E3A5F] shadow-2xs">
                      <Share
                        className="h-5 w-5"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 font-semibold">
                      1. 화면 아래 [공유] 버튼을 눌러 주세요.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E3A5F] shadow-2xs">
                      <PlusSquare
                        className="h-5 w-5"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 font-semibold">
                      2. 아래로 내려 [홈 화면에 추가]를 눌러 주세요.
                    </span>
                  </li>
                </ol>

                <button
                  type="button"
                  onClick={() => setInstallGuideEnv(null)}
                  className={`mt-6 flex min-h-[60px] w-full items-center justify-center rounded-2xl bg-[#1E3A5F] px-5 py-3.5 font-bold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${primaryBtnTextClass}`}
                >
                  확인했어요
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 text-[#1E3A5F]">
                  <Smartphone
                    className="h-6 w-6 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <h2
                    id="senior-install-guide-title"
                    className={`min-w-0 font-bold tracking-tight text-[#191F28] ${sectionTitleClass}`}
                  >
                    바탕화면에 앱처럼 두는 방법
                  </h2>
                </div>

                <ol className="mt-5 space-y-3 rounded-2xl bg-[#F8FAFC] p-4 text-[#191F28]">
                  <li className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                    >
                      1
                    </span>
                    <span className="min-w-0 font-semibold">
                      브라우저 메뉴(☰ 또는 ⋮)를 눌러 주세요.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] font-bold tabular-nums text-white ${isExtraLarge ? 'h-8 w-8 text-[17px]' : 'h-7 w-7 text-[15px]'}`}
                    >
                      2
                    </span>
                    <span className="min-w-0 font-semibold">
                      [홈 화면에 추가] 또는 [현재 페이지 추가]를 눌러 주세요.
                    </span>
                  </li>
                </ol>

                <button
                  type="button"
                  onClick={() => setInstallGuideEnv(null)}
                  className={`mt-6 flex min-h-[60px] w-full items-center justify-center rounded-2xl bg-[#1E3A5F] px-5 py-3.5 font-bold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${primaryBtnTextClass}`}
                >
                  확인했어요
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
