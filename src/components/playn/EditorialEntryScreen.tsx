'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { BRAND } from '@/config/brand';
import { COPY } from '@/lib/i18n';
import { BrandLogo } from '@/components/BrandLogo';

export interface EditorialEntryScreenProps {
  onStart: () => void;
  onTrySample: () => void;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function EditorialEntryScreen({
  onStart,
  onTrySample,
}: EditorialEntryScreenProps) {
  const intro = COPY.intro;

  return (
    <motion.div
      key="playn-editorial-entry"
      data-ui-lang="ko"
      role="dialog"
      aria-modal="true"
      aria-label={intro.dialogLabel}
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
          <BrandLogo variant="compact" />

          <div className="flex items-center gap-3">
            <Link
              href="/senior"
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {BRAND.easyReadName}
            </Link>
          </div>
        </div>
      </header>

      {/* 중앙 히어로 영역 */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
          className="mb-6 flex items-center justify-center"
        >
          <BrandLogo variant="primary" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.4, ease: EASE_EDITORIAL }}
          className="mb-3 rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#1E3A5F]"
        >
          {intro.eyebrow}
        </motion.p>

        <div className="overflow-hidden">
          <motion.h2
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ delay: 0.22, duration: 0.5, ease: EASE_EDITORIAL }}
            className="text-balance whitespace-pre-line text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.2]"
          >
            {intro.headline}
          </motion.h2>
        </div>

        <motion.p
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.36, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-4 max-w-md text-balance text-sm leading-relaxed text-slate-600 sm:max-w-lg sm:text-base"
        >
          {intro.subline}
        </motion.p>

        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-8 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-[#F8FAFC] px-4 py-3 text-center"
        >
          <span className="rounded bg-red-50/80 px-1.5 py-0.5 text-xs font-medium text-red-700 sm:text-sm">
            {intro.sampleQuote}
          </span>

          <span className="inline-flex shrink-0 items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            {intro.sampleBadge}
          </span>
        </motion.div>

        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.64, duration: 0.45, ease: EASE_EDITORIAL }}
          className="mt-9 flex w-full max-w-md flex-col items-center gap-3 sm:flex-row sm:justify-center"
        >
          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            <span>{intro.sampleBtn}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-[#F8FAFC] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            {intro.startBtn}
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
            <span>전송 전 개인정보 가림 미리보기 · 자체 서버 미저장</span>
          </span>
          <span>{BRAND.disclaimerShort}</span>
        </div>
      </footer>
    </motion.div>
  );
}
