import { expect, test } from '@playwright/test';
import path from 'node:path';

test.describe('M5 Script Alignment', () => {
  test('aligns pasted script against recognized words and replaces transcript', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.goto('/');
    await page.getByRole('tab', { name: 'Căn script' }).click();
    await page.getByRole('button', { name: 'Căn theo âm thanh' }).click();
    await expect(page.getByText('Không có từ nào để căn. Nhận dạng trước.')).toBeVisible();

    await page.locator('header input[type="file"]').setInputFiles(path.resolve('tests/fixtures/ted_60.wav'));
    await page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' }).click();
    await expect(page.getByText('Đã nhận dạng xong')).toBeVisible();

    await page.getByLabel('Script').fill('Hello world\nUnmatched sentence');
    await page.getByRole('button', { name: 'Căn theo âm thanh' }).click();

    await expect(page.getByRole('cell', { name: 'Khớp', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Không khớp', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Thay thế transcript' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Thay thế transcript' }).click();

    await page.getByRole('tab', { name: 'Transcript' }).click();
    await expect(page.getByLabel('Nội dung dòng 1')).toHaveValue('Hello world');
    await expect(page.getByLabel('Nội dung dòng 2')).toHaveValue('Unmatched sentence');
  });
});
