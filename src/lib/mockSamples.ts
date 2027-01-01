import {
  MOCK_CONTRACTS,
  MOCK_CONTRACTS_EN,
  getMockContractFullText,
} from '@/data/mockContracts';
import { redactPii } from '@/lib/redactPii';
import type { ContractCategory, UiLang } from '@/types/contract';

export type SampleKey = 'labor' | 'lease' | 'freelance' | 'terms';

export interface MockContractSample {
  key: SampleKey;
  category: ContractCategory;
  code: string;
  label: string;
  audienceTag: string;
  description: string;
  text: string;
}

export const MOCK_CONTRACT_SAMPLES: readonly MockContractSample[] = [
  {
    key: 'labor',
    category: 'LABOR',
    code: '01',
    label: '근로·알바',
    audienceTag: '첫 알바·단시간 근로',
    description: '급여 지급 연기 · 연장수당 일괄 포함 · 공제 및 퇴직 조건',
    text: `표준 단시간 근로계약서

제1조 (근로장소 및 업무내용) 근무장소는 본점 매장으로 하며, 담당 업무는 고객 응대 및 매장 관리로 한다.
제2조 (근로시간 및 휴게) 주 5일, 1일 6시간 근무하며, 4시간 근무 시 30분의 휴게시간을 근로시간 도중에 부여한다.
제3조 (급여 지급) 시급은 11,000원으로 하며, 매월 말일 마감하여 익월 5일 근로자 명의 계좌로 지급한다. 단, 매장 정산 지연 시 지급일이 최대 10일까지 연기될 수 있다.
제4조 (연장근로 및 손해 공제) 매장 사정에 따른 연장·야간근로는 기본 시급에 포함된 것으로 보아 별도 수당을 지급하지 않으며, 포스기 시재 부족이나 기물 파손 발생 시 사전 동의 없이 급여에서 전액 공제한다.
제5조 (퇴직 및 경업금지) 근로자가 퇴사 30일 전 통보 없이 퇴직할 경우 마지막 달 급여를 위약금으로 몰수하며, 퇴사 후 2년간 동종 업종 매장 취업을 금지한다.`,
  },
  {
    key: 'lease',
    category: 'LEASE',
    code: '02',
    label: '원룸·전월세',
    audienceTag: '첫 자취·임대차 특약',
    description: '중도 퇴실 조건 · 설비 수선비 부담 · 임대인 출입 조항',
    text: `부동산(원룸) 임대차 계약서

제1조 (임대차 기간) 임대차 기간은 2026년 3월 1일부터 2027년 2월 28일까지(1년)로 한다.
제2조 (보증금 및 월세) 보증금은 1,000만 원, 월세는 매월 25일 55만 원을 임대인 지정 계좌로 이체한다.
제3조 (중도 퇴실) 임차인이 계약 기간 만료 전 퇴실할 경우, 퇴실 1개월 전에 임대인에게 통보하여야 하며 다음 세입자 입주 시까지 발생하는 중개수수료를 부담한다.
제4조 (수선 및 원상복구) 입주 후 발생하는 보일러, 에어컨, 누수 등 모든 시설물의 고장 및 노후로 인한 수리 비용은 원인 불문하고 임차인이 전액 부담한다.
제5조 (임대인의 출입) 임대인은 시설 점검 및 다음 세입자 안내를 위해 임차인의 사전 동의나 연락 없이도 언제든지 해당 호실에 임의로 출입할 수 있다.`,
  },
  {
    key: 'freelance',
    category: 'FREELANCE',
    code: '03',
    label: '프리랜서·용역',
    audienceTag: '첫 외주·디자인/개발',
    description: '추가 수정 범위 · 잔금 지급 시점 · 지식재산권 귀속',
    text: `프리랜서 디자인·개발 용역 계약서

제1조 (용역의 목적 및 기간) 을은 갑이 요청한 웹사이트 리뉴얼 디자인 및 퍼블리싱을 2026년 5월 1일부터 6월 30일까지 완료하여 납품한다.
제2조 (용역 대금) 총 용역 대금은 300만 원(부가세 별도)으로 하며, 계약 체결 시 착수금 30%를 선지급한다.
제3조 (검수 및 수정) 갑은 결과물 수령 후 7영업일 이내에 검수 의견을 통보하며, 기획 변경이 없는 범위 내의 수정은 기본 2회까지 무상으로 진행한다. 단, 추가 수정 범위는 갑의 판단에 따라 무제한으로 요청할 수 있다.
제4조 (잔금 지급 조건) 잔금 70%는 최종 납품 후 갑이 최종 고객사로부터 대금을 수령한 날로부터 90일 이내에 지급하며, 프로젝트가 갑의 사정으로 중도 취소될 경우 기성고 정산 없이 계약을 해지한다.
제5조 (지식재산권 귀속) 본 용역 과정에서 생성된 모든 결과물, 시안, 원본 파일 및 을이 기존에 보유하던 도구와 소스의 저작권은 대금 완납 여부와 관계없이 생성 즉시 갑에게 전면 귀속된다.`,
  },
  {
    key: 'terms',
    category: 'GENERAL',
    code: '04',
    label: '일반약관',
    audienceTag: '구독 서비스·이용약관',
    description: '정기결제 해지 절차 · 콘텐츠 활용 범위 · 면책 및 약관 변경',
    text: `서비스 이용약관 및 비밀유지계약서

제1조 (목적) 본 약관은 회사가 제공하는 클라우드 문서 관리 서비스의 이용 조건 및 절차, 회사와 이용자 간의 권리·의무를 규정함을 목적으로 한다.
제2조 (계정 관리) 이용자는 본인의 계정 정보를 안전하게 관리할 책임이 있으며, 제3자에게 계정을 양도하거나 대여할 수 없다.
제3조 (정기결제 및 해지) 유료 구독은 매년 동일 조건으로 자동 갱신되며, 갱신을 원하지 않는 경우 갱신일 60일 전까지 등기우편으로 해지 신청서를 제출해야 한다.
제4조 (이용자 콘텐츠 활용) 이용자가 서비스에 업로드한 모든 파일과 데이터에 대해 회사는 영구적·무상으로 복제, 가공, AI 모델 학습 및 제3자 상업적 판매를 할 수 있는 권리를 가진다.
제5조 (면책 및 약관 변경) 회사는 서비스 장애나 데이터 유출로 인한 어떠한 손해에도 책임을 지지 않으며(배상 한도 0원), 사전 고지 없이 본 약관을 일방적으로 변경할 수 있다.`,
  },
] as const;

