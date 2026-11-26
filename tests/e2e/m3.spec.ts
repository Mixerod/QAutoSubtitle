import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('M3 Export', () => {
  test('disables export when empty and downloads valid SRT with BOM after transcribe', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.goto('/');
    await page.getByRole('tab', { name: 'Xuất' }).click();
    await expect(page.getByRole('button', { name: 'Tải xuống' })).toBeDisabled();
    await expect(page.getByText('Chưa có nội dung.')).toBeVisible();

    await page.locator('header input[type="file"]').setInputFiles(path.resolve('tests/fixtures/ted_60.wav'));
    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();
    await expect(page.getByRole('button', { name: 'Tải xuống' })).toBeEnabled();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Tải xuống' }).click(),
    ]);

    expect(download.suggestedFilename()).toBe('ted_60.srt');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    if (filePath) {
      const text = await fs.readFile(filePath, 'utf8');
      expect(text.startsWith('\uFEFF1\n00:00:00,000 --> 00:00:02,500')).toBe(true);
      expect(text).toContain('Hello world from fake transcriber.');
    }
  });
});
