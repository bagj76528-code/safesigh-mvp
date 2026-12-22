// 브라우저 전용 유틸 (createImageBitmap / URL.createObjectURL / Canvas 사용)
// 반드시 'use client' 컴포넌트에서만 import 할 것.

export type PhotoRotationDeg = 0 | 90 | 180 | 270;

export interface SeniorPhotoItem {
  id: string;
  file: File;
  dataUrl: string;
  mimeType: 'image/jpeg';
  previewUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  rotationDeg: PhotoRotationDeg;
  needsRetake?: boolean;
  retakeReason?: string;
}

export interface PreparedUploadImage {
  base64Data: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export const MAX_SENIOR_PHOTOS = 5;
export const PRIMARY_MAX_DIMENSION = 1600;
export const PRIMARY_JPEG_QUALITY = 0.8;
export const FALLBACK_MAX_DIMENSION = 1280;
export const FALLBACK_JPEG_QUALITY = 0.65;
export const MAX_TOTAL_PAYLOAD_BYTES = Math.floor(3.5 * 1024 * 1024); // 3.5MB

const HEIC_EXT_REGEX = /\.(heic|heif)$/i;

type DecodedSource =
  | { kind: 'bitmap'; source: ImageBitmap; width: number; height: number; cleanup: () => void }
  | { kind: 'image'; source: HTMLImageElement; width: number; height: number; cleanup: () => void };

function generatePhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function validateImageFile(file: File): void {
  if (file.size === 0) {
    throw new Error('빈 파일이에요. 사진을 다시 찍거나 골라 주세요.');
  }

  if (file.type === 'image/svg+xml') {
    throw new Error('JPG/PNG로 고르거나 직접 찍어 주세요.');
  }

  // Android 카메라·웹뷰에서 file.type이 빈 문자열로 넘어오는 경우가 있어,
  // 명시적으로 비이미지 MIME(예: application/pdf, video/*)일 때만 사전 차단한다.
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('JPG/PNG로 고르거나 직접 찍어 주세요.');
  }
}

async function decodeWithHtmlImage(file: File): Promise<DecodedSource> {
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      reject(new Error('사진을 불러오는 시간이 초과됐어요. 다시 시도해 주세요.'));
    }, 10_000);

    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (width <= 0 || height <= 0) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('JPG/PNG로 고르거나 직접 찍어 주세요.'));
        return;
      }

      resolve({
        kind: 'image',
        source: img,
        width,
        height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          HEIC_EXT_REGEX.test(file.name) ||
            file.type === 'image/heic' ||
            file.type === 'image/heif'
            ? 'HEIC 형식은 바로 열리지 않아요. JPG/PNG로 고르거나 직접 찍어 주세요.'
            : 'JPG/PNG로 고르거나 직접 찍어 주세요.',
        ),
      );
    };

    img.src = objectUrl;
  });
}

async function decodeImageSource(file: File): Promise<DecodedSource> {
  validateImageFile(file);

  // EXIF 방향 보정을 위해 createImageBitmap({ imageOrientation: 'from-image' }) 우선 사용
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          kind: 'bitmap',
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => {
            try {
              bitmap.close();
            } catch {
              // ignore
            }
          },
        };
      }
      bitmap.close();
    } catch {
      // 일부 브라우저에서 imageOrientation 옵션 또는 포맷 미지원 시 HTMLImageElement로 폴백
    }
  }

  return decodeWithHtmlImage(file);
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(null);
    }, 3_000);

    try {
      canvas.toBlob(
        (blob) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(blob);
        },
        'image/jpeg',
        quality,
      );
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

function extractBase64FromDataUrl(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
}

function base64ByteLength(dataUrl: string): number {
  return extractBase64FromDataUrl(dataUrl).length;
}

