import { expect, test } from '@playwright/test';
import path from 'node:path';

test.describe('M1 UI & Transcript Flow', () => {
  test('renders light-only UI, defaults to English without autodetect, transcribes and edits cues', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __USE_FAKE_ASR__?: boolean }).__USE_FAKE_ASR__ = true;
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const langSelect = page.getByLabel('Ngôn ngữ');
    await expect(langSelect).toHaveValue('english');
    const options = await langSelect.locator('option').allTextContents();
    expect(options.some((o) => /tự nhận diện|auto/i.test(o))).toBe(false);

    const transcribeBtn = page.getByRole('banner').getByRole('button', { name: 'Nhận dạng' });
    await expect(transcribeBtn).toBeDisabled();

    const fileInput = page.locator('header input[type="file"]');
    await fileInput.setInputFiles(path.resolve('tests/fixtures/ted_60.wav'));

    await expect(transcribeBtn).toBeEnabled();
    await transcribeBtn.click();

    const firstText = page.getByLabel('Nội dung dòng 1');
    const secondText = page.getByLabel('Nội dung dòng 2');
    await expect(firstText).toHaveValue('Hello world from fake transcriber.');
    await expect(secondText).toHaveValue('Testing subtitle tool.');
    await firstText.fill('Updated line one');
    await firstText.blur();
    await expect(firstText).toHaveValue('Updated line one');

    await page.getByText('Subtitle Tool').click();
    await page.keyboard.press('Control+z');
    await expect(firstText).toHaveValue('Hello world from fake transcriber.');

    for (const vp of [
      { width: 1280, height: 720 },
      { width: 960, height: 720 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false);
    }
  });
});
