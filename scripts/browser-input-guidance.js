import assert from 'node:assert/strict';

export async function checkInputGuidance(page) {
  const prompt = page.locator('.canvas-prompt');
  const sequence = page.locator('#sequence'), structure = page.locator('#structure');
  const svg = page.locator('#rendering-canvas svg');
  await prompt.waitFor();
  assert.match(await prompt.innerText(), /RNA sequence\nand its interaction structure/);
  const style = await prompt.evaluate(element => {
    const actual = getComputedStyle(element);
    const heading = getComputedStyle(document.querySelector('.section-header'));
    return { color: actual.color, weight: Number(actual.fontWeight),
      scale: parseFloat(actual.fontSize) / parseFloat(heading.fontSize) };
  });
  assert.equal(style.color, 'rgb(22, 97, 125)');
  assert.ok(style.weight >= 700 && style.scale >= 2, `Canvas prompt weight ${style.weight}, heading size ratio ${style.scale}`);
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 640 });
  assert.ok(await prompt.evaluate(element => element.scrollHeight <= element.clientHeight &&
    element.getBoundingClientRect().bottom <= document.getElementById('viewControlsPanel').getBoundingClientRect().top + 1),
  'The complete prompt fits above the open controls on a phone');
  await page.setViewportSize(viewport);

  await sequence.fill('ACGU');
  await sequence.press('Tab');
  assert.match(await prompt.innerText(), /structure\nin dot-bracket notation/);
  await structure.fill('....');
  await structure.press('Tab');
  await svg.waitFor();
  assert.equal(await prompt.count(), 0);
  await structure.fill('..');
  await structure.press('Tab');
  await prompt.waitFor();
  assert.match(await prompt.innerText(), /input is inconsistent/);
  assert.equal(await svg.count(), 0);
  await structure.fill('....');
  await structure.press('Tab');
  await svg.waitFor();
  await checkFoldedProfileError(page);
  await page.getByRole('button', { name: 'Clear Input Fields' }).click();
  await prompt.waitFor();
  assert.match(await prompt.innerText(), /RNA sequence/);
  assert.equal(await svg.count(), 0);
}

async function checkFoldedProfileError(page) {
  const inputs = page.getByRole('complementary', { name: 'Sequence and structure input' });
  const profiles = page.getByRole('complementary', { name: 'Probability profiles' });
  const profileHeading = profiles.locator('summary');
  await profileHeading.click();
  await page.locator('#profileIdxRef1').selectOption('start');
  await page.locator('#profileData1').fill('1 0.4');
  await inputs.locator('summary').first().click();
  const start = page.locator('#startIndex1');
  await start.fill('10');
  await start.press('Tab');
  const marker = profileHeading.getByRole('img', { name: /input error/i });
  await marker.waitFor();
  await marker.locator('svg').hover();
  const tooltip = marker.locator('[role="tooltip"]');
  await tooltip.waitFor();
  assert.match(await tooltip.innerText(), /profile index 1/i);
  assert.ok(await tooltip.evaluate(element => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    return parseFloat(style.fontSize) > parseFloat(getComputedStyle(element.closest('summary')).fontSize) &&
      style.backgroundColor === getComputedStyle(document.getElementById('msg')).backgroundColor &&
      box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
  }), 'The section tooltip is larger than the heading and uses the error banner background');
  await page.keyboard.press('Escape');
  await tooltip.waitFor({ state: 'hidden' });
  assert.equal(await profiles.locator('details').evaluate(panel => panel.open), false);
  assert.equal(await inputs.locator('summary .section-error').count(), 1);
  assert.match(await page.locator('.canvas-prompt').innerText(), /inconsistent/);
  await profileHeading.click();
  await page.locator('#profileClearBtn').click();
  await page.locator('#rendering-canvas svg').waitFor();
  assert.equal(await page.locator('.section-error').count(), 0);
  await inputs.locator('summary').first().click();
}