async function renderFileToCompressedJpeg(
  file: File,
  maxDimension: number,
  quality: number,
  rotationDeg: PhotoRotationDeg,
): Promise<{
  dataUrl: string;
  previewUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('브라우저 환경에서만 사진을 처리할 수 있어요.');
  }

  const decoded = await decodeImageSource(file);
  const canvas = document.createElement('canvas');

  try {
    const safeMaxDim = Math.max(1, Math.floor(maxDimension));
    const safeQuality = Math.min(1, Math.max(0.1, quality));

    let drawWidth = decoded.width;
    let drawHeight = decoded.height;

    if (drawWidth > safeMaxDim || drawHeight > safeMaxDim) {
      if (drawWidth >= drawHeight) {
        drawHeight = Math.max(1, Math.round((drawHeight * safeMaxDim) / drawWidth));
        drawWidth = safeMaxDim;
      } else {
        drawWidth = Math.max(1, Math.round((drawWidth * safeMaxDim) / drawHeight));
        drawHeight = safeMaxDim;
      }
    }

    const isQuarterTurn = rotationDeg === 90 || rotationDeg === 270;
    const outWidth = isQuarterTurn ? drawHeight : drawWidth;
    const outHeight = isQuarterTurn ? drawWidth : drawHeight;

    canvas.width = outWidth;
    canvas.height = outHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('사진을 처리할 수 없어요. 다시 시도해 주세요.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 투명 배경 PNG 등이 검은 배경으로 변환되지 않도록 흰색 채움
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outWidth, outHeight);

    ctx.save();
    ctx.translate(outWidth / 2, outHeight / 2);
    if (rotationDeg !== 0) {
      ctx.rotate((rotationDeg * Math.PI) / 180);
    }
    ctx.drawImage(
      decoded.source,
      -drawWidth / 2,
      -drawHeight / 2,
      drawWidth,
      drawHeight,
    );
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', safeQuality);
    const base64Data = extractBase64FromDataUrl(dataUrl);
    if (!base64Data) {
      throw new Error('JPG/PNG로 고르거나 직접 찍어 주세요.');
    }

    const blob = await canvasToJpegBlob(canvas, safeQuality);
    const previewUrl = blob ? URL.createObjectURL(blob) : dataUrl;
    const sizeBytes = blob ? blob.size : Math.floor((base64Data.length * 3) / 4);

    return {
      dataUrl,
      previewUrl,
      sizeBytes,
      width: outWidth,
      height: outHeight,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    decoded.cleanup();
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.includes(',')) {
        resolve(reader.result);
      } else {
        reject(new Error('파일 데이터를 읽지 못했어요.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('사진 파일을 읽는 중 오류가 발생했어요.'));
    reader.readAsDataURL(file);
  });
}

function getSafeImageMimeType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const lower = file.type.toLowerCase();
  if (lower === 'image/jpeg' || lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  if (/\.jpe?g$/i.test(file.name)) return 'image/jpeg';
  if (/\.png$/i.test(file.name)) return 'image/png';
  if (/\.webp$/i.test(file.name)) return 'image/webp';
  // 안드로이드 카메라가 MIME과 확장자 없이 반환한 경우 기본 JPEG로 취급
  if (lower === '' && !HEIC_EXT_REGEX.test(file.name)) return 'image/jpeg';
  return null;
}

export async function processSeniorPhotoFile(
  file: File,
  options?: {
    maxDimension?: number;
    quality?: number;
    rotationDeg?: PhotoRotationDeg;
    existingId?: string;
  },
): Promise<SeniorPhotoItem> {
  const rotationDeg = options?.rotationDeg ?? 0;
  const maxDimension = options?.maxDimension ?? PRIMARY_MAX_DIMENSION;
  const quality = options?.quality ?? PRIMARY_JPEG_QUALITY;

  try {
    const rendered = await renderFileToCompressedJpeg(
      file,
      maxDimension,
      quality,
      rotationDeg,
    );

    return {
      id: options?.existingId ?? generatePhotoId(),
      file,
      dataUrl: rendered.dataUrl,
      mimeType: 'image/jpeg',
      previewUrl: rendered.previewUrl,
      sizeBytes: rendered.sizeBytes,
      width: rendered.width,
      height: rendered.height,
      rotationDeg,
      needsRetake: false,
      retakeReason: undefined,
    };
  } catch (canvasErr) {
    // Canvas 변환마저 실패한 경우: 표준 이미지(JPG/PNG/WEBP)면 원본 파일로 폴백해 review에 담기
    const safeMime = getSafeImageMimeType(file);
    if (safeMime && file.size > 0 && file.size <= MAX_TOTAL_PAYLOAD_BYTES) {
      try {
        const rawDataUrl = await readFileAsDataUrl(file);
        const rawPreviewUrl = URL.createObjectURL(file);
        return {
          id: options?.existingId ?? generatePhotoId(),
          file,
          dataUrl: rawDataUrl,
          mimeType: 'image/jpeg',
          previewUrl: rawPreviewUrl,
          sizeBytes: file.size,
          width: 0,
          height: 0,
          rotationDeg,
          needsRetake: false,
          retakeReason: undefined,
        };
      } catch {
        // 원본 폴백도 실패하면 아래에서 명확한 사유 반환
      }
    }

    const detail =
      canvasErr instanceof Error && canvasErr.message.trim().length > 0
        ? canvasErr.message
        : 'JPG/PNG로 고르거나 직접 찍어 주세요.';
    throw new Error(detail);
  }
}

/**
 * 실제 Canvas 회전으로 90° 시계방향 회전된 새 사진 항목을 생성한다.
 * 원본 file에서 직접 재렌더링하여 반복 회전 시 화질 열화를 방지한다.
 */
export async function rotateSeniorPhoto90(
  photo: SeniorPhotoItem,
): Promise<SeniorPhotoItem> {
  const nextRotation = ((photo.rotationDeg + 90) % 360) as PhotoRotationDeg;
  const rotated = await processSeniorPhotoFile(photo.file, {
    rotationDeg: nextRotation,
    existingId: photo.id,
  });

  return {
    ...rotated,
    needsRetake: photo.needsRetake,
    retakeReason: photo.retakeReason,
  };
}

export function revokePhotoPreviewUrl(previewUrl: string | null | undefined): void {
  if (previewUrl && previewUrl.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(previewUrl);
    } catch {
      // ignore
    }
  }
}

