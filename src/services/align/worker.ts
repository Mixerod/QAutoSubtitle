import { wordAligner, type AlignInput } from '../../core';

self.onmessage = (event: MessageEvent<AlignInput>): void => {
  self.postMessage(wordAligner.align(event.data));
};
