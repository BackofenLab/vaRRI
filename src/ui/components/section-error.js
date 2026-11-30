import { computed, inject } from 'vue';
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
    const message = computed(() => fieldsBySection[props.section]
      .map(field => state.errors[field]).filter(Boolean).join('\n'));
    return { message };
  },
  template: `<span v-if="message" class="section-error" role="img"
    :aria-label="'Input error. ' + message" :title="message">×</span>`,
};
