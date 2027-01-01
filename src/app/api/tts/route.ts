import { NextResponse, type NextRequest } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

// Next.js 16 (cacheComponents: true)에서는 POST Route Handler가 기본적으로
// Node.js 런타임 + 요청별 동적 실행(ƒ)으로 동작하며, runtime/dynamic export는 비호환됨.
export const maxDuration = 20;

const DEFAULT_VOICE_KO = 'ko-KR-SunHiNeural';
const DEFAULT_RATE_KO = '-10%';
const DEFAULT_VOICE_EN = 'en-US-JennyNeural';
const DEFAULT_RATE_EN = '-8%';
const MAX_TTS_CHARS = 1_500;
const TTS_TIMEOUT_MS = 12_000;
const CONNECTION_TIMEOUT_MS = 6_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * 마크다운 기호와 이모지를 제거하고 자연스러운 한국어 낭독용 평문으로 정리한다.
 */
function sanitizeTtsText(raw: string): string {
  const cleaned = raw
    // 이모지·변형 선택자·ZWJ 제거
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ')
    // 마크다운 헤더·볼드·기울임·인용·코드·괄호 기호 정리
    .replace(/[*#_~`>|[\]]+/g, ' ')
    // 줄 앞 불릿 하이픈이나 구분선 하이픈 정리
    .replace(/(?:^|\n)\s*[-•·]+\s*/g, ' ')
    .replace(/\s+-\s+/g, ' ')
    // 줄바꿈을 자연스러운 문장 멈춤으로 변환
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (cleaned.length <= MAX_TTS_CHARS) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, MAX_TTS_CHARS);
  const lastBreak = Math.max(
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('다. '),
    sliced.lastIndexOf('요. '),
    sliced.lastIndexOf(' '),
  );
  return (lastBreak > MAX_TTS_CHARS * 0.7 ? sliced.slice(0, lastBreak) : sliced).trim();
}

/**
 * msedge-tts 내부 SSML 템플릿에 안전하게 삽입되도록 XML 특수문자를 이스케이프한다.
 */
function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function synthesizeMp3Buffer(
  ssmlSafeText: string,
  lang: 'ko' | 'en' = 'ko',
): Promise<Buffer> {
  const voice = lang === 'en' ? DEFAULT_VOICE_EN : DEFAULT_VOICE_KO;
  const rate = lang === 'en' ? DEFAULT_RATE_EN : DEFAULT_RATE_KO;
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: CONNECTION_TIMEOUT_MS,
    synthesisTimeoutMs: TTS_TIMEOUT_MS,
  });

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    return await new Promise<Buffer>((resolve, reject) => {
      let settled = false;
      const chunks: Buffer[] = [];

      const finishReject = (err: Error) => {
        if (settled) return;
        settled = true;
        if (timeoutId) clearTimeout(timeoutId);
        reject(err);
      };

      const finishResolve = (buf: Buffer) => {
        if (settled) return;
        settled = true;
        if (timeoutId) clearTimeout(timeoutId);
        resolve(buf);
      };

      timeoutId = setTimeout(() => {
        try {
          tts.close();
        } catch {
          // ignore
        }
        finishReject(new Error(`Edge TTS timed out after ${TTS_TIMEOUT_MS}ms`));
      }, TTS_TIMEOUT_MS);

      tts
        .setMetadata(
          voice,
          OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
        )
        .then(() => {
          if (settled) return;
          const { audioStream } = tts.toStream(ssmlSafeText, {
            rate,
          });

          audioStream.on('data', (chunk: Buffer | Uint8Array) => {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          });

          audioStream.once('end', () => {
            const combined = Buffer.concat(chunks);
            if (combined.byteLength === 0) {
              finishReject(new Error('No audio bytes received from Edge TTS'));
              return;
            }
            finishResolve(combined);
          });

          audioStream.once('error', (streamErr: Error) => {
            finishReject(streamErr);
          });
        })
        .catch((err: unknown) => {
          finishReject(
            err instanceof Error ? err : new Error('Edge TTS setup failed'),
          );
        });
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: '잘못된 요청 형식입니다.' },
      { status: 400 },
    );
  }

  if (!isRecord(body) || typeof body.text !== 'string') {
    return NextResponse.json(
      { error: '읽을 텍스트를 전달해 주세요.' },
      { status: 400 },
    );
  }

  const cleanedText = sanitizeTtsText(body.text);
  if (!cleanedText) {
    return NextResponse.json(
      { error: '읽을 내용이 비어 있습니다.' },
      { status: 400 },
    );
  }

  const lang: 'ko' | 'en' = body.lang === 'en' ? 'en' : 'ko';

  try {
    const ssmlSafeText = escapeXmlForSsml(cleanedText);
    const mp3Buffer = await synthesizeMp3Buffer(ssmlSafeText, lang);

    return new NextResponse(new Uint8Array(mp3Buffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(mp3Buffer.byteLength),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.warn('[Playn TTS] Edge TTS 생성 실패:', error);
    return NextResponse.json(
      { error: '음성을 준비하는 중 문제가 발생했습니다.' },
      { status: 502 },
    );
  }
}
