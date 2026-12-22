import featureOverview from './examples/feature-overview.js';
import coronelTellez2022 from './examples/coronel-tellez-2022.js';
import wu2024 from './examples/wu-2024.js';

// vaRRIParams uses the Store/Load JSON session shape so a stored visualization
// can replace an example payload without conversion.
const examples = {
  '2mol': {
    name: 'RNA–RNA interaction feature overview',
    nameShort: 'All feature showcase',
    description: 'Demonstrates cropping, probability profiles, region and subsequence highlights, and point mutations in one interaction.',
    descriptionShort: 'Showcases all features of vaRRI.',
    vaRRIParams: featureOverview,
  },
  'coronel-tellez-2022': {
    name: 'sRNA-controlled iron sparing response in Staphylococci',
    nameShort: 'SHAPE annotation & cropping',
    authors: 'Coronel-Tellez, et al., 2022',
    doi: 'http://dx.doi.org/10.1093/nar/gkac648',
    description: 'Reproduction of *Figure 6A-bottom* [(Coronel-Tellez, et al., 2022)](http://dx.doi.org/10.1093/nar/gkac648) showing an interaction with position-specific SHAPE probing data annotation and subsequence highlighting. The long input sequences are cropped to the region of interaction +3 nucleotides.',
    descriptionShort: 'Position-specific SHAPE probing data annotation and cropping of long sequences to RRI region.',
    vaRRIParams: coronelTellez2022,
  },
  'wu-2024': {
    name: 'RNA interactome of hypervirulent Klebsiella pneumoniae reveals a small RNA inhibitor of capsular mucoviscosity and virulence',
    nameShort: 'Mutations & highlighting',
    authors: 'Wu et al., 2024',
    doi: 'https://doi.org/10.1101/2024.06.23.600155',
    description: 'Reproduction of Figure 4C [(Wu et al., 2024)](https://doi.org/10.1101/2024.06.23.600155) showing an interaction with 4 mutations and a subsequence highlighting within a sequence context upstream of the start codon.',
    descriptionShort: 'Subsequence highlighting and mutations within a sequence context.',
    vaRRIParams: wu2024,
  },
  'IntaRNA-seeds': {
    name: 'Showcasing potential seed regions considered by IntaRNA',
    nameShort: 'IntaRNA seed regions',
    description: 'Highlighting of the two potential seed interactions considered by IntaRNA to predict the shown interaction between the two sequences. The highlighting is done using a semi-transparent purple color, which allows to show overlapping regions.',
    descriptionShort: 'Opaque highlighting of multiple potential IntaRNA seed regions.',
    vaRRIParams: {
      format: 'vaRRI', version: 1,
      fields: {
        sequence: 'CUUAGCCGUAAUUGGAUUAGCUGAUGAACAAACUUCUCGUGAGUCUGCUGUUGACCCUGGGUCUGAC&GAGAGACCCACGCAGUCGGACUCUUCAGAUUAUCUCCUCAUCAGGCUAAUCACGGUUUUU',
        structure: '...((((((.....(((((((((((((.......(((...((((((((((.......(((((((...&...)))))))..))).)))))))...)))........)))))).)))))))))))))...',
        colorSeq1: '#add8e6', startIndex1: '-23', colorSeq2: '#f4bb44', startIndex2: '64',
        colorBasepair: '#ff0000', coloring: 'strand', highlighting: 'region', colorRriNodes: '#ff0000',
        forceLayoutLinearRRI: true, distinctBpTypes: true, forceLayout: false,
      },
      annotations: { regionHighlights: [
        { sequence1Range: [35, 41], sequence2Range: [67, 73], color: '#0D00FF', alpha: 0.4 },
        { sequence1Range: [-9, -3], sequence2Range: [108, 114], color: '#0D00FF', alpha: 0.4 },
      ] },
      rotation: 0, showRenderingOnly: false,
    },
  },
  'crossing-rri': {
    name: 'Crossing RRI showcase',
    nameShort: 'Crossing RRI via force field',
    descriptionShort: 'Crossing RNA–RNA interaction resolved via relaxed force-field layout.',
    description: 'Crossing RNA–RNA interactions (w.r.t. the underlying joint-structure layout algorithm of fornac) are typically problematic since their base pairing forms a crossing pseudoknot structure. Some can be layouted when relaxing the force field (see Visualization Settings).',
    vaRRIParams: {
      format: 'vaRRI', version: 1,
      fields: {
        sequence: 'NNNNNNNNNNNNNNNNN&NNNNNNNNNNNNN',
        structure: '((..((...<<<..<<<&))))...>>>>>>',
        distinctBpTypes: false, forceLayout: true, forceLayoutFreeTails: true, forceLayoutPullCrossing: true,
      },
      annotations: {}, rotation: 0, showRenderingOnly: false,
    },
  },    
};


export default examples;
