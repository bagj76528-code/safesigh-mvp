'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Copy, Languages, MessageCircle } from 'lucide-react';
import type { UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';

type ToneKey = 'polite' | 'firm';

interface ToneOption {
  key: ToneKey;
  label: string;
  hint: string;
  content: string;
  translation?: string;
}

export interface MessageGeneratorProps {
  uiLang: UiLang;
  politeMessage?: string;
  politeMessageTranslation?: string;
  firmMessage?: string;
  firmMessageTranslation?: string;
  onNotify: (message: string, variant?: 'success' | 'error') => void;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // execCommand fallback으로 진행
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function MessageGenerator({
  uiLang,
  politeMessage,
  politeMessageTranslation,
  firmMessage,
  firmMessageTranslation,
  onNotify,
}: MessageGeneratorProps) {
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = I18N[uiLang].report.messageGen;

  const trimmedPolite = politeMessage?.trim() ?? '';
  const trimmedFirm = firmMessage?.trim() ?? '';
  const trimmedPoliteTr = politeMessageTranslation?.trim() ?? '';
  const trimmedFirmTr = firmMessageTranslation?.trim() ?? '';

  const tones: ToneOption[] = [];
  if (trimmedPolite) {
    tones.push({
      key: 'polite',
      label: copy.politeLabel,
      hint: copy.politeHint,
      content: trimmedPolite,
      translation: trimmedPoliteTr || undefined,
    });
  }
  if (trimmedFirm) {
    tones.push({
      key: 'firm',
      label: copy.firmLabel,
      hint: copy.firmHint,
      content: trimmedFirm,
      translation: trimmedFirmTr || undefined,
    });
  }

  const [selectedTone, setSelectedTone] = useState<ToneKey>(
    trimmedPolite ? 'polite' : 'firm',
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  if (tones.length === 0) {
    return null;
  }

  const activeOption =
    tones.find((item) => item.key === selectedTone) ?? tones[0];

  const handleSelectTone = (tone: ToneKey) => {
    setSelectedTone(tone);
    setCopied(false);
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (tones.length <= 1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tones.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tones.length) % tones.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tones.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = tones[nextIndex];
      if (target) {
        handleSelectTone(target.key);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const handleCopy = async () => {
    const succeeded = await copyTextWithFallback(activeOption.content);

    if (succeeded) {
      setCopied(true);
      onNotify(copy.copySuccessToast, 'success');
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 2000);
    } else {
      onNotify(copy.copyFailToast, 'error');
    }
  };

  const activeTabId = `${baseId}-tab-${activeOption.key}`;
  const panelId = `${baseId}-panel`;

  return (
    <div className="mt-5 border-t border-slate-100 pt-4">
      {/* 헤더 + iOS 스타일 세그먼트 컨트롤 */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <MessageCircle className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <span>{copy.heading}</span>
        </div>

        <div
          role="tablist"
          aria-label={copy.tablistLabel}
          className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:inline-grid sm:w-auto"
        >
          {tones.map((tone, index) => {
            const isSelected = tone.key === activeOption.key;
            return (
              <button
                key={tone.key}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`${baseId}-tab-${tone.key}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => handleSelectTone(tone.key)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tone.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 카카오톡/메신저 말풍선 영역 */}
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={activeTabId}
        className="mt-3 rounded-2xl bg-slate-100/80 p-3.5 sm:p-4"
      >
        <div className="mb-2 flex flex-col gap-0.5 px-0.5 text-[11px] font-medium text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold text-slate-600">
            {copy.bubbleHeader}
          </span>
          <span>{activeOption.hint}</span>
        </div>

        {/* 말풍선 본문 (계약서 원문 언어 — 바로 복사 가능) */}
        <div className="relative ml-auto rounded-2xl rounded-tr-sm border border-amber-200/70 bg-amber-50/90 px-4 py-3.5 shadow-xs">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
            {activeOption.content}
          </p>
        </div>

        {/* 교차 언어 번역 1줄 (문서 언어 ≠ UI 언어일 때만 표시) */}
        {activeOption.translation ? (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-600">
            <Languages
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500"
              aria-hidden="true"
            />
            <p>
              <span className="font-semibold text-slate-700">
                {copy.translationLabel}:
              </span>{' '}
              {activeOption.translation}
            </p>
          </div>
        ) : null}

        {/* 풀와이드 복사 버튼 */}
        <button
          type="button"
          onClick={handleCopy}
          className={`mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:text-sm ${
            copied
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-slate-200/90 bg-white text-slate-800 shadow-xs hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>{copy.copiedBtn}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>{copy.copyBtn}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
