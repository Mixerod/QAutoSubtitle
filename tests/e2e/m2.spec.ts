import { expect, test } from '@playwright/test';
import path from 'node:path';

test.describe('M2 Style, Overlay & Autosave', () => {
  test('switches presets, toggles subtitles, warns on low contrast, and restores autosaved cues', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const fileInput = page.locator('header input[type="file"]');
    await fileInput.setInputFiles(path.resolve('tests/fixtures/ted_60.wav'));
    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();

    await expect(page.getByLabel('Nội dung dòng 1')).toHaveValue(
      'Hello world from fake transcriber.'
    );

    await page.getByRole('tab', { name: 'Kiểu chữ' }).click();
    await page.getByRole('button', { name: 'Vàng' }).click();

    const overlayText = page.locator('.subtitle-text');
    await expect(overlayText).toHaveCSS('color', 'rgb(255, 230, 0)');

    await page.getByRole('checkbox', { name: 'Nền hộp' }).check();
    await page.getByLabel('Màu chữ').fill('#333333');
    await page.getByLabel('Màu chữ').dispatchEvent('input');
    await expect(page.getByText('Độ tương phản thấp')).toBeVisible();

    await page.getByRole('button', { name: 'Bật tắt phụ đề' }).click();
    await expect(page.locator('.subtitle-overlay')).toBeHidden();
    await page.getByRole('button', { name: 'Bật tắt phụ đề' }).click();
    await expect(page.locator('.subtitle-overlay')).toBeVisible();

    await expect(page.getByText(/Đã lưu lúc \d{2}:\d{2}/)).toBeVisible({ timeout: 5000 });

    await page.reload();
    await expect(page.getByLabel('Nội dung dòng 1')).toHaveValue(
      'Hello world from fake transcriber.'
    );
  });
});
