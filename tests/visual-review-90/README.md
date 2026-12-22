# Reviewed strand gaps and Fornac constraints

These fixtures record Martin's tasks 1–4 on PR #90. The exact implementation
revision, Chromium version, viewport, seed, and visible counts are recorded in
`manifest.json`. Both earlier fixture sets remain unchanged.

All five images were reviewed alongside `../visual-core`: the two virtual
strand-break vertices enlarge and separate the terminal loop; nucleotide,
link, annotation, mutation, profile, and biological label content is retained.
The [original audit](https://github.com/BackofenLab/vaRRI/blob/4fb9fda/docs/review-90-layout-audit.md) records the geometry review and
the independent Fornac constraint comparison. Force-loop sizes are separately
checked by `tests/force-geometry.test.js`.

`npm run test:visual` compares the native viewer to these active fixtures.
The runner fixes the rendering snapshot at the reviewed 866×626 dimensions and
hides viewer chrome during capture, so UI layout changes do not rewrite RNA
geometry fixtures. Viewer controls have separate Chromium and Firefox coverage.
Recording requires an explicit `--update --revision FULL_SOURCE_COMMIT_SHA`
after geometry review; do not regenerate them to mask a test failure.

## SHAPE highlight review

The Coronel-Tellez fixture uses the revision listed in its manifest entry.
Compared with a fresh render of `3ee2f0e` in the same Chromium version, the
only change across 540 SVG shapes was the stroke at fdhA positions 102–104
(`#0e7a06` to `#45b900`). All 656 changed pixels were within that highlight.
The runner disables linear layout and text annotations to isolate geometry.
The browser UI tests check the saved labels when selecting the examples.
