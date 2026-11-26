import { findCueAt, indexCueEnds, styleToCss } from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';

export function createSubtitleOverlay(
  store: Store,
  video: HTMLVideoElement
): HTMLElement {
  const textBox = el('span', { class: 'subtitle-text' });
  const overlay = el('div', {
    class: 'subtitle-overlay',
    'aria-hidden': 'true',
  }, textBox);

  let cueEnds = indexCueEnds(store.getState().cuesHistory.present);
  store.subscribe(s => s.cuesHistory.present, cues => {
    cueEnds = indexCueEnds(cues);
  });

  let rafId: number | null = null;
  let lastText = '';

  const applyStyle = (): void => {
    const s = store.getState();
    if (!s.subtitlesVisible) {
      overlay.style.display = 'none';
      return;
    }
    overlay.style.display = 'block';
    const css = styleToCss(s.style, video.clientHeight || 480);
    overlay.style.top = css.top;
    overlay.style.bottom = css.bottom;
    overlay.style.textAlign = css.textAlign;

    textBox.style.fontFamily = css.fontFamily;
    textBox.style.fontSize = css.fontSize;
    textBox.style.color = css.color;
    textBox.style.fontWeight = css.fontWeight;
    textBox.style.fontStyle = css.fontStyle;
    textBox.style.textShadow = css.textShadow;
    textBox.style.backgroundColor = css.backgroundColor;
  };

  const renderAtTime = (timeSec: number): void => {
    const s = store.getState();
    if (!s.subtitlesVisible) {
      if (lastText !== '') {
        lastText = '';
        textBox.textContent = '';
        textBox.style.visibility = 'hidden';
      }
      return;
    }
    const cue = findCueAt(s.cuesHistory.present, timeSec, cueEnds);
    const nextText = cue ? cue.text : '';
    if (nextText !== lastText) {
      lastText = nextText;
      textBox.textContent = nextText;
      textBox.style.visibility = nextText.length > 0 ? 'visible' : 'hidden';
    }
  };

  const tick = (): void => {
    renderAtTime(video.currentTime);
    if (!video.paused && !video.ended) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  const stopRaf = (): void => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  video.addEventListener('play', () => {
    stopRaf();
    rafId = requestAnimationFrame(tick);
  });
  video.addEventListener('pause', () => {
    stopRaf();
    renderAtTime(video.currentTime);
  });
  video.addEventListener('ended', () => {
    stopRaf();
    renderAtTime(video.currentTime);
  });
  video.addEventListener('seeked', () => {
    renderAtTime(video.currentTime);
  });

  store.subscribe((s) => s.style, applyStyle);
  store.subscribe((s) => s.subtitlesVisible, () => {
    applyStyle();
    renderAtTime(video.currentTime);
  });
  store.subscribe((s) => s.cuesHistory.present, () => {
    renderAtTime(video.currentTime);
  });

  applyStyle();
  textBox.style.visibility = 'hidden';

  return overlay;
}
