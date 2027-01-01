'use client';

import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Info,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ContractCategory, UiLang } from '@/types/contract';
import { getCopy } from '@/lib/i18n';
import { redactPii, type PiiType } from '@/lib/redactPii';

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
const TXT_EXT_REGEX = /\.txt$/i;
const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOCX_EXT_REGEX = /\.docx$/i;
const LEGACY_DOC_EXT_REGEX = /\.doc$/i;
const HEIC_EXT_REGEX = /\.(heic|heif)$/i;
const HWP_EXT_REGEX = /\.(hwp|hwpx)$/i;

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

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || PDF_EXT_REGEX.test(file.name);
}

function isTxtFile(file: File): boolean {
  return file.type === 'text/plain' || TXT_EXT_REGEX.test(file.name);
}

function isDocxFile(file: File): boolean {
  return file.type === DOCX_MIME_TYPE || DOCX_EXT_REGEX.test(file.name);
}

type FileErrorCode =
  | 'hwp'
  | 'word'
  | 'docxParse'
  | 'heic'
  | 'pdfTooLarge'
  | 'unsupported'
  | 'imageTooLarge';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function validateUploadFile(file: File): FileErrorCode | null {
  const isHwp =
    HWP_EXT_REGEX.test(file.name) ||
    file.type.toLowerCase().includes('hwp');

  if (isHwp) return 'hwp';

  const isLegacyDoc =
    LEGACY_DOC_EXT_REGEX.test(file.name) ||
    file.type === 'application/msword';

  if (isLegacyDoc) return 'word';

  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    HEIC_EXT_REGEX.test(file.name);

  if (isHeic) return 'heic';

  if (isPdfFile(file)) {
    if (file.size > MAX_PDF_SIZE_BYTES) return 'pdfTooLarge';
    return null;
  }

  const isAllowedImage =
    ALLOWED_IMAGE_MIME_TYPES.has(file.type) ||
    (file.type === '' && ALLOWED_IMAGE_EXT_REGEX.test(file.name));

  if (!isAllowedImage) return 'unsupported';

  if (file.size > MAX_IMAGE_SIZE_BYTES) return 'imageTooLarge';

  return null;
}

export interface InputPanelProps {
  lang?: UiLang;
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
  onTxtFileLoad?: (text: string, fileName: string, piiCount: number) => void;
  loadedTextFileName?: string | null;
  onClearLoadedTextFile?: () => void;
  disabled?: boolean;
}

