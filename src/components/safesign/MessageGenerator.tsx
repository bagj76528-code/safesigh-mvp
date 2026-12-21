'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Copy } from 'lucide-react';
import type { UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';
import { copyTextWithFallback } from '@/lib/clipboard';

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
    <div className="mt-4 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#141413]">
          {copy.heading}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={copy.tablistLabel}
            className="inline-flex rounded-lg bg-[#FAF9F6] p-0.5"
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
                  className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] ${
                    isSelected
                      ? 'bg-white font-semibold text-[#1B365D]'
                      : 'text-neutral-500 hover:text-[#141413]'
                  }`}
                >
                  {tone.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D] ${
              copied
                ? 'border-[#1B365D] bg-[#1B365D] text-white'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-[#FAF9F6] hover:text-[#141413]'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.copiedBtn}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                <span>{copy.copyBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={activeTabId}
        className="mt-2.5 rounded-lg bg-[#FAF9F6] p-4"
      >
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#141413]">
          {activeOption.content}
        </p>

        {activeOption.translation ? (
          <p className="mt-2.5 border-t border-neutral-200/80 pt-2 text-xs leading-relaxed text-neutral-500">
            <span className="font-medium text-neutral-700">
              {copy.translationLabel}:
            </span>{' '}
            {activeOption.translation}
          </p>
        ) : null}
      </div>
    </div>
  );
}