/**
 * 전송 직전 전체 페이로드 크기를 검사한다.
 * - 3.5MB 이하: 현재 압축본(1600px / 0.8) 그대로 사용
 * - 3.5MB 초과: 1280px / 0.65로 일괄 재압축
 * - 재압축 후에도 3.5MB 초과 시 전송을 차단하고 안내 에러를 발생시킨다.
 */
function extractMimeFromDataUrl(
  dataUrl: string,
): 'image/jpeg' | 'image/png' | 'image/webp' {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,/i.exec(dataUrl);
  const found = match?.[1]?.toLowerCase();
  if (found === 'image/png' || found === 'image/webp') return found;
  return 'image/jpeg';
}

export async function prepareSeniorPhotosForUpload(
  photos: readonly SeniorPhotoItem[],
): Promise<{
  images: PreparedUploadImage[];
  totalPayloadBytes: number;
  recompressed: boolean;
}> {
  if (photos.length === 0) {
    throw new Error('확인할 계약서 사진을 먼저 찍거나 골라 주세요.');
  }

  const initialPayloadBytes = photos.reduce(
    (sum, item) => sum + base64ByteLength(item.dataUrl),
    0,
  );

  if (initialPayloadBytes <= MAX_TOTAL_PAYLOAD_BYTES) {
    return {
      images: photos.map((item) => ({
        base64Data: extractBase64FromDataUrl(item.dataUrl),
        mimeType: extractMimeFromDataUrl(item.dataUrl),
      })),
      totalPayloadBytes: initialPayloadBytes,
      recompressed: false,
    };
  }

  // 3.5MB 초과 → 1280px, 품질 0.65로 재압축 (기존 회전 각도 유지)
  const recompressedItems: PreparedUploadImage[] = [];
  let recompressedPayloadBytes = 0;

  for (const item of photos) {
    const rendered = await renderFileToCompressedJpeg(
      item.file,
      FALLBACK_MAX_DIMENSION,
      FALLBACK_JPEG_QUALITY,
      item.rotationDeg,
    );
    revokePhotoPreviewUrl(rendered.previewUrl);

    const base64Data = extractBase64FromDataUrl(rendered.dataUrl);
    recompressedPayloadBytes += base64Data.length;
    recompressedItems.push({
      base64Data,
      mimeType: 'image/jpeg',
    });
  }

  if (recompressedPayloadBytes > MAX_TOTAL_PAYLOAD_BYTES) {
    throw new Error(
      '사진 용량이 너무 커서 한 번에 보내기 어려워요. 사진 장수를 줄이거나 다시 찍어 주세요.',
    );
  }

  return {
    images: recompressedItems,
    totalPayloadBytes: recompressedPayloadBytes,
    recompressed: true,
  };
}
