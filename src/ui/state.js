import { reactive } from 'vue';

const emptyAnnotationErrors = () => ({ subsequences: {}, regions: {}, mutations: {} });

export function createViewerState(api, colors) {
  const palette = api.getColors();
  const hex = colors.cssColorToHex;
  const defaults = {
    sequence: '', structure: '', startIndex1: '1', startIndex2: '1',
    seqName1: 'Seq. 1', seqName2: 'Seq. 2',
    rotationSlider: '0', cropping: '-1', colorSeq1: hex(palette.sequence1),
    colorSeq2: hex(palette.sequence2), coloring: 'strand', highlighting: 'region',
    backgroundhighlighting: 'basepairs', distinctBpTypes: true,
    profileData1: '', profileIdxRef1: '1', profileColor1: hex(palette.seq1profileColor),
    profileColorRepresentsOne1: true, profileData2: '', profileIdxRef2: '1',
    profileColor2: hex(palette.seq2profileColor), profileColorRepresentsOne2: true,
    forceLayout: false, forceLayoutFreeTails: false, forceLayoutPullCrossing: false,
    forceLayoutLinearStructure: false, forceLayoutLinearRRI: false,
    hideFooterAndHeader: false, colorRriNodes: hex(palette.intermolecularHighlight),
    colorRriRegion: hex(palette.backgroundHighlight), colorBasepair: hex(palette.basepair),
    subseqEditId: '', subseqSequence: '1', subseqRange: '',
    subseqColor: hex(palette.subsequenceHighlight), subseqAlpha: '0.3',
    regionEditId: '', region1: '', region2: '',
    regionColor: hex(palette.backgroundHighlight), regionAlpha: '0.2',
    mutationEditId: '', mutationSequence: '1', mutationPosition: '', mutationBase: '',
    mutationColor: hex(palette.mutationColor),
    textAnnotationEditId: '', textAnnotationText: '', textAnnotationBold: false,
    textAnnotationItalic: false, textAnnotationSize: '16', textAnnotationColor: '#000000',
    fastaInput: '', fastaSequence: '', fastaStructure: '',
    fastaSeqName1: 'Seq. 1', fastaSeqName2: 'Seq. 2',
  };
  const state = reactive({
    // Keep the help preference across Clear and example or session loads that omit it.
    fields: { ...defaults, showHelpVideoOnHover: true }, errors: {}, message: { text: '', type: '' },
    annotations: { subsequences: [], regions: [], mutations: [], texts: [] },
    annotationErrors: emptyAnnotationErrors(),
    selectedExample: null, exampleOpen: false, rotation: 0, rotationPreview: 0,
    renderingOnly: false, showFullPage: false, shareCopied: false, viewControlsOpen: true,
    jsonLoading: false, canvasPrompt: '',
    pngExport: { width: '', height: '', dpi: '96', error: '', busy: false },
    inputCaret: { field: '', index: -1 },
    canvasInteraction: { movedCount: 0, selectedNodeCount: 0, selectedMovedCount: 0, canUndo: false },
    dialog: { id: '', title: '', value: '', left: '', top: '' },
  });
  return { state, defaults, initialColors: palette };
}

export function createStateActions({ state, defaults, api }) {
  return {
    toggleViewControls() { state.viewControlsOpen = !state.viewControlsOpen; },
    closeViewControls() { state.viewControlsOpen = false; },
    setFieldError(id, message) { state.errors[id] = message; },
    clearFieldError(id) { delete state.errors[id]; },
    clearFieldErrors(ids) { ids.forEach(id => { delete state.errors[id]; }); },
    clearAllFieldErrors() {
      state.errors = {};
      state.annotationErrors = emptyAnnotationErrors();
    },
    resetFields(ids) {
      (Array.isArray(ids) ? ids : [ids]).forEach(id => {
        if (id === 'hideFooterAndHeader') return;
        state.fields[id] = defaults[id] ?? '';
        delete state.errors[id];
      });
    },
    showMsg(text, type) { state.message = { text, type }; },
    clearMsg() { state.message = { text: '', type: '' }; },
    syncSequenceNames() { Object.assign(state.fields, api.getSequenceNames()); },
    syncAnnotations() {
      state.annotations.subsequences = api.getSubsequenceHighlights();
      state.annotations.regions = api.getRegionHighlights();
      state.annotations.mutations = api.getPointMutations();
      state.annotations.texts = api.getTextAnnotations();
      Object.assign(state.fields, api.getSequenceNames());
    },
  };
}
