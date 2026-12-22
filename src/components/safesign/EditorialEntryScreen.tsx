'use client';

import Link from 'next/link';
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
      data-ui-lang={uiLang}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'SafeSign Welcome' : 'SafeSign 시작 화면'}
      initial={{ opacity: 1, y: 0 }}
      exit={{
        y: -40,
        opacity: 0,
        transition: { duration: 0.42, ease: EASE_EDITORIAL },
      }}
      className="fixed inset-0 z-50 flex min-h-screen flex-col justify-between overflow-y-auto bg-white text-slate-900"
    >
      {/* 상단 가벼운 1px 헤더 */}
      <header className="relative z-10 border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <SafeSignLogo variant="compact" priority />

          <div className="flex items-center gap-3">
            <Link
              href="/senior"
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {isEn ? 'Large Text (KR)' : '어르신 큰글씨 모드'}
            </Link>

            <div
              role="group"
              aria-label="Language selection"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <button
                type="button"
                aria-pressed={uiLang === 'ko'}
                onClick={() => onLanguageChange('ko')}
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
                onClick={() => onLanguageChange('en')}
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

      {/* 중앙 히어로 영역 */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-8">
        {/* 1) 공식 Primary Lockup */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
          className="mb-7 flex items-center justify-center"
        >
          <SafeSignLogo variant="primary" priority />
        </motion.div>

        {/* 2) text-wrap: balance 적용 헤드라인 + 서브 카피 */}
        <div className="overflow-hidden">
          <motion.h2
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.5, ease: EASE_EDITORIAL }}
            className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.15]"
          >
            {isEn ? 'Read before you sign.' : '사인하기 전에, 3초만.'}
          </motion.h2>
        </div>

        <motion.p
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-4 max-w-md text-balance text-sm leading-relaxed text-slate-600 sm:max-w-lg sm:text-base"
        >
          {isEn
            ? 'Spot unfair clauses in your contract and get polite pushback messages right away.'
            : '계약서 속 불리한 독소조항과 정중한 수정 요청 멘트까지 바로 확인하세요.'}
        </motion.p>

        {/* 3) 위험 조항 미리보기 (빨간 밑줄 제거 → 연한 붉은 하이라이트 + 깔끔한 위험 배지) */}
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-8 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-[#F8FAFC] px-4 py-3 text-center"
        >
          <span className="rounded bg-red-50/80 px-1.5 py-0.5 text-xs font-medium text-red-700 sm:text-sm">
            {isEn
              ? '“Deposit refunded only after a new tenant signs”'
              : '“신규 세입자가 구해진 후 보증금 반환”'}
          </span>

          <span className="inline-flex shrink-0 items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            {isEn ? 'Risk' : '위험'}
          </span>
        </motion.div>

        {/* 4) 딥 네이비(#1E3A5F) 메인 CTA + 샘플 체험 버튼 */}
        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.72, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-9 flex w-full max-w-sm flex-col items-center gap-3 sm:flex-row sm:justify-center"
        >
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            <span>
              {isEn ? 'Start Contract Review' : '계약서 분석 시작하기'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-[#F8FAFC] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            {isEn ? 'Try with Sample' : '샘플로 바로 체험하기'}
          </button>
        </motion.div>
      </div>

      {/* 하단 미니멀 안내 라인 */}
      <footer className="relative z-10 border-t border-slate-100 bg-[#F8FAFC]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs text-slate-500 sm:px-8">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-500"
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
