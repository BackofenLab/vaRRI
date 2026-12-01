import { viewerComponent } from './context.js';
import SectionError from './section-error.js';
import VideoHelp from './video-help.js';

export default viewerComponent('sequence-input', `<aside class="panel control-panel" aria-label="Sequence and structure input">
      <details class="control-group" name="controls-accordion" open="">
        <summary class="section-header"><span>Sequence &amp; Structure Input <SectionError section="input" /></span>
          <span class="section-header-action">
          <VideoHelp clip="store-load-session" label="Store and load a session" />
          <button id="loadJsonBtn" class="btn btn-secondary btn-sm" type="button"
            title="Load a vaRRI JSON session. Drop a JSON file here or click to select one."
            :aria-busy="state.jsonLoading" @click.stop.prevent="actions.openJSONFile()"
            @keydown.stop @dragover.prevent.stop="actions.dragOver($event)"
            @dragleave="actions.dragLeave($event)" @drop.prevent.stop="actions.dropJSONFile($event)">
            ⬆ Load
          </button>
          </span>
        </summary>
        <input id="loadJsonInput" type="file" accept=".json,application/json" hidden @change="actions.selectJSONFile($event)">
        <div class="control-group-body">
        <div class="examples">
          <span id="exampleDropdownLabel" class="example-label">Example</span>
          <VideoHelp clip="choose-example" label="Choose an example" />
          <details id="exampleDropdown" class="example-dropdown" v-bind:open="state.exampleOpen" v-on:toggle="state.exampleOpen = $event.target.open" v-on:keydown.esc.prevent="actions.closeExamples()">
            <summary id="exampleDropdownTrigger" aria-labelledby="exampleDropdownLabel selectedExampleName">
              <span id="selectedExampleName">{{ actions.selectedExampleName() }}</span>
            </summary>
            <div id="exampleDropdownOptions" class="example-options" role="group" aria-label="Available examples"><button v-for="(example, key) in examples" v-bind:key="key" type="button" class="example-option" v-bind:data-example="key" v-bind:aria-current="state.selectedExample === key ? 'true' : null" v-on:click="actions.loadExample(key)"><span class="example-option-name">{{ example.nameShort || example.name || key }}</span><span class="example-option-description">{{ example.descriptionShort || example.description }}</span></button></div>
          </details>
        </div>
        <div class="input-actions">
          <button id="clearAllBtn" class="btn btn-clear btn-sm" type="button" title="Clear the inputs and annotations, reset their settings, and remove the drawing." v-on:click="actions.clearAll($event)">Clear Input Fields</button>
          <a class="btn btn-primary btn-sm" href="README.html" target="_blank" rel="noopener noreferrer">Help &amp; Documentation</a>
        </div>
        <div class="sequence-input-heading"><label for="sequence">
          Sequences <small>(IUPAC; separate molecules with &amp;)</small>
        </label><span class="video-help-label">
          <button id="fastaInputBtn" class="btn btn-secondary btn-sm" type="button" title="Provide sequences in FASTA format" v-on:click="actions.openFastaDialog($event)">FASTA</button>
          <VideoHelp clip="import-fasta" label="Import FASTA input" /></span></div>
        <div class="input-wrap" v-bind:class="{'has-error': state.errors.sequence}">
          <div id="backdrop-sequence" class="backdropable"><div class="highlights" id="highlights-sequence"><span v-for="(part, index) in actions.highlightSegments('sequence')" v-bind:key="index" v-bind:class="part.className" v-bind:style="part.style">{{ part.text }}</span></div></div>
          <textarea id="sequence" class="backdropable" rows="3" placeholder="ACGAUCAGAGAUUAGAGCAUACGACAGCAG&amp;ACGAAAAGAGCAUACGACAGUAG" v-bind:value="state.fields.sequence" v-on:input="actions.inputField('sequence', $event)" v-on:change="actions.commitField('sequence', $event)" v-on:scroll="actions.syncScroll('sequence')"
            v-on:focus="actions.updateInputCaret('sequence', $event)"
            v-on:click="actions.updateInputCaret('sequence', $event)"
            v-on:keyup="actions.updateInputCaret('sequence', $event)"
            v-on:select="actions.updateInputCaret('sequence', $event)"
            v-on:selectionchange="actions.updateInputCaret('sequence', $event)"
            v-on:blur="actions.clearInputCaret()" v-on:dragover.prevent="actions.dragOver($event)" v-on:dragleave="actions.dragLeave($event)" v-on:drop.prevent="actions.dropFile('sequence', $event)"></textarea>
          <span class="field-tooltip">{{ state.errors.sequence || '' }}</span>
        </div>
        <fieldset class="sequence-names" aria-labelledby="sequenceNamesLabel">
          <legend><span id="sequenceNamesLabel">Sequence Names</span> <VideoHelp clip="name-and-number-strand" label="Name and number a strand" /></legend>
          <div class="sequence-name-grid">
          <div>
            <div class="input-wrap" :class="{'has-error':state.errors.seqName1}">
              <input id="seqName1" class="sequence-name-field" type="text" aria-label="Sequence 1 name" :value="state.fields.seqName1"
                :style="{backgroundColor:colors.cssColorToRGB(state.fields.colorSeq1,0.35)}"
                @input="actions.inputField('seqName1',$event)" @change="actions.commitField('seqName1',$event)"
                @keydown.enter.prevent="actions.commitField('seqName1',$event)">
              <span class="field-tooltip">{{ state.errors.seqName1 || '' }}</span>
            </div>
          </div>
          <div>
            <div class="input-wrap" :class="{'has-error':state.errors.seqName2}">
              <input id="seqName2" class="sequence-name-field" type="text" aria-label="Sequence 2 name" :value="state.fields.seqName2"
                :style="{backgroundColor:colors.cssColorToRGB(state.fields.colorSeq2,0.35)}"
                @input="actions.inputField('seqName2',$event)" @change="actions.commitField('seqName2',$event)"
                @keydown.enter.prevent="actions.commitField('seqName2',$event)">
              <span class="field-tooltip">{{ state.errors.seqName2 || '' }}</span>
            </div>
          </div>
          </div>
        </fieldset>
        <div class="start-index-grid">
          <div class="start-index-item">
            <div class="start-index-label-row" v-bind:class="{'has-error': state.errors.startIndex1}">
              <input type="color" id="colorSeq1" class="legend-color js-render-color" title="Select sequence 1 strand colour" v-bind:value="state.fields.colorSeq1" v-on:input="actions.inputField('colorSeq1', $event)" v-on:change="actions.commitField('colorSeq1', $event)">
              <label for="startIndex1">Start&nbsp;1</label>
              <input type="number" id="startIndex1" :aria-invalid="!!state.errors.startIndex1" aria-describedby="startIndex1Error" v-bind:value="state.fields.startIndex1" v-on:input="actions.inputField('startIndex1', $event)" v-on:change="actions.commitField('startIndex1', $event)" v-on:keydown.enter.prevent="actions.commitField('startIndex1', $event)">
              <span id="startIndex1Error" class="field-tooltip">{{ state.errors.startIndex1 || '' }}</span>
            </div>
          </div>
          <div class="start-index-item">
            <div class="start-index-label-row" v-bind:class="{'has-error': state.errors.startIndex2}">
              <input type="color" id="colorSeq2" class="legend-color js-render-color" title="Select sequence 2 strand colour" v-bind:value="state.fields.colorSeq2" v-on:input="actions.inputField('colorSeq2', $event)" v-on:change="actions.commitField('colorSeq2', $event)">
              <label for="startIndex2">Start&nbsp;2</label>
              <input type="number" id="startIndex2" :aria-invalid="!!state.errors.startIndex2" aria-describedby="startIndex2Error" v-bind:value="state.fields.startIndex2" v-on:input="actions.inputField('startIndex2', $event)" v-on:change="actions.commitField('startIndex2', $event)" v-on:keydown.enter.prevent="actions.commitField('startIndex2', $event)">
              <span id="startIndex2Error" class="field-tooltip">{{ state.errors.startIndex2 || '' }}</span>
            </div>
          </div>
        </div>
        <label for="structure">
          Structure <small>(dot-bracket; separate molecules with &amp;)</small>
        </label>
        <div class="input-wrap" v-bind:class="{'has-error': state.errors.structure}">
          <div id="backdrop-structure" class="backdropable"><div class="highlights" id="highlights-structure"><span v-for="(part, index) in actions.highlightSegments('structure')" v-bind:key="index" v-bind:class="part.className" v-bind:style="part.style">{{ part.text }}</span></div></div>
          <textarea id="structure" class="backdropable" rows="3" placeholder="..(((((....)))))(((....)))..&amp;..(((......))).." v-bind:value="state.fields.structure" v-on:input="actions.inputField('structure', $event)" v-on:change="actions.commitField('structure', $event)" v-on:scroll="actions.syncScroll('structure')"
            v-on:focus="actions.updateInputCaret('structure', $event)"
            v-on:click="actions.updateInputCaret('structure', $event)"
            v-on:keyup="actions.updateInputCaret('structure', $event)"
            v-on:select="actions.updateInputCaret('structure', $event)"
            v-on:selectionchange="actions.updateInputCaret('structure', $event)"
            v-on:blur="actions.clearInputCaret()"></textarea>
          <span class="field-tooltip">{{ state.errors.structure || '' }}</span>
        </div>
        </div>
      </details>
      <div id="msg" v-bind:class="state.message.text ? state.message.type : ''" v-show="state.message.text">{{ state.message.text }}</div>
    </aside>`, { VideoHelp, SectionError });