export const MOCK_CONTRACT_SAMPLES_EN: readonly MockContractSample[] = [
  {
    key: 'labor',
    category: 'LABOR',
    code: '01',
    label: 'Part-Time / Labor',
    audienceTag: 'First job · Part-time shift',
    description: 'Delayed payday · Bundled overtime · Wage deductions & resignation',
    text: `Standard Part-Time Employment Contract (Mock)

Article 1 (Workplace & Duties) The workplace is the main store branch, and duties cover customer service and general store upkeep.
Article 2 (Work Hours & Breaks) The employee works 5 days per week, 6 hours per day, with a 30-minute break granted during work hours for every 4 hours worked.
Article 3 (Wage Payment) The hourly wage is KRW 11,000, closed at the end of each month and transferred on the 5th of the following month to the employee's own bank account. However, if store settlement is delayed, payday may be postponed by up to 10 days.
Article 4 (Overtime & Damage Deductions) Overtime and night work requested for store reasons are deemed included in the base hourly wage with no separate allowance paid, and any POS register shortage or property damage will be deducted in full from wages without prior consent.
Article 5 (Resignation & Non-Compete) If the employee resigns without 30 days' prior notice, the final month's wages are forfeited as a penalty, and working at any business in the same industry is prohibited for 2 years after leaving.`,
  },
  {
    key: 'lease',
    category: 'LEASE',
    code: '02',
    label: 'Studio / Lease',
    audienceTag: 'First apartment · Lease terms',
    description: 'Early move-out · Repair cost shifting · Landlord entry clause',
    text: `Residential Studio Lease Agreement (Mock)

Article 1 (Lease Term) The lease term runs from March 1, 2026 to February 28, 2027 (1 year).
Article 2 (Deposit & Monthly Rent) The security deposit is KRW 10,000,000, and monthly rent of KRW 550,000 is transferred on the 25th of each month to the landlord's designated account.
Article 3 (Early Move-Out) If the tenant moves out before the lease term expires, the tenant must notify the landlord 1 month in advance and cover brokerage fees until a new tenant moves in.
Article 4 (Repairs & Restoration) All repair costs after move-in due to malfunction or aging of the boiler, air conditioner, water leaks, and any other fixtures shall be paid in full by the tenant regardless of cause.
Article 5 (Landlord Entry) The landlord may enter the unit at any time without prior consent or notice to inspect facilities or show the room to prospective tenants.`,
  },
  {
    key: 'freelance',
    category: 'FREELANCE',
    code: '03',
    label: 'Freelance',
    audienceTag: 'First gig · Design / Dev',
    description: 'Revision scope · Balance payment timing · IP ownership transfer',
    text: `Freelance Design & Development Services Agreement (Mock)

Article 1 (Scope & Period) The contractor shall complete and deliver the website renewal design and publishing requested by the client from May 1, 2026 to June 30, 2026.
Article 2 (Fee) The total project fee is KRW 3,000,000 (VAT excluded), with a 30% upfront deposit paid upon signing.
Article 3 (Review & Revisions) The client will send review feedback within 7 business days after delivery, and up to 2 rounds of revisions within the original scope are provided free of charge. However, additional revisions may be requested without limit at the client's discretion.
Article 4 (Balance Payment) The remaining 70% balance is paid within 90 days after the client receives payment from its end client. If the project is canceled mid-way for the client's reasons, the agreement terminates without paying for work already completed.
Article 5 (Intellectual Property) All deliverables, drafts, source files, and pre-existing tools or code created or used in this project belong exclusively to the client upon creation, regardless of whether full payment has been made.`,
  },
  {
    key: 'terms',
    category: 'GENERAL',
    code: '04',
    label: 'Terms & SaaS',
    audienceTag: 'Subscriptions · Service terms',
    description: 'Auto-renewal cancellation · User content rights · Broad disclaimer',
    text: `Service Terms of Use & Confidentiality Notice (Mock)

Article 1 (Purpose) These terms define the conditions of use and rights and obligations between the company and users for the cloud document service.
Article 2 (Account Management) Users are responsible for securing their own account credentials and may not transfer or lend accounts to third parties.
Article 3 (Subscription & Cancellation) Paid plans auto-renew annually on the same terms. To stop renewal, users must mail a written cancellation request via registered post at least 60 days before the renewal date.
Article 4 (Use of User Content) The company receives a perpetual, royalty-free right to copy, process, train AI models on, and commercially sell to third parties all files and data uploaded by users.
Article 5 (Liability Disclaimer & Changes) The company assumes zero liability (KRW 0 cap) for any damages caused by service outages or data breaches and may unilaterally revise these terms without prior notice.`,
  },
] as const;

