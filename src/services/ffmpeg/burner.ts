import { FFmpeg } from '@ffmpeg/ffmpeg';
import { AppError } from '../../core';

const FFMPEG_CACHE_NAME = 'qautosubtitle-ffmpeg-v1';
const CORE_BASE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm';
const FONT_BASE_URL = 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSans';

export type BurnEvent =
  | { readonly type: 'loading'; readonly pct: number }
  | { readonly type: 'burning'; readonly pct: number };

export interface VideoBurner {
  burn(videoFile: File, assContent: string, onEvent: (ev: BurnEvent) => void): Promise<Blob>;
  cancel(): void;
}

async function fetchCachedBytes(url: string): Promise<Uint8Array> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(FFMPEG_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached && cached.ok) {
        return new Uint8Array(await cached.arrayBuffer());
      }
      const resp = await fetch(url);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${url}`);
      }
      await cache.put(url, resp.clone());
      return new Uint8Array(await resp.arrayBuffer());
    } catch {
      const resp = await fetch(url);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${url}`);
      }
      return new Uint8Array(await resp.arrayBuffer());
    }
  }
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  return new Uint8Array(await resp.arrayBuffer());
}

export async function clearFfmpegCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(FFMPEG_CACHE_NAME);
  } catch {
    return;
  }
}

export class FfmpegVideoBurner implements VideoBurner {
  private ffmpeg: FFmpeg | null = null;
  private cancelled = false;
  private fontsLoaded = false;

  async burn(
    videoFile: File,
    assContent: string,
    onEvent: (ev: BurnEvent) => void
  ): Promise<Blob> {
    this.cancelled = false;
    let coreURL: string | null = null;
    let wasmURL: string | null = null;

    try {
      const ffmpeg = this.ffmpeg ?? new FFmpeg();
      this.ffmpeg = ffmpeg;

      if (!ffmpeg.loaded) {
        onEvent({ type: 'loading', pct: 10 });
        const [coreBytes, wasmBytes] = await Promise.all([
          fetchCachedBytes(`${CORE_BASE_URL}/ffmpeg-core.js`),
          fetchCachedBytes(`${CORE_BASE_URL}/ffmpeg-core.wasm`),
        ]);
        if (this.cancelled) {
          throw new AppError('BURN_CANCELLED', 'Burn cancelled');
        }
        onEvent({ type: 'loading', pct: 60 });

        coreURL = URL.createObjectURL(new Blob([new Uint8Array(coreBytes)], { type: 'text/javascript' }));
        wasmURL = URL.createObjectURL(new Blob([new Uint8Array(wasmBytes)], { type: 'application/wasm' }));

        await ffmpeg.load({
          coreURL,
          wasmURL,
        });
        onEvent({ type: 'loading', pct: 80 });
      }

      if (this.cancelled) {
        throw new AppError('BURN_CANCELLED', 'Burn cancelled');
      }

      if (!this.fontsLoaded) {
        const [regularFont, boldFont] = await Promise.all([
          fetchCachedBytes(`${FONT_BASE_URL}/NotoSans-Regular.ttf`),
          fetchCachedBytes(`${FONT_BASE_URL}/NotoSans-Bold.ttf`),
        ]);
        if (this.cancelled) {
          throw new AppError('BURN_CANCELLED', 'Burn cancelled');
        }
        try {
          await ffmpeg.createDir('/fonts');
        } catch {
          void 0;
        }
        await ffmpeg.writeFile('/fonts/NotoSans-Regular.ttf', regularFont);
        await ffmpeg.writeFile('/fonts/NotoSans-Bold.ttf', boldFont);
        this.fontsLoaded = true;
      }

      onEvent({ type: 'loading', pct: 100 });
      onEvent({ type: 'burning', pct: 0 });

      const onProgress = ({ progress }: { progress: number }): void => {
        if (this.cancelled) return;
        const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
        onEvent({ type: 'burning', pct });
      };
      ffmpeg.on('progress', onProgress);

      try {
        const videoBytes = new Uint8Array(await videoFile.arrayBuffer());
        await ffmpeg.writeFile('input.mp4', videoBytes);
        await ffmpeg.writeFile('sub.ass', assContent);

        const exitCode = await ffmpeg.exec([
          '-i',
          'input.mp4',
          '-vf',
          'ass=sub.ass:fontsdir=/fonts',
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          '23',
          '-c:a',
          'copy',
          '-movflags',
          '+faststart',
          'output.mp4',
        ]);

        if (this.cancelled) {
          throw new AppError('BURN_CANCELLED', 'Burn cancelled');
        }
        if (exitCode !== 0) {
          throw new AppError('BURN_FAILED', `FFmpeg exited with code ${exitCode}`);
        }

        const outData = await ffmpeg.readFile('output.mp4');
        if (typeof outData === 'string') {
          throw new AppError('BURN_FAILED', 'Unexpected string output from FFmpeg');
        }
        onEvent({ type: 'burning', pct: 100 });
        return new Blob([new Uint8Array(outData)], { type: 'video/mp4' });
      } finally {
        ffmpeg.off('progress', onProgress);
        await Promise.allSettled([
          ffmpeg.deleteFile('input.mp4'),
          ffmpeg.deleteFile('sub.ass'),
          ffmpeg.deleteFile('output.mp4'),
        ]);
      }
    } catch (error) {
      if (this.cancelled || (error instanceof AppError && error.code === 'BURN_CANCELLED')) {
        throw new AppError('BURN_CANCELLED', 'Burn cancelled', error);
      }
      if (error instanceof AppError) {
        throw error;
      }
      if (!this.ffmpeg?.loaded) {
        throw new AppError('FFMPEG_LOAD_FAILED', 'Failed to load FFmpeg', error);
      }
      throw new AppError('BURN_FAILED', 'Failed to burn subtitles', error);
    } finally {
      if (coreURL) URL.revokeObjectURL(coreURL);
      if (wasmURL) URL.revokeObjectURL(wasmURL);
    }
  }

  cancel(): void {
    this.cancelled = true;
    this.fontsLoaded = false;
    this.ffmpeg?.terminate();
    this.ffmpeg = null;
  }
}
