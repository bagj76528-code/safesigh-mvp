'use client';

import { useRef, type KeyboardEvent } from 'react';
import { Briefcase, FileText, Home, Laptop, type LucideIcon } from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';
import { I18N } from '@/lib/i18n';

interface CategoryItem {
  value: ContractCategory;
  icon: LucideIcon;
}

const CATEGORY_ITEMS: readonly CategoryItem[] = [
  { value: 'LABOR', icon: Briefcase },
  { value: 'LEASE', icon: Home },
  { value: 'FREELANCE', icon: Laptop },
  { value: 'GENERAL', icon: FileText },
];

export function getCategoryTabId(category: ContractCategory): string {
  return `safesign-category-tab-${category.toLowerCase()}`;
}

export interface CategoryTabsProps {
  selected: ContractCategory;
  uiLang: UiLang;
  onChange: (category: ContractCategory) => void;
  panelId: string;
  disabled?: boolean;
}

export function CategoryTabs({
  selected,
  uiLang,
  onChange,
  panelId,
  disabled = false,
}: CategoryTabsProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copy = I18N[uiLang].inputCard;

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (disabled) return;

    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % CATEGORY_ITEMS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + CATEGORY_ITEMS.length) % CATEGORY_ITEMS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = CATEGORY_ITEMS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextItem = CATEGORY_ITEMS[nextIndex];
      if (nextItem) {
        onChange(nextItem.value);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div>
      <p className="mb-2.5 text-xs font-semibold tracking-tight text-slate-500">
        {copy.categoryHeading}
      </p>
      <div
        role="tablist"
        aria-label={copy.categoryListLabel}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {CATEGORY_ITEMS.map((item, index) => {
          const Icon = item.icon;
          const isSelected = selected === item.value;

          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={getCategoryTabId(item.value)}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(item.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isSelected ? 'text-indigo-300' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">
                {copy.categories[item.value]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
