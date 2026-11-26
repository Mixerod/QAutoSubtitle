import './styles/theme.css';
import './styles/base.css';
import type { Store } from '../state';
import { createLiveAnnouncer } from './a11y';
import { createAlignPanel } from './components/AlignPanel';
import { createCueTable } from './components/CueTable';
import { showDialog } from './components/Dialog';
import { createExportPanel, downloadExport } from './components/ExportPanel';
import { createStatusBar } from './components/StatusBar';
import { createStylePanel } from './components/StylePanel';
import { createToolbar } from './components/Toolbar';
import { createVideoPanel } from './components/VideoPanel';
import { el } from './dom';
import { getErrorDisplay } from './errorMessages';
import { bindKeyboardShortcuts } from './keyboard';

export interface MountDeps {
  readonly onSelectFile: (file: File) => void;
  readonly onClearStorage: () => void;
  readonly createId: () => string;
}

type TabId = 'transcript' | 'style' | 'align' | 'export';

export function mountApp(root: HTMLElement, store: Store, deps: MountDeps): () => void {
  const announcer = createLiveAnnouncer();
  const toolbar = createToolbar(store, deps.onSelectFile);
  const videoPanel = createVideoPanel(store, deps.onSelectFile);
  const cueTable = createCueTable(store, deps.createId);
  const stylePanel = createStylePanel(store, deps.onClearStorage);
  const alignPanel = createAlignPanel(store);
  const exportPanel = createExportPanel(store);

  const togglePlay = (): void => {
    const v = videoPanel.video;
    if (!store.getState().videoUrl) return;
    if (v.paused) {
      void v.play();
    } else {
      v.pause();
    }
  };

  const statusBar = createStatusBar(store, togglePlay);

  const tabs: readonly { id: TabId; label: string }[] = [
    { id: 'transcript', label: 'Transcript' },
    { id: 'style', label: 'Kiểu chữ' },
    { id: 'align', label: 'Căn script' },
    { id: 'export', label: 'Xuất' },
  ];

  let activeTab: TabId = 'transcript';
  const tabButtons = new Map<TabId, HTMLButtonElement>();
  const tabBar = el('div', { class: 'tab-bar', role: 'tablist' });
  const sideContent = el('div', { class: 'tab-content' }, cueTable);

  const renderTab = (next: TabId): void => {
    activeTab = next;
    for (const [id, btn] of tabButtons) {
      const selected = id === activeTab;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    }
    sideContent.innerHTML = '';
    if (activeTab === 'transcript') {
      sideContent.append(cueTable);
    } else if (activeTab === 'style') {
      sideContent.append(stylePanel);
    } else if (activeTab === 'align') {
      sideContent.append(alignPanel);
    } else {
      sideContent.append(exportPanel);
    }
  };

  for (const t of tabs) {
    const btn = el(
      'button',
      {
        type: 'button',
        class: t.id === activeTab ? 'tab-btn is-active' : 'tab-btn',
        role: 'tab',
        'aria-selected': t.id === activeTab ? 'true' : 'false',
      },
      t.label
    ) as HTMLButtonElement;
    btn.addEventListener('click', () => renderTab(t.id));
    tabButtons.set(t.id, btn);
    tabBar.append(btn);
  }

  const sidePane = el('aside', { class: 'side-pane' }, tabBar, sideContent);
  const workspace = el('main', { class: 'workspace' }, videoPanel.element, sidePane);
  const shell = el(
    'div',
    { class: 'app-shell' },
    toolbar,
    workspace,
    statusBar,
    announcer.element
  );

  root.innerHTML = '';
  root.append(shell);

  const unbindKeys = bindKeyboardShortcuts(store, {
    togglePlay,
    seekRelative: (delta) => {
      const s = store.getState();
      if (!s.videoUrl) return;
      const target = Math.max(0, Math.min(s.duration || Infinity, videoPanel.video.currentTime + delta));
      store.dispatch({ type: 'ui/seek', time: target });
    },
    jumpCue: (dir) => {
      const cues = store.getState().cuesHistory.present;
      if (cues.length === 0) return;
      const now = videoPanel.video.currentTime;
      const idx = cues.findIndex((c) => now >= c.start && now < c.end);
      let targetIdx = idx >= 0 ? idx + dir : dir > 0 ? 0 : cues.length - 1;
      targetIdx = Math.max(0, Math.min(cues.length - 1, targetIdx));
      const targetCue = cues[targetIdx];
      if (targetCue) {
        store.dispatch({ type: 'ui/seek', time: targetCue.start });
      }
    },
    openShortcuts: () => {
      showDialog({
        title: 'Phím tắt',
        body: 'Space: Phát/dừng · ←/→: Lùi/tới 5 giây · [/]: Dòng trước/sau · Ctrl+Z/Y: Hoàn tác · Ctrl+S: Xuất TXT có thời gian',
      });
    },
    quickExport: () => {
      downloadExport(store, 'txt-timed');
    },
  });

  const unsubStatus = store.subscribe(
    (s) => s.asrStatus,
    (status) => {
      if (status === 'done') announcer.announce('Đã nhận dạng xong');
      else if (status === 'error') {
        const err = store.getState().error;
        if (err) announcer.announce(getErrorDisplay(err.code).text);
      }
    }
  );

  const onBeforeUnload = (ev: BeforeUnloadEvent): void => {
    if (store.getState().dirty) {
      ev.preventDefault();
    }
  };
  window.addEventListener('beforeunload', onBeforeUnload);

  return () => {
    unbindKeys();
    unsubStatus();
    window.removeEventListener('beforeunload', onBeforeUnload);
  };
}
