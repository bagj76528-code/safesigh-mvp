'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Globe, Scale, ShieldCheck, X } from 'lucide-react';
import type { UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';

export type LegalModalTab = 'disclaimer' | 'privacy';

export interface LegalModalProps {
  isOpen: boolean;
  initialTab: LegalModalTab;
  uiLang: UiLang;
  onClose: () => void;
}

interface LegalModalDialogProps {
  initialTab: LegalModalTab;
  uiLang: UiLang;
  onClose: () => void;
}

function LegalModalDialog({
  initialTab,
  uiLang,
  onClose,
}: LegalModalDialogProps) {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<LegalModalTab>(initialTab);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copy = I18N[uiLang].legalModal;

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
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        {/* 상단 헤더 + 탭 바 */}
        <div className="shrink-0 border-b border-slate-100 bg-white px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-indigo-300">
                {activeTab === 'disclaimer' ? (
                  <Scale className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <h2
                  id={titleId}
                  className="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  {copy.title}
                </h2>
                <p className="text-xs text-slate-500">{copy.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label={copy.tablistLabel}
            className="mt-4 grid grid-cols-1 gap-1 rounded-2xl bg-slate-100 p-1 sm:grid-cols-2"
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
                  className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 sm:text-[13px] ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 스크롤 가능한 본문 */}
        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={activeTabId}
          className="flex-1 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-slate-700 sm:px-6"
        >
          {activeTab === 'disclaimer' ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {copy.disclaimerHeading}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {copy.disclaimerIntro}
                </p>
              </div>

              {copy.disclaimerSections.map((section) => (
                <section
                  key={section.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <h4 className="text-sm font-bold text-slate-900">
                    {section.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {copy.privacyHeading}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {copy.privacyIntro}
                </p>
              </div>

              {copy.privacySectionsTop.map((section) => (
                <section
                  key={section.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <h4 className="text-sm font-bold text-slate-900">
                    {section.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {section.body}
                  </p>
                </section>
              ))}

              <section className="rounded-2xl border border-indigo-200/70 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  <h4 className="text-sm font-bold text-slate-900">
                    {copy.crossBorderTitle}
                  </h4>
                </div>
                <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  {copy.crossBorderRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-[155px_1fr] sm:gap-4"
                    >
                      <dt className="text-xs font-bold text-slate-700">
                        {row.label}
                      </dt>
                      <dd className="text-xs leading-relaxed text-slate-600">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  {copy.waitlistSectionTitle}{' '}
                  <span className="font-normal text-slate-500">
                    {copy.waitlistSectionTag}
                  </span>
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {copy.waitlistSectionBody}
                </p>
              </section>
            </div>
          )}
        </div>

        {/* 하단 닫기 버튼 */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            {copy.confirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LegalModal({
  isOpen,
  initialTab,
  uiLang,
  onClose,
}: LegalModalProps) {
  if (!isOpen) return null;
  return (
    <LegalModalDialog
      key={`${initialTab}-${uiLang}`}
      initialTab={initialTab}
      uiLang={uiLang}
      onClose={onClose}
    />
  );
}
