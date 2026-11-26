import { describe, expect, it } from 'vitest';
import { FakeTranscriber } from './fakeTranscriber';
import type { TranscribeEvent, Transcriber } from './transcriber';

function runTranscriberContract(create: () => Transcriber): void {
  describe('Transcriber contract', () => {
    it('loads model, reports progress, emits chunks and done', async () => {
      const transcriber = create();
      const loadPcts: number[] = [];
      await transcriber.load('whisper-tiny', (pct) => loadPcts.push(pct));
      expect(loadPcts.length).toBeGreaterThan(0);

      const events: TranscribeEvent[] = [];
      const audio = new Float32Array(16000);
      await transcriber.transcribe(audio, { language: 'english', wantWords: true }, (e) => {
        events.push(e);
      });

      expect(events.some((e) => e.type === 'chunk')).toBe(true);
      expect(events.some((e) => e.type === 'progress')).toBe(true);
      expect(events[events.length - 1]?.type).toBe('done');
    });

    it('supports cancel during transcription', async () => {
      const transcriber = create();
      await transcriber.load('whisper-tiny', () => {});
      const audio = new Float32Array(16000);
      const promise = transcriber.transcribe(audio, { language: 'english', wantWords: true }, () => {});
      transcriber.cancel();
      await expect(promise).rejects.toThrow();
    });
  });
}

runTranscriberContract(() => new FakeTranscriber());
