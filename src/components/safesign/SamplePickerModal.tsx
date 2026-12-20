'use client';

import { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';

export type SampleKey = 'labor' | 'lease' | 'freelance' | 'terms';

export interface SampleContractOption {
  key: SampleKey;
  category: ContractCategory;
  code: string;
  labelKo: string;
  labelEn: string;
  descriptionKo: string;
  descriptionEn: string;
  text: string;
  textEn: string;
}

export const SAMPLE_CONTRACTS: readonly SampleContractOption[] = [
  {
    key: 'labor',
    category: 'LABOR',
    code: '01',
    labelKo: '근로·알바',
    labelEn: 'Employment / Part-Time',
    descriptionKo: '수습 70% 감액 · 포괄임금 · 6개월 퇴사 위약금',
    descriptionEn:
      'Unpaid overtime · illegal wage deductions · withheld final pay · 2-yr worldwide non-compete',
    text: `제1조(수습 및 임금) 수습 기간 3개월 동안은 최저임금의 70%만 지급하며, 사측 판단에 따라 수습 기간을 연장할 수 있다.
제2조(포괄임금 및 연장근로) 월 급여에는 모든 연장·야간·휴일근로 수당이 포함된 것으로 간주하며, 별도의 추가 수당을 청구할 수 없다.
제3조(중도 퇴사 위약금) 근로자가 입사 후 6개월 이내에 자진 퇴사할 경우, 교육비 명목으로 100만 원을 회사에 배상해야 한다.`,
    textEn: `PART-TIME EMPLOYMENT AGREEMENT

1. Compensation & Overtime: Employee shall be paid $15.00 per hour. Employee agrees to work additional hours beyond 40 hours per week as required by business needs without additional overtime pay, as such hours are deemed included in the base hourly rate.
2. Deductions: Employer reserves the right to deduct the full amount of any cash register shortages, customer walkouts, or damaged equipment directly from Employee's wages without prior written consent.
3. At-Will & Final Pay: Employer may terminate this Agreement immediately without notice. If Employee resigns without giving 30 days' advance notice, Employer may withhold Employee's final paycheck as liquidated damages.
4. Non-Compete: For a period of two (2) years following termination for any reason, Employee shall not work for or assist any competing retail or food service business worldwide.`,
  },
  {
    key: 'lease',
    category: 'LEASE',
    code: '02',
    labelKo: '원룸·전세',
    labelEn: 'Residential Lease',
    descriptionKo: '보증금 반환 지연 · 생활 흔적 전액 공제 · 중도 해지 위약금',
    descriptionEn:
      'Indefinite deposit hold · tenant pays structural repairs · no-notice entry · 100% remaining rent penalty',
    text: `제1조(보증금 반환) 임대인은 임차인의 퇴실 후 새로운 세입자가 구해진 시점에 보증금을 반환한다.
제2조(원상복구) 퇴실 시 도배, 장판, 벽지 변색 등 모든 생활 흔적에 대한 수리비는 임차인이 전액 부담하며 보증금에서 공제한다.
제3조(중도 해지) 임차인이 계약 기간 중 퇴실할 경우, 잔여 기간의 월세 전액과 중개수수료를 위약금으로 지급한다.`,
    textEn: `RESIDENTIAL LEASE AGREEMENT

1. Security Deposit: Tenant shall pay a security deposit of $2,400. Landlord may retain the security deposit indefinitely upon lease termination and is only obligated to return any remaining balance after a new replacement tenant signs a lease and moves in.
2. Repairs & Maintenance: Tenant accepts the premises "as-is" and shall be solely responsible at Tenant's own expense for all repairs, including structural defects, plumbing, HVAC, and major appliances, regardless of cause or normal wear and tear.
3. Right of Entry: Landlord or Landlord's agents may enter the premises at any time, day or night, without prior notice to Tenant for inspections, repairs, or showing the unit to prospective buyers.
4. Early Termination: If Tenant terminates this lease early for any reason, Tenant must immediately pay 100% of all remaining rent for the entire lease term plus a $1,500 administrative penalty, with no obligation on Landlord to mitigate damages.`,
  },
  {
    key: 'freelance',
    category: 'FREELANCE',
    code: '03',
    labelKo: '프리랜서·용역',
    labelEn: 'Freelance / Service',
    descriptionKo: '무제한 수정 · 60영업일 지연 지급 · 저작권 즉시 귀속 및 경업금지',
    descriptionEn:
      'Unlimited revisions · Net-90 pay-when-paid · IP transfer before payment · unlimited personal liability',
    text: `제1조(수정 범위) 을은 갑이 최종 결과물에 완전히 만족할 때까지 추가 비용 없이 무제한으로 수정 작업을 제공한다.
제2조(대금 지급) 용역 대금은 갑의 최종 서면 검수 완료 후 60영업일 이내에 지급하며, 갑의 주관적 기준에 미달할 경우 대금을 삭감하거나 보류할 수 있다.
제3조(지식재산권 및 경업금지) 작업물의 모든 저작권은 대금 지급 여부와 관계없이 생성 즉시 갑에게 귀속되며, 을은 계약 종료 후 2년간 동종 업계와 거래할 수 없다.`,
    textEn: `INDEPENDENT CONTRACTOR & SERVICE AGREEMENT

1. Scope & Revisions: Contractor shall deliver the requested design and development work for a flat fee of $3,000. Contractor agrees to provide unlimited revisions at no additional cost until Client is 100% satisfied, even if the project scope changes.
2. Payment Terms: Invoices shall be paid on a Net-90 basis, strictly contingent upon Client receiving full payment from Client's end-customer ("pay-when-paid").
3. Intellectual Property: All work product, drafts, source files, and pre-existing tools used by Contractor shall automatically become the exclusive property of Client upon creation, regardless of whether Client has paid the invoice in full.
4. Indemnification & Cancellation: Client may cancel this Agreement at any time for convenience with zero kill fee or payment for work already completed. Contractor shall fully indemnify Client against any and all third-party claims with unlimited personal liability.`,
  },
  {
    key: 'terms',
    category: 'GENERAL',
    code: '04',
    labelKo: '일반약관',
    labelEn: 'Terms & NDA',
    descriptionKo: '무료체험 자동결제·환불불가 · 일방적 약관 변경 · 전면 면책',
    descriptionEn:
      '60-day certified mail cancel · perpetual AI training & resale license · $0 liability cap · forced arbitration',
    text: `제1조(자동 갱신 및 해지) 무료 체험 종료 24시간 전까지 서면으로 해지하지 않으면 1년 유료 플랜으로 자동 결제되며, 결제 후에는 어떠한 사유로도 환불이 불가하다.
제2조(약관의 일방적 변경) 회사는 사전 고지 없이 서비스 내용과 요금을 변경할 수 있으며, 변경 후 서비스를 계속 이용하면 동의한 것으로 간주한다.
제3조(면책) 서비스 장애나 데이터 유실로 인해 이용자에게 손해가 발생하더라도 회사는 일체의 배상 책임을 지지 않는다.`,
    textEn: `TERMS OF SERVICE & MUTUAL NDA

1. Auto-Renewal & Price Changes: This subscription automatically renews annually at the then-current rate. Provider may increase fees at any time without notice. To avoid renewal, User must submit a cancellation request via certified mail at least 60 days prior to the renewal date.
2. User Content License: By uploading any files, data, or content to the platform, User grants Provider a perpetual, irrevocable, royalty-free, worldwide license to use, modify, train AI models on, and sell such content to third parties.
3. Limitation of Liability: In no event shall Provider be liable for any direct, indirect, or consequential damages, including data loss or security breaches. Provider's total aggregate liability is strictly capped at $0.
4. Unilateral Modification & Arbitration: Provider may modify these Terms at any time without notifying User. Any dispute shall be resolved exclusively through binding arbitration in Provider's chosen jurisdiction, and User waives all rights to participate in a class action.`,
  },
] as const;

export function getSampleText(
  sample: SampleContractOption,
  uiLang: UiLang,
): string {
  return uiLang === 'en' ? sample.textEn : sample.text;
}

export function findSampleByKey(
  rawKey: string | null,
): SampleContractOption | null {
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

  const selectedSample = getSampleByKey(selectedKey);
  const sampleText = getSampleText(selectedSample, uiLang);

  const handleSelectCategory = (sample: SampleContractOption) => {
    setSelectedKey(sample.key);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[1px]"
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
        className="relative flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white"
      >
        {/* 모달 헤더 */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4">
          <div>
            <h3
              id={titleId}
              className="text-base font-semibold tracking-tight text-zinc-900"
            >
              {isEn ? 'Sample Contract Sandbox' : '샘플 계약서 체험'}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {isEn
                ? 'Isolated from your main editor input. Review the draft and click Analyze.'
                : '실제 입력창과 분리된 전용 체험 창입니다. 내용을 확인한 뒤 분석을 실행해 보세요.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close sample modal' : '샘플 체험 창 닫기'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 본문: 4종 카테고리 탭 + 전용 미리보기 박스 */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div
            role="tablist"
            aria-label={
              isEn ? 'Sample contract categories' : '샘플 계약서 유형 선택'
            }
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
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
                  className={`h-9 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                    isSelected
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  {isEn ? sample.labelEn : sample.labelKo}
                </button>
              );
            })}
          </div>

          <div
            id={previewPanelId}
            role="tabpanel"
            className="overflow-hidden rounded-md border border-zinc-200 bg-zinc-50/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-100/80 px-3.5 py-2 text-[11px]">
              <span className="font-medium text-zinc-700">
                {isEn
                  ? 'Sample Draft (Isolated from main editor)'
                  : '체험용 샘플 계약서 (실제 입력창과 분리됨)'}
              </span>
              <span className="font-mono text-zinc-500">
                {selectedSample.code} ·{' '}
                {isEn ? selectedSample.labelEn : selectedSample.labelKo}
              </span>
            </div>

            <div className="space-y-2.5 p-3.5">
              <p className="text-xs text-zinc-500">
                {isEn
                  ? selectedSample.descriptionEn
                  : selectedSample.descriptionKo}
              </p>
              <div
                aria-readonly="true"
                className="max-h-56 overflow-y-auto rounded-md border border-zinc-200 bg-white p-3.5 text-xs leading-relaxed whitespace-pre-line text-zinc-800 sm:text-[13px]"
              >
                {sampleText}
              </div>
            </div>
          </div>
        </div>

        {/* 하단 액션 바 */}
        <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-full items-center justify-center rounded-md border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:w-auto"
          >
            {isEn ? 'Close' : '닫기'}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onAnalyzeSample(sampleText, selectedSample)}
            className="inline-flex h-9 w-full items-center justify-center rounded-md bg-zinc-900 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {isEn ? 'Analyze This Sample' : '이 샘플로 분석하기'}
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
