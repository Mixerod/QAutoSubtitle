import { expect, test } from '@playwright/test';
import path from 'node:path';

test.describe('M6 Burn MP4 & Re-transcribe Guard', () => {
  test('confirms before overwriting existing cues on re-transcribe', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.goto('/');
    await page.locator('header input[type="file"]').setInputFiles(path.resolve('tests/fixtures/ted_60.wav'));
    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();

    const firstRow = page.locator('.cue-row').first();
    await expect(firstRow).toBeVisible();
    await firstRow.locator('textarea').fill('Edited cue text');
    await firstRow.locator('textarea').blur();

    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Nhận dạng lại video?');

    await dialog.getByRole('button', { name: 'Hủy' }).click();
    await expect(dialog).toBeHidden();
    await expect(firstRow.locator('textarea')).toHaveValue('Edited cue text');

    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Nhận dạng lại' }).click();
    await expect(firstRow.locator('textarea')).toHaveValue('Hello world from fake transcriber.');
  });

  test('shows MP4 burn section with re-encode warning and proper disabled state', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.goto('/');
    await page.getByRole('tab', { name: 'Xuất' }).click();
    await expect(page.getByText('Video sẽ được mã hóa lại, chất lượng có thể thay đổi')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xuất MP4' })).toBeDisabled();

    await page
      .locator('header input[type="file"]')
      .setInputFiles(path.resolve('tests/fixtures/gestalt_language_english.mp4'));
    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();

    await page.getByRole('tab', { name: 'Xuất' }).click();
    await expect(page.getByRole('button', { name: 'Xuất MP4' })).toBeEnabled();
  });
});
