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
  const highlightErrors = [];
  for (const highlight of api.getSubsequenceHighlights()) {
    try {
      api.createSubsequenceHighlight({
        sequence: highlight.sequence,
        range: highlight.range,
        color: highlight.color
      }, sequenceContext);
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      highlightErrors.push({
        id: highlight.id,
        message: `Start index ${highlight.sequence} is incompatible with subsequence highlight "${highlight.rangeText}": ${message}`,
        startField: highlight.sequence === '1' ? 'startIndex1' : 'startIndex2'
      });
    }
  }
  if (highlightErrors.length) {
    return { ok: false, message: highlightErrors[0].message, highlightErrors };
  }
  const regions = api.getRegionHighlights();
  for (const region of regions) {
    for (const strand of ['1', '2']) {
      try { normaliseRegionRange(region[`sequence${strand}Range`], sequenceContext[strand]); }
      catch (error) {
        return {
          ok: false,
          message: `Start index ${strand} is incompatible with region highlight "${region.rangeText}": ${error.message}`,
          focusField: `region${strand}`,
          startField: `startIndex${strand}`
        };
      }
    }
  }
  const mutations = api.getPointMutations();
  for (const mutation of mutations) {
    try {
      const normalized = api.createPointMutation({
        sequence: mutation.sequence,
        position: mutation.position,
        replacement: mutation.replacement,
        color: mutation.color
      }, sequenceContext);
      if (!visiblePositions[normalized.sequence].has(normalized.position)) {
        return {
          ok: false,
          message: `Start index ${normalized.sequence} is incompatible with mutation ${normalized.labelText}.`,
          focusField: 'mutationPosition',
          startField: normalized.sequence === '1' ? 'startIndex1' : 'startIndex2'
        };
      }
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      const mutationSeq = String(mutation.sequence);
      return {
        ok: false,
        message: `Start index ${mutationSeq} is incompatible with mutation at ${mutation.position}: ${message}`,
        focusField: 'mutationPosition',
        startField: mutationSeq === '1' ? 'startIndex1' : 'startIndex2'
      };
    }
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

