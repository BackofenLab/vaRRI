import { pathToFileURL } from 'node:url';
// Exercise real Vue controls and native modules, without a development build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, firefox } from 'playwright';
import { checkPNGDialog, checkPNGResize } from './browser-png-export.js';
import { exercisePositionControlsUI } from './browser-position-ui.js';
import { exerciseTextAnnotationUI } from './browser-text-ui.js';
import { exerciseSequenceNames } from './browser-sequence-names.js';
import { checkFastaInput } from './browser-fasta-input.js';
import { checkInputGuidance } from './browser-input-guidance.js';
import { checkIndexErrors } from './browser-index-errors.js';
import { exerciseLeftVideoGuides } from './browser-left-video-guides.js';
import { checkInputHighlights } from './browser-input-highlights.js';
import { checkCrossingRriExample } from './browser-crossing-rri.js';
import { checkJSONFiles } from './browser-json-files.js';
import { checkExampleDropdownOverlay } from './browser-example-dropdown.js';
import { exerciseActionVideoPreviews } from './browser-help-videos.js';
import { exercisePositionVideos } from './browser-position-videos.js';
const root = path.resolve(import.meta.dirname, '..');
const catalog = await import(pathToFileURL(path.join(root, 'example-data.js')).href);
const examples = catalog.default || catalog;
const browserType = process.argv.includes('--firefox') ? firefox : chromium;
const outputName = browserType === firefox ? 'ui-firefox' : 'ui';
const output = path.join(root, 'output/playwright', outputName + (process.env.VARRI_BROWSER_CHANNEL ? '-channel' : ''));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.webm': 'video/webm', '.vtt': 'text/vtt' };

