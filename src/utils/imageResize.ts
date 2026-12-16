// 브라우저 전용 유틸 (URL.createObjectURL / Image / canvas 사용)
// 반드시 'use client' 컴포넌트에서만 import 할 것. 서버 파일(route.ts, gemini-config.ts)에서는 import 금지.

export interface ResizedImage {
  base64Data: string; // data URL 접두사 없는 순수 base64
  mimeType: 'image/jpeg';
}

const HEIC_EXT_REGEX = /\.(heic|heif)$/i;
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;

export async function resizeImageToBase64(
  file: File,
  maxDimension = 1600,
  quality = 0.8,
): Promise<ResizedImage> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('이 함수는 브라우저 환경에서만 사용할 수 있습니다.');
  }

  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    HEIC_EXT_REGEX.test(file.name);

  // 일부 브라우저(Windows/Android 등)에서 file.type이 빈 문자열로 들어올 수 있어 확장자도 보조 확인
  const isImage =
    file.type.startsWith('image/') ||
    (file.type === '' && (IMAGE_EXT_REGEX.test(file.name) || isHeic));

  if (!isImage || file.type === 'image/svg+xml') {
    throw new Error('사진 파일(JPG, PNG, WEBP 등)만 올릴 수 있어요.');
  }

  const safeMaxDim = Math.max(1, Math.floor(maxDimension));
  const safeQuality = Math.min(1, Math.max(0.1, quality));
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      const canvas = document.createElement('canvas');
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width <= 0 || height <= 0) {
          throw new Error(
            '이미지 크기를 확인할 수 없어요. 다른 파일로 시도해 주세요.',
          );
        }

        if (width > safeMaxDim || height > safeMaxDim) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * safeMaxDim) / width));
            width = safeMaxDim;
          } else {
            width = Math.max(1, Math.round((width * safeMaxDim) / height));
            height = safeMaxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas context를 생성할 수 없습니다.');
        }

        // 계약서 작은 글씨의 축소 시 가독성 유지
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // 투명 배경 PNG가 JPEG 변환 시 검은 배경이 되는 것을 방지
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', safeQuality);
        const commaIndex = dataUrl.indexOf(',');
        const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : '';

        if (!base64Data) {
          throw new Error('이미지 변환에 실패했습니다.');
        }

        resolve({ base64Data, mimeType: 'image/jpeg' });
      } catch (err) {
        reject(
          err instanceof Error
            ? err
            : new Error('이미지 처리 중 오류가 발생했습니다.'),
        );
      } finally {
        // iOS Safari 등에서 다중 업로드 시 캔버스 GPU 메모리 누적 방지
        canvas.width = 0;
        canvas.height = 0;
        cleanup();
      }
    };

    img.onerror = () => {
      cleanup();
      reject(
        new Error(
          isHeic
            ? 'HEIC 형식은 이 브라우저에서 바로 열리지 않아요. JPG나 PNG로 바꾸거나 스크린샷으로 올려 주세요.'
            : '이미지를 불러오지 못했어요. HEIC 형식이라면 JPG나 PNG로 바꾸거나 스크린샷으로 올려 주세요.',
        ),
      );
    };

    img.src = objectUrl;
  });
}
