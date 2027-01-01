'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { Check, ChevronDown, Info } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { withLangHref } from '@/lib/langStore';
import type { UiLang } from '@/types/contract';

export interface ConsentSectionProps {
  lang?: UiLang;
  isPrivacyAgreed: boolean;
  onPrivacyAgreedChange: (next: boolean) => void;
  isCrossBorderAgreed: boolean;
  onCrossBorderAgreedChange: (next: boolean) => void;
  onOpenPrivacyModal?: () => void;
  disabled?: boolean;
  size?: 'default' | 'large';
}

const CROSS_BORDER_TABLE_ROWS_KO = [
  {
    label: '① 이전되는 개인정보 항목',
    value:
      '이용자가 입력·업로드한 계약서 텍스트, 사진, PDF에 포함된 정보 (가림 처리되지 않은 본인 및 제3자 개인정보 포함)',
  },
  {
    label: '② 이전되는 국가·시기·방법',
    value: `${BRAND.crossBorderCountry} / 분석 요청 시 암호화 통신(HTTPS)을 통해 실시간 API 전송`,
  },
  {
    label: '③ 이전받는 자 및 연락처',
    value: BRAND.googlePrivacyContact,
  },
  {
    label: '④ 이용 목적 및 보유·이용 기간',
    value: BRAND.crossBorderRetention,
  },
  {
    label: '⑤ 거부 방법·절차 및 거부 효과',
    value:
      '본 체크박스를 선택하지 않음으로써 거부할 수 있으며, 거부 시 실제 계약서 AI 분석 이용이 제한됩니다(모의 계약서 체험은 가능).',
  },
] as const;

const CROSS_BORDER_TABLE_ROWS_EN = [
  {
    label: '1. Data Transferred',
    value:
      'Contract text, photos, or PDFs submitted by the user (including any unmasked personal data of the user or third parties).',
  },
  {
    label: '2. Destination, Timing & Method',
    value: `${BRAND.crossBorderCountryEn} / transmitted in real time over encrypted HTTPS API when you run a check.`,
  },
  {
    label: '3. Recipient & Contact',
    value: BRAND.googlePrivacyContactEn,
  },
  {
    label: '4. Purpose & Retention Period',
    value: BRAND.crossBorderRetentionEn,
  },
  {
    label: '5. How to Refuse & Effect',
    value:
      'Leave this checkbox unchecked to refuse. Personal contract AI checks will be unavailable, though mock contracts remain usable.',
  },
] as const;