export function InputPanel({
  lang = 'ko',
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
  onTxtFileLoad,
  loadedTextFileName = null,
  onClearLoadedTextFile,
  disabled = false,
}: InputPanelProps) {
  const baseId = useId();
  const internalFileInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = externalFileInputRef ?? internalFileInputRef;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtractingDocx, setIsExtractingDocx] = useState(false);
  const [fileErrorCode, setFileErrorCode] = useState<FileErrorCode | null>(
    null,
  );
  const [showSanitizedPreview, setShowSanitizedPreview] = useState(false);

  const redaction = useMemo(() => redactPii(contractText), [contractText]);

  const copy = getCopy(lang).inputCard;
  const locale = lang === 'en' ? 'en-US' : 'ko-KR';
  const inputTabs: readonly { mode: InputMode; label: string }[] = [
    { mode: 'text', label: copy.tabText },
    { mode: 'image', label: copy.tabFile },
  ];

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
      nextIndex = (currentIndex + 1) % inputTabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + inputTabs.length) % inputTabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = inputTabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = inputTabs[nextIndex];
      if (target) {
        onInputModeChange(target.mode);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const processFile = (file: File | undefined) => {
    if (!file || disabled || isExtractingDocx) return;

    if (isDocxFile(file)) {
      setFileErrorCode(null);
      setIsExtractingDocx(true);
      void (async () => {
        try {
          const mammothModule = await import('mammoth');
          const mammoth = mammothModule.default ?? mammothModule;
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          const extracted = result.value.trim();

          if (!extracted) {
            setFileErrorCode('docxParse');
            return;
          }

          const sliced = extracted.slice(0, MAX_TEXT_LENGTH);
          const { totalCount } = redactPii(sliced);
          if (onTxtFileLoad) {
            onTxtFileLoad(sliced, file.name, totalCount);
          } else {
            onContractTextChange(sliced);
            onInputModeChange('text');
          }
        } catch {
          setFileErrorCode('docxParse');
        } finally {
          setIsExtractingDocx(false);
        }
      })();
      return;
    }

    if (isTxtFile(file)) {
      setFileErrorCode(null);
      void file.text().then((raw) => {
        const sliced = raw.slice(0, MAX_TEXT_LENGTH);
        const { totalCount } = redactPii(sliced);
        if (onTxtFileLoad) {
          onTxtFileLoad(sliced, file.name, totalCount);
        } else {
          onContractTextChange(sliced);
          onInputModeChange('text');
        }
      });
      return;
    }

    const validationCode = validateUploadFile(file);
    if (validationCode) {
      setFileErrorCode(validationCode);
      return;
    }

    setFileErrorCode(null);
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
    setFileErrorCode(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onImageRemove();
  };

  const isNearLimit = contractText.length >= MAX_TEXT_LENGTH * 0.9;
  const fileError = fileErrorCode ? copy.errors[fileErrorCode] : null;
  const piiBreakdownText = PII_ORDER.filter((key) => redaction.counts[key] > 0)
    .map((key) => `${copy.piiLabels[key]} ${redaction.counts[key]}`)
    .join(', ');

  return (
    <div className="space-y-3">
      {/* 슬림 1줄 개인정보 로컬 가림 안내 */}
      <div className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
            />
            {redaction.totalCount > 0 ? (
              <span className="font-medium text-slate-900">
                {copy.piiAutoBadge(redaction.totalCount, piiBreakdownText)}
              </span>
            ) : (
              <span className="leading-relaxed">{copy.maskingWarning}</span>
            )}
          </div>

          {redaction.totalCount > 0 ? (
            <button
              type="button"
              aria-expanded={showSanitizedPreview}
              onClick={() => setShowSanitizedPreview((prev) => !prev)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#1E3A5F] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
            >
              {showSanitizedPreview ? (
                <>
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.piiPreviewHide}</span>
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.piiPreviewShow}</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {showSanitizedPreview && redaction.totalCount > 0 ? (
          <div className="mt-2 space-y-1.5 border-t border-slate-200/80 pt-2">
            <p className="text-[11px] text-slate-500">{copy.piiPreviewNote}</p>
            <pre className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white p-2.5 font-sans text-xs leading-relaxed whitespace-pre-wrap break-words text-slate-800">
              {redaction.sanitizedText}
            </pre>
          </div>
        ) : null}
      </div>

      {/* 입력 모드 탭 */}
      <div
        role="tablist"
        aria-label={copy.inputModeListLabel}
        className="flex items-center gap-4 border-b border-slate-100"
      >
        {inputTabs.map((tab, index) => {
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
              className={`-mb-px flex h-9 items-center gap-1.5 border-b-2 px-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? 'border-[#1E3A5F] font-semibold text-[#1E3A5F]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.mode === 'text' ? (
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <FileUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{tab.label}</span>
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
          <div className="space-y-1.5">
            {loadedTextFileName ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex shrink-0 items-center rounded-sm bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1E3A5F]">
                    {DOCX_EXT_REGEX.test(loadedTextFileName) ? 'DOCX' : 'TXT'}
                  </span>
                  <span className="truncate text-xs font-medium text-slate-900">
                    {loadedTextFileName}
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    · {copy.extractedFileBadge}
                  </span>
                </div>
                {onClearLoadedTextFile ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={onClearLoadedTextFile}
                    aria-label={copy.removeExtractedFileAria}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}

            <label htmlFor={textareaId} className="sr-only">
              {copy.textareaLabel}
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
              placeholder={copy.placeholders[category]}
              className={`block w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${lang === 'en' ? 'break-normal' : 'break-keep'}`}
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="truncate">{copy.textareaHint}</span>
              <span
                className={`shrink-0 tabular-nums ${
                  isNearLimit ? 'text-amber-600' : 'text-slate-400'
                }`}
              >
                {contractText.length.toLocaleString(locale)} /{' '}
                {MAX_TEXT_LENGTH.toLocaleString(locale)}
                {copy.charUnit}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* 사진 · PDF · DOCX 업로드 패널 */}
      <div
        id={imagePanelId}
        role="tabpanel"
        aria-labelledby={imageTabId}
        hidden={inputMode !== 'image'}
      >
        {inputMode === 'image' ? (
          <div className="space-y-2.5">
            {/* 사진·PDF 업로드 버튼 바로 위 고정 안내 */}
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span className="font-medium">{copy.photoPdfMaskingNotice}</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,.txt"
              disabled={disabled || isExtractingDocx}
              onChange={handleFileChange}
              className="sr-only"
              aria-label={copy.selectFileBtn}
            />

            {imageFile && isPdfFile(imageFile) ? (
              <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white font-mono text-[10px] font-semibold text-slate-700">
                    PDF
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {imageFile.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {formatFileSize(imageFile.size)} · {copy.pdfReady}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleRemoveImage}
                    aria-label={copy.removePdfAria}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-3 flex justify-end border-t border-slate-200 pt-2.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-8 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copy.changeFileBtn}
                  </button>
                </div>
              </div>
            ) : imageFile && imagePreviewUrl ? (
              <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-50/70">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {imageFile.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {formatFileSize(imageFile.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-8 items-center justify-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {copy.changeFileBtn}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={handleRemoveImage}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.removeBtn}</span>
                    </button>
                  </div>
                </div>
                <div className="flex max-h-64 items-center justify-center p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreviewUrl}
                    alt={copy.previewAlt}
                    className="max-h-56 w-auto rounded-sm border border-slate-200 object-contain"
                  />
                </div>
              </div>
            ) : (
              <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-md border border-dashed px-4 py-7 text-center transition-colors ${
                  isDragging
                    ? 'border-[#1E3A5F] bg-slate-100/70'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
                }`}
              >
                <Upload
                  className="mb-2 h-5 w-5 text-slate-400"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium text-slate-900 sm:text-sm">
                  {copy.dropzoneMain}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {copy.dropzoneSub}
                </p>

                <button
                  type="button"
                  disabled={disabled || isExtractingDocx}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isExtractingDocx ? (
                    <>
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin text-slate-500"
                        aria-hidden="true"
                      />
                      <span>{copy.docxExtracting}</span>
                    </>
                  ) : (
                    <>
                      <FileUp
                        className="h-3.5 w-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                      <span>{copy.selectFileBtn}</span>
                    </>
                  )}
                </button>

                <p className="mt-3 text-[11px] text-slate-500">
                  {copy.dropzoneChip}
                </p>
              </div>
            )}

            <div aria-live="assertive">
              {fileError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fileError}</span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
