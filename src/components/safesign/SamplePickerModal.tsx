'use client';

import { useEffect, useId, useState } from 'react';
import { FlaskConical, Search, Sparkles, X } from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';

export type SampleKey = 'labor' | 'lease' | 'freelance' | 'terms';

export interface SampleContractOption {
  key: SampleKey;
  category: ContractCategory;
  emoji: string;
  labelKo: string;
  labelEn: string;
  descriptionKo: string;
  descriptionEn: string;
  text: string;
}

export const SAMPLE_CONTRACTS: readonly SampleContractOption[] = [
  {
    key: 'labor',
    category: 'LABOR',
    emoji: '💼',
    labelKo: '근로·알바',
    labelEn: 'Employment',
    descriptionKo: '수습 70% 감액 · 포괄임금 · 6개월 퇴사 위약금',
    descriptionEn: '70% probation cut · blanket OT · quit penalty',
    text: `제1조(수습 및 임금) 수습 기간 3개월 동안은 최저임금의 70%만 지급하며, 사측 판단에 따라 수습 기간을 연장할 수 있다.
제2조(포괄임금 및 연장근로) 월 급여에는 모든 연장·야간·휴일근로 수당이 포함된 것으로 간주하며, 별도의 추가 수당을 청구할 수 없다.
제3조(중도 퇴사 위약금) 근로자가 입사 후 6개월 이내에 자진 퇴사할 경우, 교육비 명목으로 100만 원을 회사에 배상해야 한다.`,
  },
  {
    key: 'lease',
    category: 'LEASE',
    emoji: '🏠',
    labelKo: '원룸·전세',
    labelEn: 'Lease / Rent',
    descriptionKo: '보증금 반환 지연 · 생활 흔적 전액 공제 · 중도 해지 위약금',
    descriptionEn: 'Delayed deposit return · wear-and-tear deduction · early exit penalty',
    text: `제1조(보증금 반환) 임대인은 임차인의 퇴실 후 새로운 세입자가 구해진 시점에 보증금을 반환한다.
제2조(원상복구) 퇴실 시 도배, 장판, 벽지 변색 등 모든 생활 흔적에 대한 수리비는 임차인이 전액 부담하며 보증금에서 공제한다.
제3조(중도 해지) 임차인이 계약 기간 중 퇴실할 경우, 잔여 기간의 월세 전액과 중개수수료를 위약금으로 지급한다.`,
  },
  {
    key: 'freelance',
    category: 'FREELANCE',
    emoji: '💻',
    labelKo: '프리랜서·용역',
    labelEn: 'Freelance / MSA',
    descriptionKo: '무제한 수정 · 60영업일 지연 지급 · 저작권 즉시 귀속 및 경업금지',
    descriptionEn: 'Unlimited revisions · Net 60 · immediate IP transfer & non-compete',
    text: `제1조(수정 범위) 을은 갑이 최종 결과물에 완전히 만족할 때까지 추가 비용 없이 무제한으로 수정 작업을 제공한다.
제2조(대금 지급) 용역 대금은 갑의 최종 서면 검수 완료 후 60영업일 이내에 지급하며, 갑의 주관적 기준에 미달할 경우 대금을 삭감하거나 보류할 수 있다.
제3조(지식재산권 및 경업금지) 작업물의 모든 저작권은 대금 지급 여부와 관계없이 생성 즉시 갑에게 귀속되며, 을은 계약 종료 후 2년간 동종 업계와 거래할 수 없다.`,
  },
  {
    key: 'terms',
    category: 'GENERAL',
    emoji: '📄',
    labelKo: '일반약관',
    labelEn: 'General / ToS',
    descriptionKo: '무료체험 자동결제·환불불가 · 일방적 약관 변경 · 전면 면책',
    descriptionEn: 'Auto-renewal no-refund · unilateral edits · full liability waiver',
    text: `제1조(자동 갱신 및 해지) 무료 체험 종료 24시간 전까지 서면으로 해지하지 않으면 1년 유료 플랜으로 자동 결제되며, 결제 후에는 어떠한 사유로도 환불이 불가하다.
제2조(약관의 일방적 변경) 회사는 사전 고지 없이 서비스 내용과 요금을 변경할 수 있으며, 변경 후 서비스를 계속 이용하면 동의한 것으로 간주한다.
제3조(면책) 서비스 장애나 데이터 유실로 인해 이용자에게 손해가 발생하더라도 회사는 일체의 배상 책임을 지지 않는다.`,
  },
] as const;

export function findSampleByKey(rawKey: string | null): SampleContractOption | null {
  if (!rawKey) return null;
  const normalized = rawKey.trim().toLowerCase();
  return SAMPLE_CONTRACTS.find((item) => item.key === normalized) ?? null;
}

export function getSampleByKey(key: SampleKey): SampleContractOption {
  return SAMPLE_CONTRACTS.find((item) => item.key === key) ?? SAMPLE_CONTRACTS[0];
}

