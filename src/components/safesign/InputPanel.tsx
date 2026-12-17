'use client';

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import {
  AlertCircle,
  FileText,
  FileUp,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ContractCategory } from '@/types/contract';

export type InputMode = 'text' | 'image';

export const MAX_TEXT_LENGTH = 30_000;
export const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_SIZE_BYTES = 3 * 1024 * 1024;

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_EXT_REGEX = /\.(jpe?g|png|webp)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;
const HEIC_EXT_REGEX = /\.(heic|heif)$/i;
const HWP_EXT_REGEX = /\.(hwp|hwpx)$/i;
const WORD_EXT_REGEX = /\.(doc|docx)$/i;

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || PDF_EXT_REGEX.test(file.name);
}

const TEXT_PLACEHOLDERS: Record<ContractCategory, string> = {
  LABOR:
    '예) 제4조(임금) 수습기간 3개월 동안은 급여의 70%만 지급한다.\n제9조(손해배상) 사전 통보 없이 퇴사 시 100만 원을 배상한다...\n\n근로계약서나 아르바이트 계약서 내용을 그대로 붙여넣어 주세요.',
  LEASE:
    '예) 특약사항: 임차인은 전입신고를 하지 않으며, 퇴실 시 청소비 30만 원을 공제한다...\n\n전월세 계약서 본문이나 특약사항을 그대로 붙여넣어 주세요.',
  FREELANCE:
    '예) 제6조(수정) 발주처가 만족할 때까지 무상으로 무제한 수정한다.\n제8조(지식재산권) 모든 결과물의 저작권은 잔금 지급 전이라도 발주처에 귀속된다...\n\n프리랜서·용역 계약서 내용을 그대로 붙여넣어 주세요.',
  GENERAL:
    '예) 회사는 사전 고지 없이 약관을 변경할 수 있으며, 결제 후 어떠한 경우에도 환불되지 않는다...\n\n검토하고 싶은 계약서나 이용약관 내용을 그대로 붙여넣어 주세요.',
};

