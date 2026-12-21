'use client';

import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import type { UiLang } from '@/types/contract';
import { SafeSignLogo } from '@/components/SafeSignLogo';

export interface EditorialEntryScreenProps {
  uiLang: UiLang;
  onLanguageChange: (lang: UiLang) => void;
  onStart: () => void;
  onTrySample: () => void;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function EditorialEntryScreen({
  uiLang,
  onLanguageChange,
  onStart,
  onTrySample,
}: EditorialEntryScreenProps) {
  const isEn = uiLang === 'en';

  return (
    <motion.div
      key="safesign-editorial-entry"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'SafeSign Welcome' : 'SafeSign 시작 화면'}
      initial={{ opacity: 1, y: 0 }}
      exit={{
        y: -40,
        opacity: 0,
        transition: { duration: 0.42, ease: EASE_EDITORIAL },
      }}
      className="fixed inset-0 z-50 flex min-h-screen flex-col justify-between overflow-y-auto bg-[#F5F3EE] text-[#141413]"
    >
      {/* 은은한 SVG 종이 노이즈 질감 (opacity: 0.03) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.03]"
      >
        <filter id="safesign-paper-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#safesign-paper-noise)" />
      </svg>

      {/* 상단 1px 미니멀 헤더 */}
      <header className="relative z-10 border-b border-[#141413]/10">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2">
            <SafeSignLogo variant="mark" className="h-5 w-5" priority />
            <span className="text-sm font-semibold tracking-tight text-[#141413]">
              SafeSign
            </span>
          </div>

          <div
            role="group"
            aria-label="Language selection"
            className="flex items-center gap-1.5 text-xs font-medium"
          >
            <button
              type="button"
              aria-pressed={uiLang === 'ko'}
              onClick={() => onLanguageChange('ko')}
              className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] ${
                uiLang === 'ko'
                  ? 'font-semibold text-[#1B365D]'
                  : 'text-[#141413]/40 hover:text-[#141413]/80'
              }`}
            >
              KR
            </button>
            <span aria-hidden="true" className="text-[#141413]/25">
              |
            </span>
            <button
              type="button"
              aria-pressed={uiLang === 'en'}
              onClick={() => onLanguageChange('en')}
              className={`rounded-md px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] ${
                uiLang === 'en'
                  ? 'font-semibold text-[#1B365D]'
                  : 'text-[#141413]/40 hover:text-[#141413]/80'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* 중앙 에디토리얼 시퀀스 */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-8">
        {/* 1) 공식 Primary Lockup (시안 01) 부드러운 페이드인 (opacity: 0->1, y: 12->0, 0.6s) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
          className="mb-6 flex items-center justify-center"
        >
          <SafeSignLogo variant="primary" priority />
        </motion.div>

        {/* 2) Mask Reveal 대제목 + 서브 */}
        <div className="overflow-hidden">
          <motion.h2
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.55, ease: EASE_EDITORIAL }}
            className="text-3xl font-bold tracking-tight text-[#141413] sm:text-5xl sm:leading-[1.12]"
          >
            {isEn ? 'Read before you sign.' : '사인하기 전에, 3초만.'}
          </motion.h2>
        </div>

        <motion.p
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-4 max-w-lg text-sm leading-relaxed text-[#141413]/70 sm:text-base"
        >
          {isEn
            ? 'Spot unfair clauses in your contract and get polite pushback messages right away.'
            : '계약서 속 불리한 독소조항과 정중한 수정 요청 멘트까지 바로 확인하세요.'}
        </motion.p>

        {/* 3) 독소조항 한 줄 + Alert Red(#DC2626) 형광펜 밑줄 프리뷰 */}
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.68, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-7 inline-flex max-w-full flex-wrap items-center justify-center gap-2.5 rounded-md border border-[#141413]/15 bg-white/85 px-4 py-2.5 text-left"
        >
          <span className="relative inline-block text-xs font-medium text-[#141413] sm:text-sm">
            <span className="relative z-10">
              {isEn
                ? '“Deposit refunded only after a new tenant signs”'
                : '“신규 세입자가 구해진 후 보증금 반환”'}
            </span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.85, duration: 0.45, ease: EASE_EDITORIAL }}
              style={{ originX: 0 }}
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-[5px] bg-[#DC2626]/20"
            />
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.85, duration: 0.45, ease: EASE_EDITORIAL }}
              style={{ originX: 0 }}
              className="pointer-events-none absolute right-0 -bottom-0.5 left-0 h-[2px] bg-[#DC2626]"
            />
          </span>

          <span className="inline-flex shrink-0 items-center rounded-sm bg-[#DC2626]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
            {isEn ? 'Risk' : '위험'}
          </span>
        </motion.div>

        {/* 4) 딥 잉크 네이비(#1B365D) CTA + 샘플 보조 버튼 */}
        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.88, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-8 flex w-full max-w-sm flex-col items-center gap-2.5 sm:flex-row sm:justify-center"
        >
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1B365D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#152B4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EE] sm:w-auto"
          >
            <span>
              {isEn ? 'Start Contract Review' : '계약서 분석 시작하기'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-[#141413]/15 bg-white/85 px-4 text-sm font-medium text-[#141413] transition-colors hover:border-[#1B365D] hover:bg-white hover:text-[#1B365D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EE] sm:w-auto"
          >
            {isEn ? 'Try with Sample' : '샘플로 바로 체험하기'}
          </button>
        </motion.div>
      </div>

      {/* 하단 1px 미니멀 안내 라인 */}
      <footer className="relative z-10 border-t border-[#141413]/10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-[#141413]/55 sm:px-8">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-600"
            />
            <span>
              {isEn
                ? 'Local PII masking · Never stored on servers'
                : '브라우저 로컬 마스킹 · 서버 저장 없음'}
            </span>
          </span>
          <span>
            {isEn
              ? 'AI reading aid · Not legal advice'
              : 'AI 계약서 읽기 도우미 · 법률 자문 아님'}
          </span>
        </div>
      </footer>
    </motion.div>
  );
}
