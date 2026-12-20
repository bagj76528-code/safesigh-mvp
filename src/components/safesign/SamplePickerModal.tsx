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
    text: `표준 단시간 근로계약서

제1조 (근로장소 및 업무내용) 근무장소는 본점 매장으로 하며, 담당 업무는 고객 응대 및 매장 관리로 한다.
제2조 (근로시간 및 휴게) 주 5일, 1일 6시간 근무하며, 4시간 근무 시 30분의 휴게시간을 근로시간 도중에 부여한다.
제3조 (급여 지급) 시급은 11,000원으로 하며, 매월 말일 마감하여 익월 5일 근로자 명의 계좌로 지급한다. 단, 매장 정산 지연 시 지급일이 최대 10일까지 연기될 수 있다.
제4조 (연장근로 및 손해 공제) 매장 사정에 따른 연장·야간근로는 기본 시급에 포함된 것으로 보아 별도 수당을 지급하지 않으며, 포스기 시재 부족이나 기물 파손 발생 시 사전 동의 없이 급여에서 전액 공제한다.
제5조 (퇴직 및 경업금지) 근로자가 퇴사 30일 전 통보 없이 퇴직할 경우 마지막 달 급여를 위약금으로 몰수하며, 퇴사 후 2년간 동종 업종 매장 취업을 금지한다.`,
    textEn: `PART-TIME EMPLOYMENT AGREEMENT

1. Position & Schedule: Employee is hired as a Store Associate working 25 hours per week, with a 30-minute unpaid meal break provided for any shift exceeding 5 hours.
2. Base Compensation: Employee shall be paid $16.00 per hour, issued bi-weekly via direct deposit on the 1st and 15th of each month.
3. Schedule Changes: Employer may adjust weekly shift schedules with 24 hours' notice based on store traffic, and Employee is expected to arrange their own shift coverage if unavailable.
4. Overtime & Wage Deductions: Any hours worked beyond 40 hours per week are deemed included in the base hourly rate without overtime pay. Employer may deduct register shortages or damaged equipment directly from Employee's wages without written consent.
5. Final Pay & Non-Compete: If Employee resigns without 30 days' advance notice, Employer may withhold the final paycheck as liquidated damages. Employee shall not work for any competing retail or food service business worldwide for two (2) years after termination.`,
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
    text: `부동산(원룸) 임대차 계약서

제1조 (임대차 기간) 임대차 기간은 2026년 3월 1일부터 2027년 2월 28일까지(1년)로 한다.
제2조 (보증금 및 월세) 보증금은 1,000만 원, 월세는 매월 25일 55만 원을 임대인 지정 계좌로 이체한다.
제3조 (중도 퇴실) 임차인이 계약 기간 만료 전 퇴실할 경우, 퇴실 1개월 전에 임대인에게 통보하여야 하며 다음 세입자 입주 시까지 발생하는 중개수수료를 부담한다.
제4조 (수선 및 원상복구) 입주 후 발생하는 보일러, 에어컨, 누수 등 모든 시설물의 고장 및 노후로 인한 수리 비용은 원인 불문하고 임차인이 전액 부담한다.
제5조 (임대인의 출입) 임대인은 시설 점검 및 다음 세입자 안내를 위해 임차인의 사전 동의나 연락 없이도 언제든지 해당 호실에 임의로 출입할 수 있다.`,
    textEn: `RESIDENTIAL LEASE AGREEMENT

1. Lease Term: The term of this Lease shall begin on March 1, 2026 and end on February 28, 2027 (12 months).
2. Rent & Security Deposit: Monthly rent is $1,800, due on the 1st of each month. Tenant shall pay a refundable security deposit of $1,800 upon signing.
3. Early Termination Notice: If Tenant vacates before the lease term expires, Tenant must provide 30 days' written notice and cover reasonable re-letting advertising costs until a replacement tenant is found.
4. Repairs & Maintenance: Tenant accepts the unit "as-is" and is solely responsible at Tenant's own expense for all repairs, including structural defects, plumbing, HVAC, and major appliances, regardless of cause or normal wear and tear.
5. Right of Entry: Landlord or Landlord's agents may enter the premises at any time, day or night, without prior notice or consent from Tenant for inspections, repairs, or property showings.`,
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
    text: `프리랜서 디자인·개발 용역 계약서

제1조 (용역의 목적 및 기간) 을은 갑이 요청한 웹사이트 리뉴얼 디자인 및 퍼블리싱을 2026년 5월 1일부터 6월 30일까지 완료하여 납품한다.
제2조 (용역 대금) 총 용역 대금은 300만 원(부가세 별도)으로 하며, 계약 체결 시 착수금 30%를 선지급한다.
제3조 (검수 및 수정) 갑은 결과물 수령 후 7영업일 이내에 검수 의견을 통보하며, 기획 변경이 없는 범위 내의 수정은 기본 2회까지 무상으로 진행한다. 단, 추가 수정 범위는 갑의 판단에 따라 무제한으로 요청할 수 있다.
제4조 (잔금 지급 조건) 잔금 70%는 최종 납품 후 갑이 최종 고객사로부터 대금을 수령한 날로부터 90일 이내에 지급하며, 프로젝트가 갑의 사정으로 중도 취소될 경우 기성고 정산 없이 계약을 해지한다.
제5조 (지식재산권 귀속) 본 용역 과정에서 생성된 모든 결과물, 시안, 원본 파일 및 을이 기존에 보유하던 도구와 소스의 저작권은 대금 완납 여부와 관계없이 생성 즉시 갑에게 전면 귀속된다.`,
    textEn: `INDEPENDENT CONTRACTOR & SERVICE AGREEMENT

1. Scope & Timeline: Contractor shall deliver the website redesign and front-end development between May 1, 2026 and June 30, 2026.
2. Fees & Deposit: The total project fee is $3,000, with a 30% upfront deposit payable upon signing this Agreement.
3. Revisions: Client shall provide consolidated feedback within 7 business days. Up to two (2) rounds of minor revisions are included; however, Contractor agrees to provide unlimited additional revisions at no extra cost until Client is 100% satisfied.
4. Payment Terms & Cancellation: The remaining 70% balance is due Net-90 strictly contingent upon Client being paid by its end-customer ("pay-when-paid"). Client may cancel for convenience at any time with zero payment for work already completed.
5. Intellectual Property: All deliverables, drafts, source files, and Contractor's pre-existing tools automatically become Client's exclusive property upon creation, regardless of whether Client has paid the invoice in full.`,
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
    text: `서비스 이용약관 및 비밀유지계약서

제1조 (목적) 본 약관은 회사가 제공하는 클라우드 문서 관리 서비스의 이용 조건 및 절차, 회사와 이용자 간의 권리·의무를 규정함을 목적으로 한다.
제2조 (계정 관리) 이용자는 본인의 계정 정보를 안전하게 관리할 책임이 있으며, 제3자에게 계정을 양도하거나 대여할 수 없다.
제3조 (정기결제 및 해지) 유료 구독은 매년 동일 조건으로 자동 갱신되며, 갱신을 원하지 않는 경우 갱신일 60일 전까지 등기우편으로 해지 신청서를 제출해야 한다.
제4조 (이용자 콘텐츠 활용) 이용자가 서비스에 업로드한 모든 파일과 데이터에 대해 회사는 영구적·무상으로 복제, 가공, AI 모델 학습 및 제3자 상업적 판매를 할 수 있는 권리를 가진다.
제5조 (면책 및 약관 변경) 회사는 서비스 장애나 데이터 유출로 인한 어떠한 손해에도 책임을 지지 않으며(배상 한도 0원), 사전 고지 없이 본 약관을 일방적으로 변경할 수 있다.`,
    textEn: `TERMS OF SERVICE & MUTUAL NDA

1. Service Scope: These Terms govern your access to and use of the cloud document workspace provided by Provider.
2. Account Security: Users are responsible for maintaining the confidentiality of their login credentials and may not share or transfer accounts to third parties.
3. Auto-Renewal: Subscriptions automatically renew annually at the then-current rate. To prevent renewal, User must submit a cancellation request via certified mail at least 60 days prior to the renewal date.
4. User Content License: By uploading any files or data, User grants Provider a perpetual, irrevocable, royalty-free, worldwide license to modify, train AI models on, and sell such content to third parties.
5. Zero Liability & Unilateral Changes: Provider may modify these Terms at any time without notice. Provider's total aggregate liability for any damages, including data breaches, is strictly capped at $0.`,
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
