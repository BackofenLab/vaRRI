import { viewerComponent } from './context.js';
import CanvasHelpDialog from './canvas-help-dialog.js';
import SectionError from './section-error.js';
import VideoHelp from './video-help.js';

export default viewerComponent('viewer-panel', `<section class="result-panel">
    <div class="canvas-workspace" v-bind:class="{'view-controls-open': state.viewControlsOpen}">
      <button id="viewControlsToggle" class="view-controls-toggle" type="button"
        aria-controls="viewControlsPanel" v-bind:aria-expanded="state.viewControlsOpen"
        v-bind:title="state.viewControlsOpen ? 'Hide view controls' : 'Show view controls'"
        v-on:click="actions.toggleViewControls()">
        <span class="view-controls-toggle-label">View controls <SectionError section="view" /></span>
        <span class="view-controls-toggle-arrow" aria-hidden="true">{{ state.viewControlsOpen ? '›' : '‹' }}</span>
      </button>
      <aside id="viewControlsPanel" class="view-controls-panel" aria-label="View controls"
        v-bind:aria-hidden="!state.viewControlsOpen" v-show="state.viewControlsOpen">
        <h2>View controls</h2>
        <div class="view-control-field">
          <div class="view-control-heading">
            <label for="rotationSlider">Rotation</label>
            <button id="rotation" class="rotation-value" type="button" title="Enter a precise rotation"
              v-on:click="actions.openNumberDialog('rotation', $event)">{{ state.rotationPreview }}°</button>
          </div>
          <input type="range" id="rotationSlider" min="-180" max="180" step="1" v-bind:value="state.fields.rotationSlider" v-on:input="actions.inputField('rotationSlider', $event)" v-on:change="actions.commitField('rotationSlider', $event)">
        </div>
        <div class="view-control-field">
          <div class="view-control-heading">
            <label for="cropping">Cropping</label>
            <button id="cropping-value" class="cropping-value" type="button" title="Enter a precise crop value"
              v-on:click="actions.openNumberDialog('cropping', $event)">{{ state.fields.cropping }}</button>
          </div>
          <div class="input-wrap cropping-control" v-bind:class="{'has-error': state.errors.cropping}">
            <input type="range" id="cropping" min="-1" max="10" title="-1 disables cropping. Higher values crop the ends to resp. unpaired positions." v-bind:value="state.fields.cropping" v-on:input="actions.inputField('cropping', $event)" v-on:change="actions.commitField('cropping', $event)">
            <span class="field-tooltip">{{ state.errors.cropping || '' }}</span>
          </div>
        </div>
        <div class="manual-position-controls" role="group" aria-label="Manual positioning">
          <h3>Manual positioning <a id="canvasHelpBtn" href="#canvasHelpDialog" aria-label="Canvas interaction help"
            title="Open canvas interaction help" aria-haspopup="dialog" aria-controls="canvasHelpDialog"
            @click.prevent="actions.openDialog('canvasHelpDialog', 'Canvas interactions')">?</a></h3>
          <div class="manual-position-action">
          <button id="selectMovedBtn" type="button" v-bind:aria-label="'Moved: ' + state.canvasInteraction.movedCount" v-on:click="actions.selectMovedElements()"
            v-bind:disabled="!state.canvasInteraction.movedCount" title="Select all manually moved nucleotides and numbering labels. Text labels are not counted.">Moved: {{ state.canvasInteraction.movedCount }}</button>
          <VideoHelp clip="release-positions" label="Select moved nodes" />
          </div>
          <div class="manual-position-action">
          <button id="releasePositionsBtn" type="button" aria-label="Release" v-on:click="actions.releaseSelectedPositions()"
            v-bind:disabled="!state.fields.forceLayout || !state.canvasInteraction.selectedNodeCount"
            v-bind:title="state.fields.forceLayout ? 'Unfix selected nodes at their current positions. Text labels are unaffected.' : 'Release is available when Force layout is enabled.'">Release</button>
          <VideoHelp clip="release-positions" label="Release moved nodes" />
          </div>
          <div class="manual-position-action">
          <button id="resetPositionsBtn" type="button" aria-label="Reset" v-on:click="actions.resetSelectedPositions()"
            v-bind:disabled="!state.canvasInteraction.selectedMovedCount" title="Restore selected nodes to their positions and fixation before manual editing.">Reset</button>
          <VideoHelp clip="reset-positions" label="Reset moved nodes" />
          </div>
          <div class="manual-position-action">
          <button id="undoCanvasBtn" type="button" aria-label="Undo" v-on:click="actions.undoCanvasEdit()"
            v-bind:disabled="!state.canvasInteraction.canUndo" title="Undo the last drag, selection rotation, release, or reset. Ctrl+Z / Command+Z while the canvas is focused.">Undo</button>
          <VideoHelp clip="reset-positions" label="Undo manual positioning" />
          </div>
        </div>
      </aside>
      <div id="rendering-canvas" tabindex="0" @pointerdown.capture="actions.closeViewControls()" @dragover="actions.overTextAnnotationCanvas($event)"
        @dragleave="actions.leaveTextAnnotationCanvas($event)" @drop="actions.dropTextAnnotation($event)"></div>
      <p v-if="state.canvasPrompt" class="canvas-prompt" role="status">{{ state.canvasPrompt }}</p>
    </div>
    <div id="rendering-caption" v-html="actions.exampleCaption()" v-show="state.selectedExample"></div>
    <div class="export-bar">
      <button id="exportSvgBtn" class="btn btn-success btn-sm" type="button" title="Download rendering in SVG format." v-on:click="actions.exportSVG($event)">⬇ SVG</button>
      <button id="exportPngBtn" class="btn btn-info btn-sm" type="button" data-help-preview="export-png" aria-label="Export PNG" title="Download rendering in PNG format." v-on:click="actions.exportPNG($event)">⬇ PNG</button>
      <button id="storeJsonBtn" class="btn btn-secondary btn-sm" type="button" data-help-preview="store-load-session" aria-label="Store" title="Store settings and annotations in a JSON file" @click="actions.storeJSON()">⬇ Store</button>
      <button id="shareLinkBtn" class="btn btn-shareLink btn-sm" type="button" title="Copy shareable link to clipboard" v-on:click="actions.shareLink($event)">{{ state.shareCopied ? '✓ Copied!' : '🔗 Share' }}</button>
      <button id="openVarriBtn" class="btn btn-openVarri btn-sm" type="button" title="Show this in a new vaRRI browser window" v-on:click="actions.openFullPage($event)" v-show="state.showFullPage">Full Page</button>
      <span class="cite-note">Please
      <a href="citation.html" class="btn btn-cite btn-sm">🤍 Cite vaRRI</a></span>
    </div>
    <CanvasHelpDialog />
  </section>`, { CanvasHelpDialog, VideoHelp, SectionError });