export const SENIOR_SAMPLE_CONTRACT = `부동산(원룸) 임대차 계약서

제1조 (보증금 반환) 임대인은 임차인의 퇴실 후 새로운 세입자가 구해진 시점에 보증금을 반환한다.
제2조 (수리 및 원상복구) 퇴실 시 도배, 장판, 벽지 변색 등 모든 생활 흔적에 대한 수리비는 임차인이 전액 부담하며 보증금에서 공제한다.
제3조 (중도 해지) 임차인이 계약 기간 중 이사할 경우, 남은 기간의 월세 전액과 중개수수료를 위약금으로 지급한다.`;

export const SENIOR_SAMPLE_CONTRACT_EN = `Studio Apartment Lease Agreement (Mock)

Article 1 (Deposit Return) The landlord returns the security deposit only after a new tenant moves in following move-out.
Article 2 (Repairs & Restoration) Upon move-out, the tenant pays in full for all normal signs of wear, including wallpaper discoloration and flooring, deducted from the deposit.
Article 3 (Early Termination) If the tenant moves out during the lease term, the tenant must pay all remaining months of rent plus the brokerage fee as a penalty.`;

function normalizeSampleText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

const BUILTIN_SAMPLE_TEXT_SET = new Set<string>([
  ...[...MOCK_CONTRACT_SAMPLES, ...MOCK_CONTRACT_SAMPLES_EN].flatMap(
    (sample) => [
      normalizeSampleText(sample.text),
      normalizeSampleText(redactPii(sample.text).sanitizedText),
    ],
  ),
  ...[...MOCK_CONTRACTS, ...MOCK_CONTRACTS_EN].flatMap((mock) => {
    const fullText = getMockContractFullText(mock);
    return [
      normalizeSampleText(fullText),
      normalizeSampleText(redactPii(fullText).sanitizedText),
    ];
  }),
  normalizeSampleText(SENIOR_SAMPLE_CONTRACT),
  normalizeSampleText(redactPii(SENIOR_SAMPLE_CONTRACT).sanitizedText),
  normalizeSampleText(SENIOR_SAMPLE_CONTRACT_EN),
  normalizeSampleText(redactPii(SENIOR_SAMPLE_CONTRACT_EN).sanitizedText),
]);

export function isBuiltInMockSampleText(rawText: string): boolean {
  const normalized = normalizeSampleText(rawText);
  if (!normalized) return false;
  return BUILTIN_SAMPLE_TEXT_SET.has(normalized);
}

export function getMockContractSamples(
  lang: UiLang = 'ko',
): readonly MockContractSample[] {
  return lang === 'en' ? MOCK_CONTRACT_SAMPLES_EN : MOCK_CONTRACT_SAMPLES;
}

export function getSeniorSampleContract(lang: UiLang = 'ko'): string {
  return lang === 'en' ? SENIOR_SAMPLE_CONTRACT_EN : SENIOR_SAMPLE_CONTRACT;
}

export function findSampleByKey(
  rawKey: string | null,
  lang: UiLang = 'ko',
): MockContractSample | null {
  if (!rawKey) return null;
  const normalized = rawKey.trim().toLowerCase();
  const list = getMockContractSamples(lang);
  return list.find((item) => item.key === normalized) ?? null;
}

export function getSampleByKey(
  key: SampleKey,
  lang: UiLang = 'ko',
): MockContractSample {
  const list = getMockContractSamples(lang);
  return list.find((item) => item.key === key) ?? list[0];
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
