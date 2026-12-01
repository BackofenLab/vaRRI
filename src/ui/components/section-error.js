import { computed, inject, ref, watch } from 'vue';
import { VIEWER_CONTEXT } from './context.js';

// Include dialog fields with the panel that opens their editor.
const fieldsBySection = {
  input: ['sequence', 'structure', 'startIndex1', 'startIndex2', 'seqName1', 'seqName2',
    'colorSeq1', 'colorSeq2', 'fastaInput', 'fastaSequence', 'fastaStructure', 'fastaSeqName1', 'fastaSeqName2'],
  settings: ['colorBasepair', 'coloring', 'highlighting', 'colorRriNodes', 'distinctBpTypes',
    'forceLayoutLinearRRI', 'forceLayoutLinearStructure', 'forceLayout', 'forceLayoutFreeTails',
    'forceLayoutPullCrossing', 'hideFooterAndHeader', 'showHelpVideoOnHover'],
  texts: ['textAnnotationText', 'textAnnotationSize', 'textAnnotationColor', 'textAnnotationBold', 'textAnnotationItalic'],
  regions: ['region1', 'region2', 'regionColor', 'regionAlpha', 'backgroundhighlighting', 'colorRriRegion'],
  subsequences: ['subseqSequence', 'subseqRange', 'subseqColor', 'subseqAlpha'],
  mutations: ['mutationSequence', 'mutationPosition', 'mutationBase', 'mutationColor'],
  profiles: ['profileData1', 'profileData2', 'profileIdxRef1', 'profileIdxRef2',
    'profileColor1', 'profileColor2', 'profileColorRepresentsOne1', 'profileColorRepresentsOne2'],
  view: ['rotationSlider', 'cropping'],
};

export default {
  name: 'SectionError',
  props: { section: { type: String, required: true } },
  setup(props) {
    const { state } = inject(VIEWER_CONTEXT);
    const message = computed(() => {
      const messages = fieldsBySection[props.section].map(field => state.errors[field]);
      messages.push(...Object.values(state.annotationErrors[props.section] || {}).flat());
      return [...new Set(messages.filter(Boolean))].join('\n');
    });
    const marker = ref(null), tooltip = ref(null);
    function hide() {
      if (!tooltip.value) return;
      tooltip.value.hidePopover?.();
      tooltip.value.hidden = true;
    }
    function position() {
      const tip = tooltip.value;
      if (!tip || tip.hidden) return;
      const anchor = marker.value.getBoundingClientRect();
      const { innerWidth, innerHeight } = marker.value.ownerDocument.defaultView;
      const column = marker.value.closest('.controls-column')?.getBoundingClientRect();
      if (anchor.bottom <= Math.max(0, column?.top ?? 0) ||
          anchor.top >= Math.min(innerHeight, column?.bottom ?? innerHeight)) {
        hide();
        return;
      }
      const box = tip.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(anchor.left, innerWidth - box.width - 8)) + 'px';
      tip.style.top = (anchor.bottom + box.height <= innerHeight - 8
        ? anchor.bottom : Math.max(8, anchor.top - box.height)) + 'px';
    }
    function show() {
      tooltip.value.hidden = false;
      tooltip.value.showPopover?.();
      position();
    }
    watch(message, position, { flush: 'post' });
    watch(marker, (element, previous, cleanup) => {
      if (!element) return;
      const heading = element.closest('summary, button');
      const win = element.ownerDocument.defaultView;
      const escape = event => { if (event.key === 'Escape') hide(); };
      heading.addEventListener('focus', show);
      heading.addEventListener('blur', hide);
      heading.addEventListener('click', hide);
      win.addEventListener('scroll', position, true);
      win.addEventListener('resize', position);
      win.addEventListener('keydown', escape);
      cleanup(() => {
        heading.removeEventListener('focus', show);
        heading.removeEventListener('blur', hide);
        heading.removeEventListener('click', hide);
        win.removeEventListener('scroll', position, true);
        win.removeEventListener('resize', position);
        win.removeEventListener('keydown', escape);
      });
    }, { flush: 'post' });
    return { message, marker, tooltip, show, hide };
  },
  template: `<span v-if="message" ref="marker" class="section-error" role="img"
    :aria-label="'Input error. ' + message" @pointerenter="show" @pointerleave="hide">
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      <path d="m7 7 6 6m0-6-6 6" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" />
    </svg>
    <span ref="tooltip" hidden popover="manual" role="tooltip" class="section-error-tooltip">{{ message }}</span>
  </span>`,
};
