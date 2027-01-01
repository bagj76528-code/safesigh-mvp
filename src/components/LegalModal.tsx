'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { getCopy } from '@/lib/i18n';
import { withLangHref } from '@/lib/langStore';
import type { UiLang } from '@/types/contract';

export type LegalModalTab = 'disclaimer' | 'privacy';

export interface LegalModalProps {
  lang?: UiLang;
  isOpen: boolean;
  initialTab: LegalModalTab;
  onClose: () => void;
}

interface LegalModalDialogProps {
  lang: UiLang;
  initialTab: LegalModalTab;
  onClose: () => void;
}

function LegalModalDialog({
  lang,
  initialTab,
  onClose,
}: LegalModalDialogProps) {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<LegalModalTab>(initialTab);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copy = getCopy(lang).legalModal;

  const modalTabs: readonly { key: LegalModalTab; label: string }[] = [
    { key: 'disclaimer', label: copy.tabDisclaimer },
    { key: 'privacy', label: copy.tabPrivacy },
  ];

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % modalTabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + modalTabs.length) % modalTabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = modalTabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = modalTabs[nextIndex];
      if (target) {
        setActiveTab(target.key);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const titleId = `${baseId}-title`;
  const panelId = `${baseId}-panel`;
  const activeTabId = `${baseId}-tab-${activeTab}`;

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
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="shrink-0 border-b border-slate-200 px-5 pt-4 pb-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id={titleId}
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                {copy.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">{copy.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label={copy.tablistLabel}
            className="mt-3.5 grid grid-cols-1 gap-1 rounded-lg bg-slate-100 p-1 sm:grid-cols-2"
          >
            {modalTabs.map((tab, index) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`${baseId}-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={panelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                    isSelected
                      ? 'border border-slate-200/80 bg-white text-slate-900'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={activeTabId}
          className="flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-slate-700"
        >
          {activeTab === 'disclaimer' ? (
            <div className="space-y-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {copy.disclaimerHeading}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {copy.disclaimerIntro}
                </p>
              </div>

              {copy.disclaimerSections.map((section) => (
                <section
                  key={section.title}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <h4 className="text-xs font-semibold text-slate-900 sm:text-sm">
                    {section.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {copy.privacyHeading}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {copy.privacyIntro}
                </p>
              </div>

              {copy.privacySectionsTop.map((section) => (
                <section
                  key={section.title}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <h4 className="text-xs font-semibold text-slate-900 sm:text-sm">
                    {section.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {section.body}
                  </p>
                </section>
              ))}

              <section className="rounded-lg border border-slate-200 bg-white p-3.5">
                <h4 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  {copy.crossBorderTitle}
                </h4>
                <p className="mt-1 text-[11px] font-medium text-[#1E3A5F]">
                  {copy.crossBorderBasis}
                </p>
                <dl className="mt-2.5 divide-y divide-slate-200 rounded-md border border-slate-200 bg-slate-50/50">
                  {copy.crossBorderRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-[180px_1fr] sm:gap-4"
                    >
                      <dt className="text-xs font-medium text-slate-900">
                        {row.label}
                      </dt>
                      <dd className="text-xs leading-relaxed text-slate-600">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <div className="pt-1">
                <Link
                  href={withLangHref('/privacy', lang)}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] underline underline-offset-4 hover:text-slate-900"
                >
                  <span>{copy.privacyPageLinkLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#1E3A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            {copy.confirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LegalModal({
  lang = 'ko',
  isOpen,
  initialTab,
  onClose,
}: LegalModalProps) {
  if (!isOpen) return null;
  return (
    <LegalModalDialog
      key={`${lang}:${initialTab}`}
      lang={lang}
      initialTab={initialTab}
      onClose={onClose}
    />
  );
}
