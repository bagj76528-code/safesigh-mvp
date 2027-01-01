'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Check, Eraser, ShieldCheck, X } from 'lucide-react';
import { getCopy } from '@/lib/i18n';
import {
  maskCustomTerms,
  redactPii,
  type PiiType,
} from '@/lib/redactPii';
import type { UiLang } from '@/types/contract';

const PII_ORDER: readonly PiiType[] = [
  'rrn',
  'phone',
  'email',
  'bank',
  'bizNo',
  'partyName',
  'address',
  'passport',
];

export interface PreSendMaskPreviewModalProps {
  lang?: UiLang;
  isOpen: boolean;
  rawText: string;
  isSubmitting: boolean;
  onConfirmSend: (finalMaskedText: string) => void;
  onClose: () => void;
}

interface PreSendMaskPreviewInnerProps {
  lang: UiLang;
  rawText: string;
  isSubmitting: boolean;
  onConfirmSend: (finalMaskedText: string) => void;
  onClose: () => void;
}

function PreSendMaskPreviewContent({
  lang,
  rawText,
  isSubmitting,
  onConfirmSend,
  onClose,
}: PreSendMaskPreviewInnerProps) {
  const isEn = lang === 'en';
  const piiLabels = getCopy(lang).inputCard.piiLabels;
  const titleId = useId();
  const editorId = useId();
  const customTermsId = useId();

  const initialRedaction = useMemo(() => redactPii(rawText), [rawText]);
  const [editableText, setEditableText] = useState(
    initialRedaction.sanitizedText,
  );
  const [customTermsInput, setCustomTermsInput] = useState('');
  const [customMaskNotice, setCustomMaskNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const detectedBadges = PII_ORDER.filter(
    (key) => initialRedaction.counts[key] > 0,
  ).map((key) =>
    isEn
      ? `${piiLabels[key]} ${initialRedaction.counts[key]}`
      : `${piiLabels[key]} ${initialRedaction.counts[key]}건`,
  );

  const handleApplyCustomMask = () => {
    const trimmed = customTermsInput.trim();
    if (!trimmed) {
      setCustomMaskNotice(
        isEn
          ? 'Enter names, companies, or addresses separated by commas or new lines.'
          : '가릴 이름·상호·주소를 쉼표나 줄바꿈으로 입력해 주세요.',
      );
      return;
    }

    const { maskedText, replacedCount } = maskCustomTerms(
      editableText,
      trimmed,
    );
    if (replacedCount === 0) {
      setCustomMaskNotice(
        isEn
          ? 'No matching terms were found in the text.'
          : '입력하신 단어와 일치하는 문구를 본문에서 찾지 못했습니다.',
      );
      return;
    }

    setEditableText(maskedText);
    setCustomTermsInput('');
    setCustomMaskNotice(
      isEn
        ? `Replaced ${replacedCount} match(es) with [Masked].`
        : `입력하신 제3자·식별 정보 ${replacedCount}건을 [직접 가림]으로 바꿨습니다.`,
    );
  };

  const canConfirm = editableText.trim().length > 0 && !isSubmitting;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn
                  ? 'Pre-send privacy masking check (Required)'
                  : '전송 전 개인정보 가림 확인 (1단계 필수 점검)'}
              </span>
            </div>
            <h3
              id={titleId}
              className="mt-1 text-base font-bold tracking-tight text-slate-900"
            >
              {isEn
                ? 'Only the edited text below is sent for AI analysis'
                : '아래 편집된 텍스트만 AI 분석에 전송됩니다'}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              {isEn
                ? 'Please remove or bulk-mask any remaining names, business names, IDs, or addresses for yourself and third parties before sending.'
                : '자동 가림이 놓친 본인 및 제3자(대표자·사업주·임대인·중개인)의 실명, 상호, 사업자번호, 상세주소를 직접 지우거나 일괄 가림으로 바꾼 뒤 전송해 주세요.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={isEn ? 'Close masking preview' : '가림 미리보기 창 닫기'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* 1차 자동 가림 요약 */}
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
            <p className="text-xs font-semibold text-slate-800">
              {initialRedaction.totalCount > 0
                ? isEn
                  ? `Auto-masking replaced ${initialRedaction.totalCount} item(s)`
                  : `1차 브라우저 자동 가림 완료 (총 ${initialRedaction.totalCount}건 치환)`
                : isEn
                  ? 'No structured PII patterns detected automatically'
                  : '1차 브라우저 자동 가림에서 감지된 정형 패턴 없음'}
            </p>
            {detectedBadges.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detectedBadges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1E3A5F] ring-1 ring-slate-200"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">
                {isEn
                  ? 'Names, company names, and street addresses may not be auto-detected—please inspect the text below.'
                  : '정형 패턴 외의 실명·상호·상세주소는 자동 감지되지 않을 수 있으니 아래 본문을 꼭 확인해 주세요.'}
              </p>
            )}
          </div>

          {/* 제3자·상대방 정보 일괄 가림 도우미 */}
          <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3.5">
            <label
              htmlFor={customTermsId}
              className="block text-xs font-semibold text-amber-950"
            >
              {isEn
                ? 'Bulk-mask third-party names, companies, or addresses'
                : '상대방(제3자) 이름·상호·주소 한 번에 가리기'}
            </label>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {isEn
                ? 'Enter names, companies, building names, or unit numbers separated by commas to mask every occurrence.'
                : '대표자명, 사업주, 임대인, 건물명, 호실 등을 쉼표(,)로 구분해 넣으면 본문 전체에서 일괄 치환합니다.'}
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id={customTermsId}
                type="text"
                value={customTermsInput}
                onChange={(e) => {
                  setCustomTermsInput(e.target.value);
                  setCustomMaskNotice(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyCustomMask();
                  }
                }}
                placeholder={
                  isEn
                    ? 'e.g. Jane Doe, Acme Cafe, 123 Teheran-ro'
                    : '예: 홍길동, 주식회사 ○○, 강남구 역삼동 123-4'
                }
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1E3A5F] focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCustomMask}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Mask All' : '일괄 가리기'}</span>
              </button>
            </div>
            {customMaskNotice ? (
              <p
                role="status"
                className="mt-1.5 text-[11px] font-medium text-[#1E3A5F]"
              >
                {customMaskNotice}
              </p>
            ) : null}
          </div>

          {/* 직접 편집 가능한 최종 전송 텍스트 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={editorId}
                className="text-xs font-semibold text-slate-900"
              >
                {isEn
                  ? 'Final text to send (edit or delete freely)'
                  : '최종 전송 본문 (직접 지우거나 수정 가능)'}
              </label>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {editableText.length.toLocaleString(isEn ? 'en-US' : 'ko-KR')}
                {isEn ? ' chars' : '자'}
              </span>
            </div>
            <textarea
              id={editorId}
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              rows={10}
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-xs leading-relaxed text-slate-900 focus-visible:border-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]/15 sm:text-[13px]"
            />
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >
            {isEn ? 'Cancel' : '취소하고 돌아가기'}
          </button>

          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => onConfirmSend(editableText.trim())}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 sm:w-auto"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isEn ? 'Confirm Masking & Check' : '가림 확인 완료 · 분석 요청하기'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function PreSendMaskPreviewModal({
  lang = 'ko',
  isOpen,
  rawText,
  isSubmitting,
  onConfirmSend,
  onClose,
}: PreSendMaskPreviewModalProps) {
  if (!isOpen) return null;

  return (
    <PreSendMaskPreviewContent
      key={`${lang}:${rawText}`}
      lang={lang}
      rawText={rawText}
      isSubmitting={isSubmitting}
      onConfirmSend={onConfirmSend}
      onClose={onClose}
    />
  );
}
