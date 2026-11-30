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
  await page.getByRole('button', { name: 'Clear Input Fields' }).click();
  await prompt.waitFor();
  assert.match(await prompt.innerText(), /RNA sequence/);
  assert.equal(await svg.count(), 0);
}
