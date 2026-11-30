import assert from 'node:assert/strict';

export async function checkExampleDropdownOverlay(page) {
  const dropdown = page.locator('#exampleDropdown');
  const trigger = page.locator('#exampleDropdownTrigger');
  const options = page.locator('#exampleDropdownOptions');
  const sequence = page.locator('#sequence');
  const before = await sequence.boundingBox();
  const label = await page.locator('#exampleDropdownLabel').boundingBox();
  const guide = await page.locator('[data-help-video="choose-example"]').boundingBox();
  const menu = await trigger.boundingBox();
  assert.ok(label.x < guide.x && guide.x < menu.x && guide.y < menu.y + menu.height &&
    menu.y < label.y + label.height, 'The example label, video guide and dropdown share a row');
  const clear = page.getByRole('button', { name: 'Clear Input Fields' });
  assert.match(await clear.getAttribute('title'), /clear/i);
  const help = page.getByRole('link', { name: 'Help & Documentation', exact: true });
  assert.equal(await help.getAttribute('href'), 'README.html');
  const clearBox = await clear.boundingBox(), helpBox = await help.boundingBox();
  const row = await page.locator('.input-actions').boundingBox();
  assert.ok(Math.abs(clearBox.width - helpBox.width) <= 1 && Math.abs(clearBox.height - helpBox.height) <= 1,
    'Clear and Help have matching dimensions');
  assert.ok(Math.abs(clearBox.x - row.x) <= 1 && Math.abs(helpBox.x + helpBox.width - row.x - row.width) <= 1,
    'Clear and Help align with opposite edges of the input panel');
  assert.ok(clearBox.x < helpBox.x && Math.abs(clearBox.y - helpBox.y) < 2 && clearBox.y >= menu.y + menu.height,
    'Clear and Help follow the example menu on the next row');

  // The native open property changes before its queued toggle event updates Vue.
  const opened = dropdown.evaluate(element => new Promise(resolve =>
    element.addEventListener('toggle', () => resolve(element.open), { once: true })));
  await trigger.click();
  assert.equal(await opened, true, 'The open toggle has reached the application');

  const after = await sequence.boundingBox();
  const optionBounds = await options.boundingBox();
  const optionPosition = await options.evaluate(element => getComputedStyle(element).position);
  assert.ok(before && after && optionBounds, 'Example menu and sequence input must have measurable bounds');
  assert.equal(after.y, before.y, 'Opening examples must not move sequence inputs');
  assert.equal(optionPosition, 'absolute', 'Example choices must overlay the form');
  assert.ok(optionBounds.y + optionBounds.height > after.y, 'Open choices must extend over the stable form');

  await dropdown.press('Escape');
  await page.waitForFunction(() => !document.getElementById('exampleDropdown')?.open);
}
