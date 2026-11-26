import {
  DEFAULT_STYLE_CONFIG,
  getPresetStyle,
  isWcagAa,
  styleToCss,
  type StyleConfig,
  type StylePreset,
} from '../../core';
import type { Store } from '../../state';
import { el } from '../dom';

const PRESET_LIST: readonly { id: Exclude<StylePreset, 'custom'>; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'box', label: 'Box' },
  { id: 'yellow', label: 'Vàng' },
  { id: 'minimal', label: 'Tối giản' },
];

const FONT_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'Noto Sans, sans-serif', label: 'Noto Sans' },
  { value: 'Arial, sans-serif', label: 'Arial' },
  { value: '"Times New Roman", serif', label: 'Times New Roman' },
  { value: 'Verdana, sans-serif', label: 'Verdana' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Tahoma, sans-serif', label: 'Tahoma' },
];

export function createStylePanel(
  store: Store,
  onClearStorage: () => void
): HTMLElement {
  const presetGrid = el('div', { class: 'preset-grid' });
  const presetButtons = new Map<string, HTMLButtonElement>();

  for (const p of PRESET_LIST) {
    const previewCss = styleToCss(getPresetStyle(p.id), 320);
    const sample = el('span', { class: 'preset-sample' }, 'Aa');
    sample.style.color = previewCss.color;
    sample.style.textShadow = previewCss.textShadow;
    sample.style.backgroundColor = previewCss.backgroundColor;

    const btn = el(
      'button',
      {
        type: 'button',
        class: 'preset-card',
        'aria-label': p.label,
      },
      el('div', { class: 'preset-preview' }, sample),
      el('span', { class: 'preset-name' }, p.label)
    ) as HTMLButtonElement;
    btn.addEventListener('click', () => {
      store.dispatch({ type: 'style/preset', preset: p.id });
    });
    presetButtons.set(p.id, btn);
    presetGrid.append(btn);
  }

  const fontSelect = el('select', { class: 'select', 'aria-label': 'Font chữ' }) as HTMLSelectElement;
  for (const f of FONT_OPTIONS) {
    fontSelect.append(el('option', { value: f.value }, f.label));
  }
  fontSelect.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { fontFamily: fontSelect.value } });
  });

  const sizeRange = el('input', {
    type: 'range',
    min: '12',
    max: '72',
    step: '1',
    'aria-label': 'Cỡ chữ',
  }) as HTMLInputElement;
  const sizeNumber = el('input', {
    type: 'number',
    class: 'input style-num',
    min: '12',
    max: '72',
    'aria-label': 'Số cỡ chữ',
  }) as HTMLInputElement;
  const updateSize = (val: number): void => {
    const clamped = Math.max(12, Math.min(72, val));
    store.dispatch({
      type: 'style/patch',
      patch: { fontSizeMode: 'px', fontSizeValue: clamped },
    });
  };
  sizeRange.addEventListener('input', () => updateSize(Number(sizeRange.value)));
  sizeNumber.addEventListener('change', () => updateSize(Number(sizeNumber.value)));

  const colorInput = el('input', {
    type: 'color',
    class: 'color-swatch',
    'aria-label': 'Màu chữ',
  }) as HTMLInputElement;
  const colorHex = el('span', { class: 'color-hex' });
  colorInput.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { color: colorInput.value.toUpperCase() } });
  });

  const boldCheck = el('input', { type: 'checkbox', 'aria-label': 'Đậm' }) as HTMLInputElement;
  boldCheck.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { bold: boldCheck.checked } });
  });
  const italicCheck = el('input', { type: 'checkbox', 'aria-label': 'Nghiêng' }) as HTMLInputElement;
  italicCheck.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { italic: italicCheck.checked } });
  });

  const outlineCheck = el('input', { type: 'checkbox', 'aria-label': 'Viền chữ' }) as HTMLInputElement;
  outlineCheck.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { outlineEnabled: outlineCheck.checked } });
  });
  const outlineColor = el('input', {
    type: 'color',
    class: 'color-swatch',
    'aria-label': 'Màu viền',
  }) as HTMLInputElement;
  outlineColor.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { outlineColor: outlineColor.value.toUpperCase() } });
  });
  const outlineWidth = el('input', {
    type: 'range',
    min: '0',
    max: '4',
    step: '1',
    'aria-label': 'Độ dày viền',
  }) as HTMLInputElement;
  outlineWidth.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { outlineWidth: Number(outlineWidth.value) } });
  });

  const bgCheck = el('input', { type: 'checkbox', 'aria-label': 'Nền hộp' }) as HTMLInputElement;
  bgCheck.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { bgEnabled: bgCheck.checked } });
  });
  const bgColor = el('input', {
    type: 'color',
    class: 'color-swatch',
    'aria-label': 'Màu nền hộp',
  }) as HTMLInputElement;
  bgColor.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { bgColor: bgColor.value.toUpperCase() } });
  });
  const bgOpacity = el('input', {
    type: 'range',
    min: '0',
    max: '100',
    step: '5',
    'aria-label': 'Độ mờ nền',
  }) as HTMLInputElement;
  bgOpacity.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { bgOpacity: Number(bgOpacity.value) / 100 } });
  });

  const shadowCheck = el('input', { type: 'checkbox', 'aria-label': 'Đổ bóng' }) as HTMLInputElement;
  shadowCheck.addEventListener('change', () => {
    store.dispatch({ type: 'style/patch', patch: { shadow: shadowCheck.checked } });
  });

  const positionSelect = el('select', { class: 'select', 'aria-label': 'Vị trí' }) as HTMLSelectElement;
  positionSelect.append(
    el('option', { value: 'bottom' }, 'Dưới'),
    el('option', { value: 'top' }, 'Trên')
  );
  positionSelect.addEventListener('change', () => {
    store.dispatch({
      type: 'style/patch',
      patch: { position: positionSelect.value as StyleConfig['position'] },
    });
  });

  const marginRange = el('input', {
    type: 'range',
    min: '0',
    max: '25',
    step: '1',
    'aria-label': 'Khoảng cách lề',
  }) as HTMLInputElement;
  marginRange.addEventListener('input', () => {
    store.dispatch({ type: 'style/patch', patch: { marginPercent: Number(marginRange.value) } });
  });

  const alignSelect = el('select', { class: 'select', 'aria-label': 'Căn lề' }) as HTMLSelectElement;
  alignSelect.append(
    el('option', { value: 'left' }, 'Trái'),
    el('option', { value: 'center' }, 'Giữa'),
    el('option', { value: 'right' }, 'Phải')
  );
  alignSelect.addEventListener('change', () => {
    store.dispatch({
      type: 'style/patch',
      patch: { align: alignSelect.value as StyleConfig['align'] },
    });
  });

  const contrastWarning = el('div', { class: 'style-warning' }, 'Độ tương phản thấp');
  contrastWarning.style.display = 'none';

  const resetBtn = el('button', { type: 'button', class: 'btn' }, 'Khôi phục mặc định');
  resetBtn.addEventListener('click', () => {
    store.dispatch({ type: 'style/preset', preset: 'classic' });
  });

  const clearStorageBtn = el('button', { type: 'button', class: 'btn' }, 'Xóa dữ liệu đã lưu');
  clearStorageBtn.addEventListener('click', onClearStorage);

  const panel = el(
    'div',
    { class: 'style-panel' },
    presetGrid,
    contrastWarning,
    el(
      'div',
      { class: 'style-group' },
      el('div', { class: 'style-group-title' }, 'Chữ'),
      el('label', { class: 'style-row' }, el('span', {}, 'Font'), fontSelect),
      el('label', { class: 'style-row' }, el('span', {}, 'Cỡ chữ'), el('div', { class: 'style-inline' }, sizeRange, sizeNumber)),
      el('label', { class: 'style-row' }, el('span', {}, 'Màu chữ'), el('div', { class: 'style-inline' }, colorInput, colorHex)),
      el('div', { class: 'style-row' }, el('label', { class: 'style-check' }, boldCheck, 'Đậm'), el('label', { class: 'style-check' }, italicCheck, 'Nghiêng'))
    ),
    el(
      'div',
      { class: 'style-group' },
      el('div', { class: 'style-group-title' }, 'Viền và nền'),
      el('div', { class: 'style-row' }, el('label', { class: 'style-check' }, outlineCheck, 'Viền chữ'), el('div', { class: 'style-inline' }, outlineColor, outlineWidth)),
      el('div', { class: 'style-row' }, el('label', { class: 'style-check' }, bgCheck, 'Nền hộp'), el('div', { class: 'style-inline' }, bgColor, bgOpacity)),
      el('div', { class: 'style-row' }, el('label', { class: 'style-check' }, shadowCheck, 'Đổ bóng'))
    ),
    el(
      'div',
      { class: 'style-group' },
      el('div', { class: 'style-group-title' }, 'Vị trí'),
      el('label', { class: 'style-row' }, el('span', {}, 'Vị trí'), positionSelect),
      el('label', { class: 'style-row' }, el('span', {}, 'Lề (%)'), marginRange),
      el('label', { class: 'style-row' }, el('span', {}, 'Căn lề'), alignSelect)
    ),
    el('div', { class: 'style-footer' }, resetBtn, clearStorageBtn)
  );

  const sync = (): void => {
    const s = store.getState().style;
    for (const [id, btn] of presetButtons) {
      btn.classList.toggle('is-active', s.preset === id);
    }
    fontSelect.value = s.fontFamily;
    const px = s.fontSizeMode === 'px' ? s.fontSizeValue : Math.round((480 * s.fontSizeValue) / 100);
    sizeRange.value = String(px);
    sizeNumber.value = String(px);
    colorInput.value = s.color;
    colorHex.textContent = s.color;
    boldCheck.checked = s.bold;
    italicCheck.checked = s.italic;
    outlineCheck.checked = s.outlineEnabled;
    outlineColor.value = s.outlineColor;
    outlineWidth.value = String(s.outlineWidth);
    bgCheck.checked = s.bgEnabled;
    bgColor.value = s.bgColor;
    bgOpacity.value = String(Math.round(s.bgOpacity * 100));
    shadowCheck.checked = s.shadow;
    positionSelect.value = s.position;
    marginRange.value = String(s.marginPercent);
    alignSelect.value = s.align;

    const bgRef = s.bgEnabled ? s.bgColor : '#1C1C1A';
    const ok = isWcagAa(s.color, bgRef);
    contrastWarning.style.display = ok ? 'none' : 'block';
  };

  store.subscribe((s) => s.style, sync);
  sync();
  void DEFAULT_STYLE_CONFIG;

  return panel;
}