export function categoryToSampleKey(category: ContractCategory): SampleKey {
  switch (category) {
    case 'LABOR':
      return 'labor';
    case 'LEASE':
      return 'lease';
    case 'FREELANCE':
      return 'freelance';
    case 'GENERAL':
      return 'terms';
  }
}

export interface SamplePickerModalProps {
  isOpen: boolean;
  initialSampleKey: SampleKey;
  uiLang: UiLang;
  isLoading: boolean;
  onAnalyzeSample: (sampleText: string, sample: SampleContractOption) => void;
  onClose: () => void;
}

interface SamplePickerModalInnerProps {
  initialSampleKey: SampleKey;
  uiLang: UiLang;
  isLoading: boolean;
  onAnalyzeSample: (sampleText: string, sample: SampleContractOption) => void;
  onClose: () => void;
}

function SamplePickerModalContent({
  initialSampleKey,
  uiLang,
  isLoading,
  onAnalyzeSample,
  onClose,
}: SamplePickerModalInnerProps) {
  const titleId = useId();
  const previewPanelId = useId();
  const isEn = uiLang === 'en';

  const initialSample = getSampleByKey(initialSampleKey);
  const [selectedKey, setSelectedKey] = useState<SampleKey>(initialSample.key);
  const [sampleText, setSampleText] = useState<string>(initialSample.text);

  const selectedSample = getSampleByKey(selectedKey);

  const handleSelectCategory = (sample: SampleContractOption) => {
    setSelectedKey(sample.key);
    setSampleText(sample.text);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        {/* 모달 헤더 */}
        <div className="border-b border-slate-100 px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close sample modal' : '샘플 체험 창 닫기'}
            className="absolute top-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>{isEn ? 'SAMPLE EXPERIENCE' : '샘플 위험 계약서 체험'}</span>
          </span>

          <h3
            id={titleId}
            className="mt-2.5 pr-8 text-lg font-bold tracking-tight text-slate-900"
          >
            {isEn
              ? 'Preview a sample contract & run AI scan'
              : '샘플 계약서를 확인하고 바로 분석해 보세요'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            {isEn
              ? 'Your real contract input on the main screen stays completely untouched.'
              : '메인 화면의 실제 계약서 입력창과 완전히 분리된 전용 체험 창입니다.'}
          </p>
        </div>

        {/* 모달 본문 (카테고리 선택 탭 + 전용 미리보기 박스) */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {/* 상단: 4가지 카테고리 선택 탭 */}
          <div
            role="tablist"
            aria-label={isEn ? 'Sample contract categories' : '샘플 계약서 유형 선택'}
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {SAMPLE_CONTRACTS.map((sample) => {
              const isSelected = sample.key === selectedKey;
              return (
                <button
                  key={sample.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={previewPanelId}
                  onClick={() => handleSelectCategory(sample)}
                  className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-2xs ring-1 ring-indigo-500/20'
                      : 'border-slate-200/90 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span aria-hidden="true" className="text-sm leading-none">
                    {sample.emoji}
                  </span>
                  <span className="whitespace-nowrap">
                    {isEn ? sample.labelEn : sample.labelKo}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 중단: 전용 미리보기 박스 */}
          <div
            id={previewPanelId}
            role="tabpanel"
            className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-slate-50/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100/90 bg-indigo-50/70 px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isEn
                    ? 'Sample Contract Preview (Separated from your input)'
                    : '체험용 샘플 계약서 (실제 입력창과 분리됨)'}
                </span>
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {selectedSample.emoji}{' '}
                {isEn ? selectedSample.labelEn : selectedSample.labelKo}
              </span>
            </div>

            <div className="space-y-3 p-4">
              <p className="text-xs font-medium text-indigo-700/90">
                {isEn
                  ? selectedSample.descriptionEn
                  : selectedSample.descriptionKo}
              </p>
              <div
                aria-readonly="true"
                className="max-h-56 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-4 text-xs leading-relaxed whitespace-pre-line text-slate-800 shadow-2xs sm:text-[13px]"
              >
                {sampleText}
              </div>
            </div>
          </div>
        </div>

        {/* 하단: [이 샘플로 분석하기] + [닫기] 버튼 */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:w-auto"
          >
            {isEn ? 'Close' : '닫기'}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onAnalyzeSample(sampleText, selectedSample)}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
          >
            <Search className="h-4 w-4 text-indigo-300" aria-hidden="true" />
            <span>{isEn ? 'Analyze This Sample' : '이 샘플로 분석하기'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function SamplePickerModal({
  isOpen,
  initialSampleKey,
  uiLang,
  isLoading,
  onAnalyzeSample,
  onClose,
}: SamplePickerModalProps) {
  if (!isOpen) return null;

  return (
    <SamplePickerModalContent
      key={initialSampleKey}
      initialSampleKey={initialSampleKey}
      uiLang={uiLang}
      isLoading={isLoading}
      onAnalyzeSample={onAnalyzeSample}
      onClose={onClose}
    />
  );
}
