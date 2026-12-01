import { getIndexDictionary } from '../../core/model/indexing.js';
import { normaliseRegionRange } from '../../core/model/regions.js';

export function getCompatibilityValidationContext(v) {
  return Object.fromEntries(['1', '2'].map(strand => [strand, {
    id: `Sequence ${strand}`, offset: v[`offset${strand}`],
    length: v[`sequence${strand}`]?.length || 0, sequence: v[`sequence${strand}`],
  }]));
}

export function getVisibleSequencePositionSets(v) {
  const visible = {
    '1': new Set(),
    '2': new Set()
  };
  const indexDictionary = getIndexDictionary(v);
  Object.values(indexDictionary).forEach(([seqName, pos]) => {
    if (seqName === 's1') visible['1'].add(pos);
    if (seqName === 's2') visible['2'].add(pos);
  });
  return visible;
}

export function withoutAnnotations(args) {
  return { ...args, subsequenceHighlights: [], regionHighlights: [], pointMutations: [] };
}

export function validateStartIndexCompatibility(api, args, parseProfiles) {
  const argsWithoutAnnotations = withoutAnnotations(args);
  let validatedBase;
  try {
    validatedBase = api.validate(argsWithoutAnnotations);
  } catch (err) {
    return {
      ok: false,
      message: err && err.message ? err.message : String(err),
      focusField: null,
      startField: null
    };
  }
  const sequenceContext = getCompatibilityValidationContext(validatedBase);
  const visiblePositions = getVisibleSequencePositionSets(validatedBase);
  const annotationErrors = [];
  function checkAnnotation(kind, id, strand, description, validate, focusField) {
    try { validate(); }
    catch (error) {
      annotationErrors.push({
        kind, id, focusField, startField: `startIndex${strand}`,
        message: `Start index ${strand} is incompatible with ${description}: ${error?.message || String(error)}`,
      });
    }
  }

  for (const highlight of api.getSubsequenceHighlights()) {
    checkAnnotation('subsequences', highlight.id, highlight.sequence, `subsequence highlight "${highlight.rangeText}"`,
      () => api.createSubsequenceHighlight(highlight, sequenceContext));
  }
  for (const region of api.getRegionHighlights()) {
    for (const strand of ['1', '2']) {
      checkAnnotation('regions', region.id, strand, `region highlight "${region.rangeText}"`,
        () => normaliseRegionRange(region[`sequence${strand}Range`], sequenceContext[strand]), `region${strand}`);
    }
  }
  for (const mutation of api.getPointMutations()) {
    checkAnnotation('mutations', mutation.id, mutation.sequence, `mutation at ${mutation.position}`, () => {
      const normalized = api.createPointMutation(mutation, sequenceContext);
      if (!visiblePositions[normalized.sequence].has(normalized.position)) {
        throw new Error(`Mutation ${normalized.labelText} is outside the visible sequence.`);
      }
    }, 'mutationPosition');
  }
  if (annotationErrors.length) {
    return { ok: false, message: annotationErrors[0].message, annotationErrors };
  }
  try {
    parseProfiles(validatedBase, argsWithoutAnnotations);
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    const fieldId = err && err.fieldId ? err.fieldId : null;
    const seq = fieldId === 'profileData2' ? '2' : '1';
    return {
      ok: false,
      message: `Start index ${seq} is incompatible with profile data: ${message}`,
      focusField: fieldId,
      startField: seq === '1' ? 'startIndex1' : 'startIndex2'
    };
  }
  return {
    ok: true
  };
}

