import assert from 'node:assert/strict';

export async function checkIndexErrors(page, origin) {
  const params = new URLSearchParams({ sequence: 'ACGU&UGCA', structure: '((..&..))',
    subseqHighlights: '1:1-1:ff0000,1:2-2:0000ff,1:3-4:008000,2:1-2:ff00ff' });
  await page.goto(`${origin}/index.html?${params}`, { waitUntil: 'networkidle' });
  const start = page.locator('#startIndex1');
  await start.fill('3');
  await start.press('Enter');
  const dark = page.locator('#startIndex1Error');
  const banner = page.locator('#msg.error');
  await dark.waitFor();
  assert.match(await banner.innerText(), /incompatible with subsequence highlight/);
  await start.hover();
  await start.press('Tab');
  await dark.waitFor({ state: 'hidden' });
  assert.ok(await banner.isVisible(), 'The persistent error remains visible after focus leaves the index');

  const panel = page.getByRole('complementary', { name: 'Subsequence highlights' });
  await panel.locator('summary').click();
  const invalid = panel.locator('.highlight-item-main[aria-invalid="true"]');
  assert.deepEqual(await invalid.allTextContents(), ['Seq 1 : 1-1', 'Seq 1 : 2-2']);
  assert.ok(await invalid.first().evaluate(button => getComputedStyle(button).outlineStyle === 'solid'));
  await invalid.first().click();
  await page.locator('#subseqRange').fill('4-5');
  await page.locator('#subseqHighlightDialog button[value="ok"]').click();
  assert.deepEqual(await invalid.allTextContents(), ['Seq 1 : 2-2']);

  await page.getByRole('complementary', { name: 'Sequence and structure input' }).locator('summary').first().click();
  await start.fill('2');
  await start.press('Enter');
  await page.locator('#rendering-canvas svg').waitFor();
  assert.equal(await invalid.count(), 0);
  assert.equal(await page.locator('.section-error').count(), 0);
}
