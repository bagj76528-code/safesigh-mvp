'use client';

import { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import {
  getMockContractSamples,
  getSampleByKey,
  type MockContractSample,
  type SampleKey,
} from '@/lib/mockSamples';
import type { UiLang } from '@/types/contract';

export interface SamplePickerModalProps {
  lang?: UiLang;
  isOpen: boolean;
  initialSampleKey: SampleKey;
  isLoading: boolean;
  onAnalyzeSample: (sampleText: string, sample: MockContractSample) => void;
  onClose: () => void;
}

interface SamplePickerModalInnerProps {
  lang: UiLang;
  initialSampleKey: SampleKey;
  isLoading: boolean;
  onAnalyzeSample: (sampleText: string, sample: MockContractSample) => void;
  onClose: () => void;
}

function SamplePickerModalContent({
  lang,
  initialSampleKey,
  isLoading,
  onAnalyzeSample,
  onClose,
}: SamplePickerModalInnerProps) {
  const isEn = lang === 'en';
  const samples = getMockContractSamples(lang);
  const titleId = useId();
  const previewPanelId = useId();

  const initialSample = getSampleByKey(initialSampleKey, lang);
  const [selectedKey, setSelectedKey] = useState<SampleKey>(initialSample.key);

  const selectedSample = getSampleByKey(selectedKey, lang);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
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
        className="relative flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3
              id={titleId}
              className="text-base font-semibold tracking-tight text-slate-900"
            >
              {isEn ? 'Try a Mock Contract' : '모의 계약서 체험'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEn
                ? 'Practice checking clauses safely with fictional starter contracts (no personal data).'
                : '개인정보가 포함되지 않은 가상의 첫 계약서 초안으로 서명 전 조항 확인 흐름을 연습해 보세요.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close mock contract modal' : '모의 계약서 체험 창 닫기'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div
            role="tablist"
            aria-label={isEn ? 'Select mock contract type' : '모의 계약서 유형 선택'}
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          >
            {samples.map((sample) => {
              const isSelected = sample.key === selectedKey;
              return (
                <button
                  key={sample.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={previewPanelId}
                  onClick={() => setSelectedKey(sample.key)}
                  className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                    isSelected
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
                  }`}
                >
                  {sample.label}
                </button>
              );
            })}
          </div>

          <div
            id={previewPanelId}
            role="tabpanel"
            className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/80 px-3.5 py-2 text-[11px]">
              <span className="font-medium text-slate-700">
                {isEn
                  ? 'Fictional mock contract (no personal data · separate from input)'
                  : '가상 모의 계약서 (개인정보 없음 · 입력창과 분리됨)'}
              </span>
              <span className="text-slate-500">{selectedSample.audienceTag}</span>
            </div>

            <div className="space-y-2.5 p-3.5">
              <p className="text-xs text-slate-600">
                {selectedSample.description}
              </p>
              <div
                aria-readonly="true"
                className="max-h-56 overflow-y-auto rounded-md border border-slate-200 bg-white p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-800 sm:text-[13px]"
              >
                {selectedSample.text}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] sm:w-auto"
          >
            {isEn ? 'Close' : '닫기'}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onAnalyzeSample(selectedSample.text, selectedSample)}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#1E3A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {isEn ? 'Check This Mock Contract' : '이 모의 계약서로 확인해 보기'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SamplePickerModal({
  lang = 'ko',
  isOpen,
  initialSampleKey,
  isLoading,
  onAnalyzeSample,
  onClose,
}: SamplePickerModalProps) {
  if (!isOpen) return null;

  return (
    <SamplePickerModalContent
      key={`${lang}:${initialSampleKey}`}
      lang={lang}
      initialSampleKey={initialSampleKey}
      isLoading={isLoading}
      onAnalyzeSample={onAnalyzeSample}
      onClose={onClose}
    />
  );
}
