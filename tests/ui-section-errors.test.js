import { mountViewer } from './helpers/vue-viewer.js';

test('a second-strand offset error marks both affected sections until the region is valid again', async () => {
  const params = new URLSearchParams({ sequence: 'AAAA&UUUU', structure: '((..&..))',
    regionHighlights: '1-2&2-3:ff0000:0.3' });
  const { view, flush, close } = await mountViewer({ url: 'http://localhost/?' + params });
  try {
    const offset = document.getElementById('startIndex2');
    const markers = () => [...document.querySelectorAll('summary .section-error')]
      .map(mark => mark.closest('aside').getAttribute('aria-label'));
    expect(markers()).toEqual([]);
    offset.value = '10';
    offset.dispatchEvent(new window.Event('change'));
    await flush();
    expect(markers()).toEqual(['Sequence and structure input', 'Region highlights']);
    expect(view.state.errors.region2).toMatch(/region highlight/);
    expect(view.state.errors.startIndex2).toBe(view.state.errors.region2);
    offset.value = '1';
    offset.dispatchEvent(new window.Event('change'));
    await flush();
    expect(markers()).toEqual([]);
    expect(view.state.canvasPrompt).toBe('');
  } finally { await close(); }
});
