// Example for lesson 10: Accessibility and semantic HTML
// The same toolbar twice. Try both with ONLY the keyboard (Tab, Enter, Space).
import { Component, State, h } from '@stencil/core';

@Component({ tag: 'ex-toolbar', shadow: true })
export class Toolbar {
  @State() bold = false;
  @State() saved = '';

  private save = () => (this.saved = 'Saved.');

  render() {
    return (
      <div>
        {/* ---------- NOT accessible ---------- */}
        <div class="demo">
          <div class="title">Inaccessible version</div>                         {/* looks like a heading, is not one */}
          <span onClick={() => (this.bold = !this.bold)}>Bold</span>          {/* not focusable, no keyboard, no role, no state */}
          <div onClick={this.save}>Save</div>                                 {/* same problems */}
          <input placeholder="File name" />                                   {/* placeholder is not a label */}
        </div>

        {/* ---------- Accessible ---------- */}
        <section aria-labelledby="ex-toolbar-heading">                        {/* a named region */}
          <h3 id="ex-toolbar-heading">Accessible version</h3>                 {/* a real heading */}
          {/* <button> is focusable, works with Enter and Space, and is announced as a button. */}
          {/* aria-pressed tells assistive tech it is a toggle and whether it is on. */}
          <button type="button" aria-pressed={String(this.bold)} onClick={() => (this.bold = !this.bold)}>
            Bold
          </button>
          <button type="button" onClick={this.save}>Save</button>
          {/* A <label> gives the input an accessible name, and clicking it focuses the input. */}
          <label htmlFor="ex-file-name">File name</label>
          <input id="ex-file-name" />
          {/* role="alert" announces the message as soon as it appears. */}
          {this.saved && <p role="alert">{this.saved}</p>}
        </section>
      </div>
    );
  }
}
