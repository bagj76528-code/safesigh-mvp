'use client';

import Link from 'next/link';
import { ArrowRight, MessageSquare, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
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
  const prefersReducedMotion = useReducedMotion();

  const fadeUp = (delay: number, offset = 12) =>
    prefersReducedMotion
      ? { initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: offset },
          animate: { opacity: 1, y: 0 },
          transition: { delay, duration: 0.45, ease: EASE_EDITORIAL },
        };

  return (
    <motion.div
      key="playn-editorial-entry"
      data-ui-lang="ko"
      role="dialog"
      aria-modal="true"
      aria-label={intro.dialogLabel}
      initial={{ opacity: 1, y: 0 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              y: -36,
              opacity: 0,
              transition: { duration: 0.38, ease: EASE_EDITORIAL },
            }
      }
      className="fixed inset-0 z-50 flex min-h-screen flex-col justify-between overflow-y-auto bg-[#FAF9F7] text-slate-900"
    >
      {/* 상단 가벼운 1px 에디토리얼 헤더 */}
      <header className="relative z-10 border-b border-slate-200/75 bg-white/90 backdrop-blur-xs">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <BrandLogo variant="compact" />

          <div className="flex items-center gap-3">
            <Link
              href="/senior"
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {BRAND.easyReadName}
            </Link>
          </div>
        </div>
      </header>

      {/* 중앙 히어로 영역 */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-8 sm:py-14">
        <motion.div
          {...fadeUp(0, 10)}
          className="mb-5 flex items-center justify-center"
        >
          <BrandLogo variant="primary" />
        </motion.div>

        <motion.p
          {...fadeUp(0.08, 8)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-1 text-xs font-semibold text-[#1E3A5F] shadow-2xs"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#1E3A5F]"
          />
          <span>{intro.eyebrow}</span>
        </motion.p>

        <div className="overflow-hidden">
          <motion.h1
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { y: '28%', opacity: 0 }
            }
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              delay: prefersReducedMotion ? 0 : 0.16,
              duration: prefersReducedMotion ? 0 : 0.48,
              ease: EASE_EDITORIAL,
            }}
            className="text-balance whitespace-pre-line text-[30px] font-bold leading-[1.2] tracking-[-0.03em] text-slate-950 sm:text-[46px] sm:leading-[1.18]"
          >
            {intro.headline}
          </motion.h1>
        </div>

        <motion.p
          {...fadeUp(0.26, 10)}
          className="mt-4 max-w-md text-balance text-[15px] leading-[1.68] text-slate-600 sm:max-w-lg sm:text-base"
        >
          {intro.subline}
        </motion.p>

        {/* 미니 계약서 비교 미리보기 카드 (원문 하이라이트 → 쉬운 말 해설 + 물어볼 말) */}
        <motion.div
          {...fadeUp(0.36, 12)}
          className="mt-7 w-full max-w-lg rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-[0_8px_30px_rgba(15,23,42,0.05)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="font-mono text-[11px] font-semibold tracking-wide text-slate-400">
              SAMPLE · 원룸 임대차 특약
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C] ring-1 ring-red-200/70">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
              />
              {intro.sampleBadge}
            </span>
          </div>

          <div className="rounded-xl border-l-[3px] border-l-[#DC2626] bg-[#FEF2F2]/75 px-3.5 py-2.5">
            <p className="text-[13px] font-semibold leading-relaxed text-[#991B1B] sm:text-sm">
              {intro.sampleQuote}
            </p>
          </div>

          <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5">
            <p className="text-[13px] leading-[1.6] text-slate-700 sm:text-sm">
              <strong className="font-semibold text-slate-900">
                쉬운 말 풀이:
              </strong>{' '}
              만기일에 보증금을 바로 돌려받지 못할 수 있어, 반환 기준을 서명
              전에 꼭 확인해야 해요.
            </p>

            <div className="flex items-start gap-2 rounded-xl border border-[#1E3A5F]/15 bg-[#F4F7FA] px-3 py-2 text-xs leading-relaxed text-[#1E3A5F]">
              <MessageSquare
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                “확인 차 여쭙니다. 계약 만료일에 새 세입자 여부와 관계없이
                보증금이 반환되는지 확인 부탁드려요.”
              </span>
            </div>
          </div>
        </motion.div>

        <motion.div
          {...fadeUp(0.46, 12)}
          className="mt-8 flex w-full max-w-lg flex-col items-center gap-2.5 sm:flex-row sm:justify-center"
        >
          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-6 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            <span>{intro.sampleBtn}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 sm:w-auto"
          >
            {intro.startBtn}
          </button>
        </motion.div>
      </div>

      {/* 하단 미니멀 신뢰 안내 라인 */}
      <footer className="relative z-10 border-t border-slate-200/75 bg-white/80">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs text-slate-500 sm:px-8">
          <span className="inline-flex items-center gap-2 font-medium text-slate-600">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>전송 전 개인정보 가림 미리보기 · 자체 서버 미저장</span>
          </span>
          <span className="text-slate-500">{BRAND.disclaimerShort}</span>
        </div>
      </footer>
    </motion.div>
  );
}
