'use client';

import { useRef, type KeyboardEvent } from 'react';
import {
  Briefcase,
  FileText,
  Home,
  Laptop,
  type LucideIcon,
} from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';
import { getCopy } from '@/lib/i18n';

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
  return `playn-category-tab-${category.toLowerCase()}`;
}

export interface CategoryTabsProps {
  lang?: UiLang;
  selected: ContractCategory;
  onChange: (category: ContractCategory) => void;
  panelId: string;
  disabled?: boolean;
}

export function CategoryTabs({
  lang = 'ko',
  selected,
  onChange,
  panelId,
  disabled = false,
}: CategoryTabsProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copy = getCopy(lang).inputCard;

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (disabled) return;

    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % CATEGORY_ITEMS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex =
        (currentIndex - 1 + CATEGORY_ITEMS.length) % CATEGORY_ITEMS.length;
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
    <div
      role="tablist"
      aria-label={copy.categoryListLabel}
      className="grid grid-cols-2 gap-1.5"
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
            className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
              isSelected
                ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F8FAFC] hover:text-slate-900'
            }`}
          >
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${
                isSelected ? 'text-white/80' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{copy.categories[item.value]}</span>
          </button>
        );
      })}
    </div>
  );
}
