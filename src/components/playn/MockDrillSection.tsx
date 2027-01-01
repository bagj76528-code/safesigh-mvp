'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Hand,
  HelpCircle,
  Volume2,
} from 'lucide-react';
import {
  buildMockAnalysisResult,
  getMockContracts,
  type MockContractDrill,
  type MockDrillId,
} from '@/data/mockContracts';
import { getLawDisplay, resolveVerifiedLaws } from '@/data/lawWhitelist';
import { withLangHref } from '@/lib/langStore';
import type { ContractAnalysisResult, UiLang } from '@/types/contract';

export interface MockDrillSectionProps {
  lang?: UiLang;
  onSelectMock: (mock: MockContractDrill) => void;
  onViewPlaynCheck: (
    mock: MockContractDrill,
    result: ContractAnalysisResult,
  ) => void;
}

export function MockDrillSection({
  lang = 'ko',
  onSelectMock,
  onViewPlaynCheck,
}: MockDrillSectionProps) {
  const isEn = lang === 'en';
  const mockContracts = getMockContracts(lang);
  const [activeId, setActiveId] = useState<MockDrillId | null>(null);
  const [clickedClauseIds, setClickedClauseIds] = useState<
    Record<string, boolean>
  >({});

  const activeMock =
    mockContracts.find((item) => item.id === activeId) ?? null;

  const handleChooseDrill = (mock: MockContractDrill) => {
    setActiveId(mock.id);
    setClickedClauseIds({});
    onSelectMock(mock);
  };

  const handleToggleClause = (clauseId: string) => {
    setClickedClauseIds((prev) => ({
      ...prev,
      [clauseId]: true,
    }));
  };

  const spottedTrapCount = activeMock
    ? activeMock.clauses.filter(
        (clause) => clause.isTrap && clickedClauseIds[clause.id],
      ).length
    : 0;

  return (
    <section
      aria-label={isEn ? '3 interactive mock contract drills' : '모의 계약서 실습 3종'}
      className={`mb-10 rounded-2xl border border-slate-200/85 bg-[#FAF9F7] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.02)] sm:p-6 ${isEn ? 'break-normal' : 'break-keep'}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-tight text-[#1E3A5F]">
            {isEn
              ? 'Zero personal data · 3 interactive mock drills'
              : '개인정보 걱정 없는 즉시 체험 · 모의 계약서 실습 3종'}
          </p>
          <h2 className="mt-1 text-balance text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
            {isEn
              ? 'Try spotting tricky clauses before checking your own contract'
              : '내 계약서를 올리기 전에, 실제 함정 조항을 먼저 눌러 찾아보세요'}
          </h2>
        </div>
        <span className="text-xs text-slate-600">
          {isEn
            ? 'Switch between click drill or 5-stage report'
            : '실습 또는 Playn 쉬운말 확인으로 바로 전환'}
        </span>
      </div>

      {/* 3종 모의 계약서 카드 */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {mockContracts.map((mock) => {
          const isSelected = activeId === mock.id;
          const isSeniorDrill = mock.targetMode === 'senior';

          return (
            <div
              key={mock.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                isSelected
                  ? 'border-[#1E3A5F] bg-[#F4F7FA] shadow-xs ring-1 ring-[#1E3A5F]'
                  : 'border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#1E3A5F]/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isSeniorDrill
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80'
                          : 'bg-[#F0F4F9] text-[#1E3A5F] ring-1 ring-[#1E3A5F]/15'
                      }`}
                    >
                      {mock.badge}
                    </span>
                    {isSelected ? (
                      <span className="inline-flex items-center rounded-full bg-[#1E3A5F] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {isEn ? 'Selected' : '실습 선택됨'}
                      </span>
                    ) : null}
                  </div>
                  {isSeniorDrill ? (
                    <Volume2
                      className="h-4 w-4 shrink-0 text-[#1E3A5F]"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>

                <h3 className="mt-2.5 text-balance text-sm font-bold tracking-tight text-slate-950 sm:text-[15px]">
                  {mock.title}
                </h3>
                <p className="mt-1 text-xs leading-[1.65] text-slate-600">
                  {mock.subtitle}
                </p>
              </div>

              <div className="mt-4 flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleChooseDrill(mock)}
                  className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1 ${
                    isSelected
                      ? 'bg-[#1E3A5F] text-white shadow-2xs'
                      : 'border border-slate-200/90 bg-white text-slate-800 hover:border-[#1E3A5F]/40 hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Hand className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isSelected
                      ? isEn
                        ? 'Practicing below'
                        : '현재 아래에서 실습 중'
                      : isEn
                        ? 'Tap clauses to practice (Drill)'
                        : '직접 조항 눌러서 찾아보기 (실습)'}
                  </span>
                </button>

                {isSeniorDrill ? (
                  <Link
                    href={withLangHref(`/senior?mock=${mock.id}`, lang)}
                    onClick={() => onSelectMock(mock)}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1"
                  >
                    <span>
                      {isEn
                        ? 'Open in Easy-Read Voice Mode'
                        : '큰글씨·음성 모드로 바로 체험'}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMock(mock);
                      onViewPlaynCheck(mock, buildMockAnalysisResult(mock, lang));
                    }}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F]/10 px-3 py-2 text-xs font-semibold text-[#1E3A5F] transition-colors hover:bg-[#1E3A5F]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {isEn ? 'View Playn Check Report' : 'Playn 쉬운말 확인 보기'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 선택된 모의 계약서의 인터랙티브 조항 클릭 실습 영역 */}
      {activeMock ? (
        <div className="mt-5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#1E3A5F]">
                  {isEn
                    ? `Drilling · ${activeMock.documentTitle}`
                    : `실습 중 · ${activeMock.documentTitle}`}
                </span>
                <span className="inline-flex items-center rounded-full bg-[#F0F4F9] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#1E3A5F] ring-1 ring-[#1E3A5F]/15">
                  {isEn
                    ? `Found ${spottedTrapCount} / ${activeMock.trapCount}`
                    : `함정 조항 ${spottedTrapCount} / ${activeMock.trapCount} 찾음`}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {isEn
                  ? 'Tap any clause below that looks worth double-checking before signing.'
                  : '아래 조항 중 서명 전에 꼭 확인해야 할 것 같은 문장을 직접 눌러 보세요.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onViewPlaynCheck(
                    activeMock,
                    buildMockAnalysisResult(activeMock, lang),
                  )
                }
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1"
              >
                <span>
                  {isEn ? 'View Playn Check Report' : 'Playn 쉬운말 확인 보기'}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              </button>

              {activeMock.targetMode === 'senior' ? (
                <Link
                  href={withLangHref(`/senior?mock=${activeMock.id}`, lang)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1E3A5F] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1"
                >
                  <Volume2
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {isEn ? 'Listen in Easy-Read' : '큰글씨·음성으로 듣기'}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {activeMock.clauses.map((clause) => {
              const isRevealed = Boolean(clickedClauseIds[clause.id]);
              const verifiedLaws = clause.card
                ? resolveVerifiedLaws(clause.card.lawIds)
                : [];

              return (
                <div
                  key={clause.id}
                  className={`rounded-lg border transition-colors ${
                    !isRevealed
                      ? 'border-slate-200/90 bg-white hover:border-[#1E3A5F]/40 hover:bg-[#F8FAFC]'
                      : clause.isTrap
                        ? 'border-red-200 bg-red-50/40'
                        : 'border-emerald-200 bg-emerald-50/40'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isRevealed}
                    onClick={() => handleToggleClause(clause.id)}
                    className="flex w-full items-start justify-between gap-3 rounded-lg p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900">
                        {clause.heading}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                        {clause.text}
                      </p>
                    </div>
                    <span className="mt-0.5 shrink-0">
                      {!isRevealed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          <HelpCircle className="h-3 w-3" aria-hidden="true" />
                          {isEn ? 'Tap to inspect' : '눌러서 확인'}
                        </span>
                      ) : clause.isTrap ? (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                          {isEn ? 'Check Needed!' : '확인 필요 발견!'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {isEn ? 'Standard' : '일반 조항'}
                        </span>
                      )}
                    </span>
                  </button>

                  {isRevealed ? (
                    <div className="border-t border-slate-200/70 px-3.5 py-3 text-xs leading-relaxed text-slate-700">
                      {clause.isTrap && clause.card ? (
                        <div className="space-y-2">
                          <p className="font-semibold text-slate-900">
                            {clause.card.reasonPlain}
                          </p>
                          {verifiedLaws.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <BookOpen
                                className="h-3.5 w-3.5 shrink-0 text-[#1E3A5F]"
                                aria-hidden="true"
                              />
                              {verifiedLaws.map((law) => {
                                const display = getLawDisplay(law, lang);
                                return (
                                  <a
                                    key={law.id}
                                    href={law.officialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#1E3A5F] transition-colors hover:border-[#1E3A5F]/40 hover:bg-[#F4F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
                                  >
                                    {display.statuteName} {display.article}
                                  </a>
                                );
                              })}
                            </div>
                          ) : null}
                          <p className="rounded-md bg-white px-3 py-2 text-slate-800 ring-1 ring-slate-200">
                            <strong className="font-semibold text-[#1E3A5F]">
                              {isEn ? 'What to ask:' : '물어볼 말:'}
                            </strong>{' '}
                            {clause.card.questionScript}
                          </p>
                        </div>
                      ) : (
                        <p className="text-emerald-900">
                          {clause.normalFeedback ??
                            (isEn
                              ? 'This looks like a standard clause without obvious points requiring extra check.'
                              : '서명 전 크게 문제될 만한 함정이 보이지 않는 일반적인 조항이에요.')}
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {spottedTrapCount >= activeMock.trapCount ? (
            <div className="mt-4 flex flex-col items-start justify-between gap-2.5 rounded-lg bg-[#1E3A5F] px-4 py-3 text-xs text-white sm:flex-row sm:items-center">
              <span className="font-semibold tabular-nums">
                {isEn
                  ? `You found all ${activeMock.trapCount} clauses! Open the 5-stage report to copy every question draft at once.`
                  : `함정 조항 ${activeMock.trapCount}개를 모두 찾으셨어요! 5단 확인 카드에서 물어볼 말까지 한 번에 복사해 보세요.`}
              </span>
              <button
                type="button"
                onClick={() =>
                  onViewPlaynCheck(
                    activeMock,
                    buildMockAnalysisResult(activeMock, lang),
                  )
                }
                className="inline-flex min-h-[36px] shrink-0 items-center rounded-md bg-white px-3 py-1.5 text-xs font-bold text-[#1E3A5F] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#1E3A5F]"
              >
                {isEn ? 'Open 5-Stage Report' : '5단 리포트 전체 보기'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