const INPUT_TABS: readonly { mode: InputMode; label: string }[] = [
  { mode: 'text', label: '텍스트 붙여넣기' },
  { mode: 'image', label: '사진 · PDF 업로드' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function validateUploadFile(file: File): string | null {
  const isHwp =
    HWP_EXT_REGEX.test(file.name) ||
    file.type.toLowerCase().includes('hwp');

  if (isHwp) {
    return "한글(.hwp) 파일은 직접 분석할 수 없습니다. 문서에서 'PDF로 저장' 후 업로드하거나 본문을 복사해 붙여넣어 주세요.";
  }

  const isWord =
    WORD_EXT_REGEX.test(file.name) ||
    file.type === 'application/msword' ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (isWord) {
    return "Word(.docx) 파일 업로드는 추후 지원 예정입니다. 지금은 'PDF로 저장' 후 업로드하거나 텍스트를 복사해 붙여넣어 주세요.";
  }

  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    HEIC_EXT_REGEX.test(file.name);

  if (isHeic) {
    return 'HEIC 형식은 바로 분석할 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.';
  }

  if (isPdfFile(file)) {
    if (file.size > MAX_PDF_SIZE_BYTES) {
      return 'PDF 파일은 3MB 이하만 분석할 수 있습니다. 용량이 크다면 텍스트를 복사해 붙여넣어 주세요.';
    }
    return null;
  }

  const isAllowedImage =
    ALLOWED_IMAGE_MIME_TYPES.has(file.type) ||
    (file.type === '' && ALLOWED_IMAGE_EXT_REGEX.test(file.name));

  if (!isAllowedImage) {
    return '이미지(JPG/PNG) 또는 PDF 파일만 업로드할 수 있습니다.';
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return '이미지 파일 크기가 20MB를 초과했어요. 20MB 이하의 이미지를 올려 주세요.';
  }

  return null;
}

export interface InputPanelProps {
  category: ContractCategory;
  inputMode: InputMode;
  onInputModeChange: (mode: InputMode) => void;
  contractText: string;
  onContractTextChange: (text: string) => void;
  imageFile: File | null;
  imagePreviewUrl: string | null;
  fileInputRef?: RefObject<HTMLInputElement | null>;
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
  disabled?: boolean;
}

export function InputPanel({
  category,
  inputMode,
  onInputModeChange,
  contractText,
  onContractTextChange,
  imageFile,
  imagePreviewUrl,
  fileInputRef: externalFileInputRef,
  onImageSelect,
  onImageRemove,
  disabled = false,
}: InputPanelProps) {
  const baseId = useId();
  const internalFileInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = externalFileInputRef ?? internalFileInputRef;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const textTabId = `${baseId}-tab-text`;
  const imageTabId = `${baseId}-tab-image`;
  const textPanelId = `${baseId}-panel-text`;
  const imagePanelId = `${baseId}-panel-image`;
  const textareaId = `${baseId}-textarea`;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (disabled) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % INPUT_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + INPUT_TABS.length) % INPUT_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = INPUT_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = INPUT_TABS[nextIndex];
      if (target) {
        onInputModeChange(target.mode);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const processFile = (file: File | undefined) => {
    if (!file || disabled) return;

    const validationError = validateUploadFile(file);
    if (validationError) {
      setFileError(validationError);
      return;
    }

    setFileError(null);
    onImageSelect(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    processFile(selected);
    event.target.value = '';
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      event.dataTransfer.dropEffect = 'copy';
      if (!isDragging) setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const related = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(related)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const droppedFile = event.dataTransfer.files[0];
    processFile(droppedFile);
  };

  const handleRemoveImage = () => {
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onImageRemove();
  };

  const isNearLimit = contractText.length >= MAX_TEXT_LENGTH * 0.9;

  return (
    <div className="space-y-4">
      {/* iOS 스타일 입력 방식 세그먼트 탭 */}
      <div
        role="tablist"
        aria-label="입력 방식 선택"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100/90 p-1"
      >
        {INPUT_TABS.map((tab, index) => {
          const isSelected = inputMode === tab.mode;
          const tabId = tab.mode === 'text' ? textTabId : imageTabId;
          const panelId = tab.mode === 'text' ? textPanelId : imagePanelId;

          return (
            <button
              key={tab.mode}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              disabled={disabled}
              onClick={() => onInputModeChange(tab.mode)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:px-3 sm:text-sm ${
                isSelected
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.mode === 'text' ? (
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 텍스트 입력 패널 */}
      <div
        id={textPanelId}
        role="tabpanel"
        aria-labelledby={textTabId}
        hidden={inputMode !== 'text'}
      >
        {inputMode === 'text' ? (
          <div className="space-y-2">
            <label htmlFor={textareaId} className="sr-only">
              계약서 텍스트 입력
            </label>
            <textarea
              id={textareaId}
              value={contractText}
              onChange={(e) =>
                onContractTextChange(e.target.value.slice(0, MAX_TEXT_LENGTH))
              }
              maxLength={MAX_TEXT_LENGTH}
              disabled={disabled}
              rows={8}
              placeholder={TEXT_PLACEHOLDERS[category]}
              className="w-full resize-y rounded-2xl border border-slate-200/90 bg-slate-50/40 px-4 py-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-100/70 disabled:text-slate-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs">
              <span className="text-slate-500">
                계약서 전체 또는 걱정되는 조항만 붙여넣어도 돼요.
              </span>
              <span
                className={`shrink-0 font-medium tabular-nums ${
                  isNearLimit ? 'text-amber-700' : 'text-slate-400'
                }`}
              >
                {contractText.length.toLocaleString('ko-KR')} /{' '}
                {MAX_TEXT_LENGTH.toLocaleString('ko-KR')}자
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* 사진 · PDF 업로드 패널 */}
      <div
        id={imagePanelId}
        role="tabpanel"
        aria-labelledby={imageTabId}
        hidden={inputMode !== 'image'}
      >
        {inputMode === 'image' ? (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              disabled={disabled}
              onChange={handleFileChange}
              className="sr-only"
              aria-label="계약서 이미지 또는 PDF 파일 선택"
            />

            {imageFile && isPdfFile(imageFile) ? (
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex shrink-0 items-center rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-rose-700">
                        PDF
                      </span>
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {imageFile.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatFileSize(imageFile.size)} · 분석 준비 완료
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleRemoveImage}
                    aria-label="선택한 PDF 파일 삭제"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-3 flex justify-end border-t border-slate-200/70 pt-3">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    다른 파일 선택
                  </button>
                </div>
              </div>
            ) : imageFile && imagePreviewUrl ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {imageFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatFileSize(imageFile.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      파일 변경
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={handleRemoveImage}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>삭제</span>
                    </button>
                  </div>
                </div>
                <div className="flex max-h-80 items-center justify-center p-4">
                  {/* blob: 미리보기 URL이므로 기본 img 사용 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreviewUrl}
                    alt="업로드한 계약서 미리보기"
                    className="max-h-72 w-auto rounded-xl border border-slate-200/80 object-contain shadow-sm"
                  />
                </div>
              </div>
            ) : (
              <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-9 text-center transition-all ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/80">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold leading-snug text-slate-900">
                  계약서 사진(JPG/PNG) 또는 PDF 파일 업로드
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  PDF 최대 3MB · 서명 전 초안 권장
                </p>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FileUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>사진 · PDF 선택하기</span>
                </button>

                <p className="mt-4 inline-flex max-w-full flex-wrap items-center justify-center rounded-full bg-slate-100/90 px-3 py-1 text-[11px] font-medium leading-relaxed text-slate-500">
                  한글(.hwp) 파일은 &apos;PDF로 저장&apos; 후 업로드해 주세요 · Word(.docx) 지원 예정
                </p>
              </div>
            )}

            <div aria-live="assertive">
              {fileError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{fileError}</span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* 개인정보 및 전송 안내문 */}
      <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500 ring-1 ring-slate-200/60">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          사진과 텍스트는 분석을 위해 AI 모델로 전송되며 서비스 서버에는 저장되지 않습니다.
          주민등록번호·계좌번호 등은 가려서 올려 주세요.
        </p>
      </div>
    </div>
  );
}