export function ConsentSection({
  lang = 'ko',
  isPrivacyAgreed,
  onPrivacyAgreedChange,
  isCrossBorderAgreed,
  onCrossBorderAgreedChange,
  onOpenPrivacyModal,
  disabled = false,
  size = 'default',
}: ConsentSectionProps) {
  const isEn = lang === 'en';
  const crossBorderRows = isEn
    ? CROSS_BORDER_TABLE_ROWS_EN
    : CROSS_BORDER_TABLE_ROWS_KO;
  const baseId = useId();
  const [showCrossBorderTable, setShowCrossBorderTable] = useState(
    size === 'default',
  );
  const isLarge = size === 'large';

  const privacyLabelId = `${baseId}-privacy-label`;
  const crossBorderLabelId = `${baseId}-cross-border-label`;

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      {/* 1. [필수] 개인정보 수집·이용 동의 */}
      <div
        className={`rounded-xl border border-slate-200 bg-white ${
          isLarge ? 'p-4' : 'p-3.5'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={isPrivacyAgreed}
            aria-labelledby={privacyLabelId}
            disabled={disabled}
            onClick={() => onPrivacyAgreedChange(!isPrivacyAgreed)}
            className={`mt-0.5 flex shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50 ${
              isLarge ? 'h-10 w-10 -m-1.5' : 'h-9 w-9 -m-2'
            }`}
          >
            <span
              className={`flex items-center justify-center rounded-[4px] border transition-colors ${
                isLarge ? 'h-6 w-6' : 'h-4 w-4'
              } ${
                isPrivacyAgreed
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {isPrivacyAgreed ? (
                <Check
                  className={isLarge ? 'h-4 w-4' : 'h-3 w-3'}
                  aria-hidden="true"
                />
              ) : null}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <p
              id={privacyLabelId}
              onClick={() => {
                if (!disabled) onPrivacyAgreedChange(!isPrivacyAgreed);
              }}
              className={`cursor-pointer select-none font-semibold text-slate-900 ${
                isLarge ? 'text-[17px] leading-snug' : 'text-xs leading-relaxed'
              }`}
            >
              {isEn
                ? '[Required] Consent to Personal Data Collection & Use'
                : '[필수] 개인정보 수집·이용 동의'}
            </p>
            <ul
              className={`mt-1.5 space-y-1 text-slate-600 ${
                isLarge
                  ? 'text-[15px] leading-relaxed'
                  : 'text-[11px] leading-relaxed'
              }`}
            >
              <li>
                <strong className="font-medium text-slate-800">
                  {isEn ? 'Items:' : '수집 항목:'}
                </strong>{' '}
                {isEn
                  ? 'Contract text, photo, or PDF content you submit'
                  : '계약서 텍스트·사진·PDF 내 입력 정보'}
              </li>
              <li>
                <strong className="font-medium text-slate-800">
                  {isEn ? 'Purpose:' : '이용 목적:'}
                </strong>{' '}
                {isEn
                  ? 'Generate plain-language explanations and question drafts'
                  : 'AI 계약서 조항 해설 및 확인 질문 초안 생성'}
              </li>
              <li>
                <strong className="font-medium text-slate-800">
                  {isEn ? 'Retention:' : '보유·이용 기간:'}
                </strong>{' '}
                {isEn
                  ? 'Never stored on Playn servers/DB; discarded immediately after response'
                  : '자체 서버·DB에 저장하지 않으며 분석 응답 완료 즉시 파기'}
              </li>
              <li>
                <strong className="font-medium text-slate-800">
                  {isEn ? 'Right to refuse:' : '거부권 및 불이익:'}
                </strong>{' '}
                {isEn
                  ? 'You may refuse, though personal contract checks will be restricted.'
                  : '동의를 거부할 수 있으나, 거부 시 실제 계약서 분석 이용이 제한됩니다.'}
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 2. [필수] 개인정보 국외이전 동의 + 법정 5개 항목 표 */}
      <div
        className={`rounded-xl border border-slate-200 bg-white ${
          isLarge ? 'p-4' : 'p-3.5'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={isCrossBorderAgreed}
            aria-labelledby={crossBorderLabelId}
            disabled={disabled}
            onClick={() => onCrossBorderAgreedChange(!isCrossBorderAgreed)}
            className={`mt-0.5 flex shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50 ${
              isLarge ? 'h-10 w-10 -m-1.5' : 'h-9 w-9 -m-2'
            }`}
          >
            <span
              className={`flex items-center justify-center rounded-[4px] border transition-colors ${
                isLarge ? 'h-6 w-6' : 'h-4 w-4'
              } ${
                isCrossBorderAgreed
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {isCrossBorderAgreed ? (
                <Check
                  className={isLarge ? 'h-4 w-4' : 'h-3 w-3'}
                  aria-hidden="true"
                />
              ) : null}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                id={crossBorderLabelId}
                onClick={() => {
                  if (!disabled)
                    onCrossBorderAgreedChange(!isCrossBorderAgreed);
                }}
                className={`cursor-pointer select-none font-semibold text-slate-900 ${
                  isLarge
                    ? 'text-[17px] leading-snug'
                    : 'text-xs leading-relaxed'
                }`}
              >
                {isEn
                  ? '[Required] Cross-Border Transfer Consent (Google LLC)'
                  : '[필수] 개인정보 국외이전 동의 (Google LLC)'}
              </p>

              <button
                type="button"
                aria-expanded={showCrossBorderTable}
                onClick={() => setShowCrossBorderTable((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-[#1E3A5F] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${
                  isLarge ? 'text-[14px]' : 'text-[11px]'
                }`}
              >
                <span>
                  {showCrossBorderTable
                    ? isEn
                      ? 'Hide disclosures'
                      : '고지 항목 접기'
                    : isEn
                      ? 'View 5 disclosures'
                      : '법정 5개 항목 보기'}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showCrossBorderTable ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <p
              className={`mt-1 text-slate-500 ${
                isLarge ? 'text-[14px]' : 'text-[11px]'
              }`}
            >
              {isEn
                ? 'Statutory notice under South Korea PIPA Art. 28-8(1)(1) & (2)'
                : '개인정보 보호법 제28조의8 제1항 제1호 및 제2항에 따른 법정 고지'}
            </p>

            {showCrossBorderTable ? (
              <div className="mt-2.5 overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC]">
                <dl className="divide-y divide-slate-200">
                  {crossBorderRows.map((row) => (
                    <div
                      key={row.label}
                      className={`grid grid-cols-1 gap-0.5 px-3 py-2 ${
                        isLarge ? 'text-[14px]' : 'text-[11px]'
                      }`}
                    >
                      <dt className="font-semibold text-slate-800">
                        {row.label}
                      </dt>
                      <dd className="leading-relaxed text-slate-600">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* 3. 동의 체크박스와 분리된 [안내] 블록 */}
      <div
        role="note"
        aria-label={isEn ? 'Privacy masking and usage notice' : '개인정보 가림 및 이용 안내'}
        className={`rounded-xl border border-amber-200/80 bg-amber-50/60 ${
          isLarge ? 'p-4 text-[15px]' : 'p-3.5 text-[11px]'
        } leading-relaxed text-slate-700`}
      >
        <div className="flex items-center gap-1.5 font-semibold text-amber-900">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {isEn
              ? '[Notice] Pre-send checks & restrictions'
              : '[안내] 전송 전 확인 및 이용 제한 사항'}
          </span>
        </div>
        <ul className="mt-2 space-y-1.5">
          <li>
            ·{' '}
            {isEn
              ? 'Auto-masking replaces common ID, phone, email, and bank account patterns, but may miss some details.'
              : '자동 가림은 주민번호·연락처·이메일·계좌번호 등을 가려주지만 일부 개인정보를 놓칠 수 있습니다.'}
          </li>
          <li>
            ·{' '}
            {isEn ? (
              <>
                In the pre-send preview, please remove remaining details and{' '}
                <strong className="font-semibold text-slate-900">
                  third-party personal data (employers, landlords, agents)
                </strong>
                .
              </>
            ) : (
              <>
                전송 전 미리보기에서 남아 있는 정보와{' '}
                <strong className="font-semibold text-slate-900">
                  제3자(대표자·사업주·임대인·중개인 등)의 개인정보
                </strong>
                를 반드시 직접 확인해 지워 주세요.
              </>
            )}
          </li>
          <li>
            ·{' '}
            <strong className="font-semibold text-slate-900">
              {isEn
                ? BRAND.photoPdfMaskingNoticeEn
                : `${BRAND.photoPdfMaskingNotice}.`}
            </strong>
          </li>
          <li>· {isEn ? BRAND.under14NoticeEn : BRAND.under14Notice}</li>
        </ul>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-amber-200/70 pt-2">
          <Link
            href={withLangHref('/privacy', lang)}
            className="font-semibold text-[#1E3A5F] underline underline-offset-2 hover:text-slate-900"
          >
            {isEn ? 'Full Privacy Policy' : '개인정보 처리방침 전문 보기'}
          </Link>
          {onOpenPrivacyModal ? (
            <>
              <span aria-hidden="true" className="text-amber-300">
                ·
              </span>
              <button
                type="button"
                onClick={onOpenPrivacyModal}
                className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
              >
                {isEn ? 'Disclaimer & Notice Summary' : '면책·국외이전 요약 팝업'}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
