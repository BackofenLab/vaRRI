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

  await checkRegionAndMutationErrors(page, origin);
}

async function checkRegionAndMutationErrors(page, origin) {
  const params = new URLSearchParams({ sequence: 'ACGU&UGCA', structure: '((..&..))',
    subseqHighlights: '1:1-1:ff0000', regionHighlights: '1-1&1-2:f00,3-4&1-1:0f0,3-4&3-4:00f',
    mutations: '1:3A:f00,1:1G:0f0,2:1A:00f', backgroundhighlighting: 'region' });
  await page.goto(`${origin}/index.html?${params}`, { waitUntil: 'networkidle' });
  const canvas = page.locator('#rendering-canvas svg');
  await canvas.waitFor();
  async function setStart(strand, value) {
    const field = page.locator('#startIndex' + strand);
    await field.fill(value);
    await field.press('Enter');
  }
  await setStart(1, '2');
  await setStart(2, '2');

  const invalid = '.highlight-item-main[aria-invalid="true"]';
  const regions = page.getByRole('complementary', { name: 'Region highlights' });
  const mutations = page.getByRole('complementary', { name: 'Point mutations' });
  const badRegions = regions.locator(invalid), badMutations = mutations.locator(invalid);
  assert.deepEqual(await page.locator('#highlight-list').locator(invalid).allTextContents(), ['Seq 1 : 1-1']);
  assert.deepEqual(await badRegions.allTextContents(), ['1-1&1-2', '3-4&1-1']);
  assert.deepEqual(await badMutations.allTextContents(), ['Seq 1 : A1G', 'Seq 2 : U1A']);
  const regionMarker = regions.locator('summary .section-error');
  const mutationMarker = mutations.locator('summary .section-error');
  assert.match(await regionMarker.getAttribute('aria-label'), /3-4&1-1/);
  assert.match(await mutationMarker.getAttribute('aria-label'), /Start index 2.*mutation at 1/);

  await regions.locator('summary').click();
  const firstRegion = regions.getByRole('button', { name: '1-1&1-2', exact: true });
  assert.match(await firstRegion.getAttribute('title'), /Start index 1.*Start index 2/s);
  assert.ok(await regions.locator('.generated .highlight-item-main').isDisabled());
  await assertErrorOutline(firstRegion);
  await badRegions.last().click();
  await page.locator('#region2').fill('2-3');
  await page.locator('#regionHighlightDialog button[value="ok"]').click();
  assert.deepEqual(await badRegions.allTextContents(), ['1-1&1-2']);

  await mutations.locator('summary').click();
  await assertErrorOutline(badMutations.first());
  await badMutations.first().click();
  await page.locator('#mutationPosition').fill('4');
  await page.locator('#mutationDialog button[value="ok"]').click();
  assert.deepEqual(await badMutations.allTextContents(), ['Seq 2 : U1A']);

  await page.getByRole('complementary', { name: 'Sequence and structure input' }).locator('summary').first().click();
  await setStart(2, '1');
  assert.equal(await mutationMarker.count(), 0);
  assert.equal(await badMutations.count(), 0);
  assert.deepEqual(await badRegions.allTextContents(), ['1-1&1-2']);
  assert.doesNotMatch(await badRegions.first().getAttribute('title'), /Start index 2/);
  await setStart(1, '1');
  await canvas.waitFor();
  assert.equal(await page.locator(invalid).count(), 0);
  assert.equal(await page.locator('.section-error').count(), 0);
}

async function assertErrorOutline(row) {
  const outline = await row.evaluate(button => {
    const { outlineStyle, outlineColor } = getComputedStyle(button);
    return [outlineStyle, outlineColor];
  });
  assert.deepEqual(outline, ['solid', 'rgb(180, 35, 24)']);
}