async function serve() {
  const server = http.createServer((request, response) => {
    const target = path.resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://local').pathname));
    if (!target.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    fs.readFile(target, (error, content) => {
      response.writeHead(error ? 404 : 200, { 'Content-Type': mime[path.extname(target)] || 'text/plain' });
      response.end(error ? 'Not found' : content);
    });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

const ready = page => page.waitForFunction(() =>
  document.getElementById('rendering-canvas')?.style.visibility !== 'hidden' &&
  document.querySelector('#rendering-canvas circle[node_type="nucleotide"]'));

async function openPanel(page, selector) {
  const details = page.locator(selector).locator('xpath=ancestor::details[1]');
  if (await details.count() && !(await details.evaluate(element => element.open))) {
    await details.locator('summary').first().click();
  }
}

async function annotationCrud(page, fixture) {
  await openPanel(page, fixture.add);
  await page.locator(fixture.add).click();
  for (const [id, value] of Object.entries(fixture.fields)) await page.locator('#' + id).fill(value);
  await page.locator(`${fixture.dialog} button[value="ok"]`).click();
  await page.waitForFunction(selector => document.querySelectorAll(selector).length === 1, fixture.items);
  await ready(page);
  await page.locator(fixture.items + ' .highlight-item-main').click();
  await page.locator('#' + fixture.edit[0]).fill(fixture.edit[1]);
  await page.locator(`${fixture.dialog} button[value="ok"]`).click();
  await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.textContent.includes(text),
    { selector: fixture.items, text: fixture.expected });
  await ready(page);
}

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const server = await serve();
  let browser, page;
  let phase = 'browser startup';
  const errors = [];
  try {
    browser = await browserType.launch({ headless: true,
      ...(process.env.VARRI_BROWSER_CHANNEL ? { channel: process.env.VARRI_BROWSER_CHANNEL } : {}),
      ...(process.env.VARRI_BROWSER_PATH ? { executablePath: process.env.VARRI_BROWSER_PATH } : {}) });
    const origin = `http://127.0.0.1:${server.address().port}`;
    page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, acceptDownloads: true });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(origin) && response.status() >= 400) errors.push(response.url());
    });
    page.on('requestfailed', request => {
      const failure = request.failure()?.errorText;
      // Browsers cancel media range reads on seek or navigation. Playback and
      // caption loading are asserted separately; HTTP/decode failures still fail.
      if (request.resourceType() === 'media' && /^(?:NS_BINDING_ABORTED|net::ERR_ABORTED)$/.test(failure)) return;
      errors.push(`${request.url()}: ${failure}`);
    });
    // Prove the source viewer does not rely on a previous build or npm install.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.fulfill({ status: 200, body: '' });
      if (/^\/(?:dist\/|node_modules\/|fornac\/(?:d3|fornac)\.js$)/.test(url.pathname)) {
        errors.push(`Source requested forbidden runtime dependency: ${url.pathname}`);
        return route.abort();
      }
      return route.continue();
    });
    phase = 'initial viewer load';
    await page.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#sequence').inputValue(), '');
    assert.equal(await page.locator('#structure').inputValue(), '');
    assert.equal(await page.locator('#rendering-canvas svg').count(), 0);
    assert.equal(await page.locator('#selectedExampleName').textContent(), 'Select an example for preview');
    await checkInputGuidance(page);
    await page.locator('#exampleDropdownTrigger').click();
    await page.locator('[data-example="2mol"]').click();
    await ready(page);
    phase = 'left-panel video guides';
    await exerciseLeftVideoGuides(page, output);
    phase = 'right-panel video help previews';
    await exerciseActionVideoPreviews(page, output);
    await exercisePositionVideos(page, output);
    if (process.argv.includes('--videos-only')) {
      assert.deepEqual(errors, [], 'Browser errors during action video previews');
      console.log(`Video helpers passed (${browserType.name()} ${browser.version()}): action previews and left-panel guides.`);
      return;
    }
    phase = 'example dropdown overlay';
    await checkExampleDropdownOverlay(page);
    if (process.argv.includes('--positions-only')) {
      phase = 'manual positions, platform modifiers, responsive controls and help';
      await exercisePositionControlsUI(page, origin, output);
      assert.deepEqual(errors, [], 'Browser errors during canvas interaction workflow');
      console.log(`Canvas interaction UI passed (${browserType.name()} ${browser.version()}).`);
      return;
    }
    if (process.argv.includes('--png-only')) {
      phase = 'PNG dialog and download';
      await checkPNGDialog(page, output);
      phase = 'PNG dialog after resizing';
      await checkPNGResize(page, output);
      assert.deepEqual(errors, [], 'Browser errors during PNG workflow');
      console.log(`PNG browser checks passed (${browserType.name()} ${browser.version()}): layout, dragging, cancellation, resize, image content and DPI.`);
      return;
    }
    if (process.argv.includes('--json-only')) {
      phase = 'JSON file controls';
      await checkJSONFiles(page, origin, output);
      assert.deepEqual(errors, [], 'Browser errors during JSON workflow');
      console.log(`JSON browser checks passed (${browserType.name()} ${browser.version()}).`);
      return;
    }
    phase = 'live Vue and D3 reactivity boundary';
    const boundary = await page.evaluate(async () => {
      const { isProxy } = await import('/src/ui/vendor/vue.esm-browser.prod.js');
      const { default: viewer } = await import('/index.js');
      const plainData = value => {
        if (value === null || value === undefined) return true;
        if (typeof value !== 'object') return ['string', 'number', 'boolean'].includes(typeof value);
        const prototype = Object.getPrototypeOf(value);
        return (Array.isArray(value) || prototype === Object.prototype || prototype === null)
          && Object.values(value).every(plainData);
      };
      const nodes = [...document.querySelectorAll('#rendering-canvas circle[node_type="nucleotide"]')]
        .map(circle => circle.__data__);
      return { plainState: plainData(viewer.state), nodes: nodes.length, proxies: nodes.filter(isProxy).length };
    });
    assert.ok(boundary.plainState, 'Vue state must contain only plain data, not renderer objects or functions');
    assert.ok(boundary.nodes > 0, 'The reactivity check must inspect an actual rendered graph');
    assert.equal(boundary.proxies, 0, 'D3 graph nodes must not be Vue proxies');
    for (const [id, example] of Object.entries(examples)) {
      phase = 'example ' + id;
      await openPanel(page, '#exampleDropdown');
      await page.locator('#exampleDropdownTrigger').click();
      await page.locator(`[data-example="${id}"]`).click();
      await ready(page);
      assert.equal(await page.locator('#sequence').inputValue(), example.vaRRIParams.fields.sequence);
      assert.equal(await page.locator('#structure').inputValue(), example.vaRRIParams.fields.structure);
      assert.ok(await page.locator('#rendering-canvas circle[node_type="nucleotide"]').count() > 0);
      const labels = example.vaRRIParams.annotations.textAnnotations;
      if (labels) {
        const rendered = await page.locator('#rendering-canvas [data-varri-text] text:visible').allTextContents();
        assert.deepEqual(rendered.sort(), labels.filter(label => label.position).map(label => label.text).sort(),
          id + ': the canvas shows the positioned labels from the saved session');
      }
      if (id === 'crossing-rri') await checkCrossingRriExample(page, output);
    }

    // A clean URL isolates dialog behavior from the catalog's annotations.
    const initial = new URLSearchParams({ sequence: 'ACGU&UGCA', structure: '((..&..))',
      highlighting: 'nothing', backgroundhighlighting: 'nothing', forceLayout: '0' });
    phase = 'incompatible annotations and start-index errors';
    await checkIndexErrors(page, origin);
    phase = 'linked input highlights';
    await page.goto(`${origin}/index.html?${initial}`, { waitUntil: 'networkidle' });
    await ready(page);
    await checkInputHighlights(page, output);
    phase = 'sequence editing';
    await page.goto(`${origin}/index.html?${initial}`, { waitUntil: 'networkidle' });
    await ready(page);
    await page.locator('#sequence').fill('AGGU&UGCA');
    await page.locator('#sequence').press('Tab');
    await ready(page);
    await page.waitForFunction(() => document.querySelector('#rendering-canvas circle[node_num="2"]')?.__data__?.name === 'G');

    phase = 'FASTA dialog';
    await checkFastaInput(page);
    await ready(page);

    const annotations = [
      { add: '#highlightSubmitBtn', dialog: '#subseqHighlightDialog', items: '#highlight-list .highlight-item',
        fields: { subseqRange: '1-2' }, edit: ['subseqRange', '1-1,3-4'], expected: '1-1,3-4' },
      { add: '#regionSubmitBtn', dialog: '#regionHighlightDialog', items: '#region-list .highlight-item:not(.generated)',
        fields: { region1: '1-2', region2: '1-2' }, edit: ['region1', '2-3'], expected: '2-3&1-2' },
      { add: '#mutationSubmitBtn', dialog: '#mutationDialog', items: '#mutation-list .highlight-item',
        fields: { mutationPosition: '1', mutationBase: 'G' }, edit: ['mutationBase', 'U'], expected: 'U' },
    ];
    for (const fixture of annotations) {
      phase = fixture.dialog + ' add and edit';
      await annotationCrud(page, fixture);
    }

    phase = 'profile, force and rotation controls';
    await openPanel(page, '#profileData1');
    await page.locator('#profileData1').fill('1 0.2\n2 0.8');
    await page.locator('#profileApplyBtn').click();
    await ready(page);
    assert.equal((await page.locator('#profileCounterUI').textContent()).trim(), '(1)');
    await openPanel(page, '#forceLayoutLinearRRI');
    await page.locator('#forceLayout').uncheck();
    await ready(page);
    await page.locator('#forceLayoutLinearRRI').check();
    await ready(page);
    assert.equal(await page.locator('#forceLayout').isChecked(), false);
    await page.locator('#rotationSlider').evaluate(element => {
      element.value = '35';
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await page.getByLabel('Show help video on hover').uncheck();
    phase = 'share link roundtrip';
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async url => { window.sharedTestUrl = url; } },
    }));
    await page.locator('#shareLinkBtn').click();
    await page.waitForFunction(() => Boolean(window.sharedTestUrl));
    const shared = await page.evaluate(() => window.sharedTestUrl);
    const params = new URL(shared).searchParams;
    assert.equal(params.get('profileData1'), '1 0.2\n2 0.8');
    assert.equal(params.get('forceLayoutLinearRRI'), '1');
    assert.equal(params.get('forceLayout'), '0');
    assert.equal(params.get('rotation'), '35');
    assert.equal(params.get('showHelpVideoOnHover'), '0');
    for (const key of ['subseqHighlights', 'regionHighlights', 'mutations']) assert.ok(params.get(key), key + ' must be shared');
    assert.match(params.get('subseqHighlights'), /^1:1-1,3-4:[0-9a-f]{6}:0\.3$/i);
    await page.goto(origin + '/index.html?' + params, { waitUntil: 'networkidle' });
    await ready(page);
    for (const id of ['subseqCounterUI', 'regionCounterUI', 'mutationCounterUI', 'profileCounterUI']) {
      assert.equal((await page.locator('#' + id).textContent()).trim(), '(1)', id + ': restored state');
    }
    assert.equal(await page.locator('#forceLayoutLinearRRI').isChecked(), true);
    assert.equal(await page.locator('#forceLayout').isChecked(), false);
    assert.ok((await page.locator('#highlight-list').textContent()).includes('1-1,3-4'), 'All ranges stay in one restored annotation');
    assert.equal(await page.locator('#rotationSlider').inputValue(), '0');
    assert.ok((await page.locator('#rotation').textContent()).includes('35'));
    assert.equal(await page.locator('#rendering-canvas svg').getAttribute('data-varri-rotation'), '35');

    phase = 'click-only help from a shared link';
    await openPanel(page, '#showHelpVideoOnHover');
    const preference = page.getByLabel('Show help video on hover');
    assert.equal(await preference.isChecked(), false);
    const icon = page.locator('[data-help-video="linearize-rri-layout"][data-help-video-ready]');
    const popup = page.locator('#' + await icon.getAttribute('aria-controls'));
    await icon.hover();
    await icon.focus();
    await page.waitForTimeout(350);
    assert.equal(await popup.isVisible(), false);
    assert.equal(await popup.locator('video').count(), 0, 'Disabled previews leave media unloaded');
    await icon.press('Enter');
    await popup.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await popup.waitFor({ state: 'hidden' });
    await icon.click();
    await popup.waitFor({ state: 'visible' });
    await popup.getByRole('button', { name: 'Close video guide' }).click();
    await page.locator('#exportPngBtn').hover();
    await page.waitForTimeout(350);
    assert.equal(await page.locator('.help-action-preview:visible').count(), 0);
    await preference.check();
    await icon.hover();
    await popup.waitFor({ state: 'visible' });
    await page.mouse.move(0, 0);
    await popup.waitFor({ state: 'hidden' });

    for (const fixture of annotations) {
      phase = fixture.dialog + ' deletion';
      await openPanel(page, fixture.add);
      await page.locator(fixture.items + ' .highlight-delete').click();
      await page.waitForFunction(selector => document.querySelectorAll(selector).length === 0, fixture.items);
      await ready(page);
    }
    for (const extension of ['svg', 'png']) {
      phase = extension + ' export';
      if (extension === 'png') { await checkPNGDialog(page, output); continue; }
      const [download] = await Promise.all([page.waitForEvent('download'),
        page.locator(extension === 'svg' ? '#exportSvgBtn' : '#exportPngBtn').click(),
      ]);
      const target = path.join(output, 'viewer.' + extension);
      await download.saveAs(target);
      assert.ok(fs.statSync(target).size > 100, extension + ': UI export');
      if (extension === 'svg') assert.ok(fs.readFileSync(target, 'utf8').includes('data-varri-rotation="35"'));
      else assert.equal(fs.readFileSync(target).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    }
    phase = 'render-only and Full Page restoration';
    params.set('showRenderingOnly', '1');
    await page.goto(origin + '/index.html?' + params, { waitUntil: 'networkidle' });
    await ready(page);
    assert.equal(await page.locator('.controls-column').isVisible(), false);
    assert.equal(await page.locator('#rendering-canvas').isVisible(), true);
    await page.evaluate(() => { window.open = url => { window.fullPageTestUrl = url; return null; }; });
    await page.locator('#openVarriBtn').click();
    const fullPage = new URL(await page.evaluate(() => window.fullPageTestUrl));
    assert.equal(fullPage.searchParams.has('showRenderingOnly'), false);
    assert.equal(fullPage.searchParams.get('sequence'), 'ACGU&UGCA');
    await page.screenshot({ path: path.join(output, 'render-only.png') });
    phase = 'manual position controls, reset and undo';
    await exercisePositionControlsUI(page, origin, output);
    phase = 'text annotation defaults, editing, dragging and sharing';
    await exerciseTextAnnotationUI(page, origin, output);
    phase = 'sequence names, protected labels, text dialogs and FASTA';
    await exerciseSequenceNames(page, origin, output);
    phase = 'JSON downloads, picker, drop and responsive headers';
    await checkJSONFiles(page, origin, output);
    phase = 'PNG dialog after resizing';
    await checkPNGResize(page, output);
    assert.deepEqual(errors, [], 'Browser errors during Vue UI workflow');
    await page.close();
    console.log(`Vue browser UI passed (${browserType.name()} ${browser.version()}): overlay examples, five examples, input highlights, edits, FASTA, sequence names, annotation CRUD, text drag/drop and sharing, profiles, force, export, render-only.`);
  } catch (error) {
    if (page && !page.isClosed()) {
      await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {});
      fs.writeFileSync(path.join(output, 'failure.html'), await page.content().catch(() => ''));
    }
    fs.writeFileSync(path.join(output, 'failure.json'), JSON.stringify({
      phase, browser: browser?.version(), url: page?.url(), message: error.message, browserErrors: errors,
    }, null, 2) + '\n');
    console.error(`Vue browser regression failed during ${phase}; diagnostics: ${output}`);
    throw error;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
