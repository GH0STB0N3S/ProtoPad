# ProtoPad — Session Rules

Every Claude session working in this repo reads this file first and follows it without exception.

---

## Project

ProtoPad is a single-file, no-build-step productivity suite targeting mobile and Surface Pro.
Distribution target: one self-contained `index.html`. Development happens in separated source files that bundle into it.
Native file format: `.fpad` (ZIP container, schema versioned).

---

## Architecture Rules

- One module per concern, named and bounded. No logic bleeding between modules.
- No globals except the single IIFE scope in the final bundle.
- State lives in `store` only. Views never mutate state directly — they call `router` or `store` methods.
- DOM creation only through `el()`. Never `innerHTML` with user data. Never string templates with user input.
- Every piece of data, config, or logic has exactly one home. If needed in two places, extract it — never copy it.
- Constants in `config` only. Never redefine a value closer to where it is used.
- If the same condition appears twice, it becomes a named function.
- If the same DOM structure appears twice, it becomes a reusable `el()` factory.
- A module only knows what it is explicitly handed. Views receive `doc` — they do not reach into `store` directly.
- If two modules need to share behavior, that behavior lives in a named utility — not copied into both.
- No feature should require changes in more than 2 modules to implement. If it does, fix the architecture first.

---

## Function Rules

- Single responsibility. If you need "and" to describe what a function does, split it.
- No function longer than ~40 lines without a documented reason.
- Pure functions where possible — same input, same output, no side effects.
- Name functions for what they return or do, not how they do it.

---

## Naming Rules

- Names are self-documenting. `renderTodoItem()` not `doThing()`.
- Booleans named as questions: `isLocked` not `locked`, `hasDueDate` not `dueDate`.
- No abbreviations unless universal (`el`, `doc`, `id` are fine — `tmp`, `x`, `val` are not).

---

## Data Rules

- Validate before storing. Never trust raw DOM event input.
- Never mutate an object you did not create in that scope.
- Explicit defaults. Never rely on `undefined` behavior.

---

## Error Handling

- Every `localStorage` call wrapped in try/catch.
- Every formula eval sandboxed.
- Fail visibly in dev, silently in prod. No swallowed errors without a `console.warn`.

---

## CSS Rules

- All colors and sizes through CSS variables. No hardcoded values.
- One numbered section per component, commented.
- No inline styles set by JS except for dynamic values that genuinely cannot be a class.
- CSS for a component lives in that component's numbered section only — never scattered.

---

## Event Handling Rules

- Events attached once at mount. Never re-attached on re-render.
- No anonymous functions in event listeners that need to be removed later.
- Use delegation over per-element listeners where a list is involved.

---

## Rendering Rules

- Views are pure render — they receive data and produce DOM. They do not fetch or compute.
- No rendering inside a loop that triggers layout (no reading `offsetHeight` while building rows).
- Re-render is explicit and intentional. Never triggered as a side effect.

---

## Input / Pen Rules

- `pointerType` is always checked before handling input. Touch, pen, and mouse paths are explicit and separate.
- `pointerType === 'pen'` activates drawing mode automatically in FreePad.
- Pen pressure mapped to stroke weight where the tool supports it.
- Mouse and touch never accidentally draw.
- Touch lock: on the page/canvas only two-finger scroll is allowed when locked. No zoom. No single-finger interaction with content. Buttons, menus and dialogs still answer a finger (the lock is palm rejection, not a screen lock).
- Two-finger tap = undo last pen stroke. Fires only when movement delta is under 8px — otherwise it is a scroll.
- Pen always works regardless of lock state.

---

## Change Rules

- One feature at a time, fully complete before the next.
- No dead code committed. If it is commented out, delete it.
- Every change diffs cleanly. Do not reformat unrelated code.
- Show the diff or changed sections before rewriting a whole file.
- A bug fix touches one section. If it touches two, the structure is wrong — fix the structure.

---

## Copyright / IP Rules

- Every library, font, icon, algorithm, and UI pattern gets a license check before use.
- Permitted licenses: MIT, Apache 2.0, ISC, SIL Open Font License.
- Avoid: GPL. Never use: proprietary.
- If a license is unclear, treat it as proprietary until confirmed.
- If something is blocked, always provide: what it was, why it is blocked, a license-compatible alternative, and that alternative's confirmed license.
- No anonymous Stack Overflow code without checking attribution requirements.
- UI patterns are not copyrightable. Visual clones of a specific product's exact design can create trade dress issues — keep the aesthetic original.
- Never block without offering a path forward.

---

## File Type Support (license-confirmed)

| Category | Formats | Library | License |
|---|---|---|---|
| Documents | HTML (sanitized), TXT, MD | Native / ours | Ours |
| Documents | DOCX | Ours (ZIP + XML reader) | Ours |
| Documents | PDF (text and page rendering) | PDF.js 6.5.438 | Apache 2.0 |
| Documents (export) | DOCX, PDF (print), MD, HTML, TXT | Ours | Ours |
| FreePad (export) | PNG, PDF (flattened) | Ours | Ours |
| Spreadsheets | CSV, TSV | Ours | Ours |
| Spreadsheets | XLSX (all sheets, formulas kept) | SheetJS 0.20.3 (cdn.sheetjs.com) | Apache 2.0 |
| Spreadsheets (export) | XLSX, CSV | SheetJS / ours | Apache 2.0 / Ours |
| Spreadsheet formulas | Parser and evaluator | Ours (no eval) | Ours |
| Presentations | PPTX, ODP | Ours (ZIP + XML reader) | Ours |
| Presentations | PDF, MD, TXT | PDF.js / ours | Apache 2.0 / Ours |
| Presentations (export) | PPTX (with notes and pictures), PDF (print) | Ours | Ours |
| To-do lists | TXT, MD, CSV, JSON (#tags kept) | Ours | Ours |
| To-do lists (export) | CSV, MD | Ours | Ours |
| Notes | PDF (printouts), images, DOCX, MD, TXT, HTML | PDF.js / ours | Apache 2.0 / Ours |
| Notes (export) | PNG (hold the page border; border saved in its current color) | Ours | Ours |
| Images | PNG, JPG, GIF, WEBP, SVG | Native browser | Free |
| 3D Models | GLTF, GLB, OBJ, STL | Three.js 0.187.0 + loaders | MIT |
| 3D Models (export) | STL, OBJ (vertex colors), GLB | Ours (surface nets + own writers) | Ours |
| 3D Models (reference) | STL overlay | Three.js 0.187.0 | MIT |
| 3D distance functions | Capped cone | After Inigo Quilez | MIT |
| CAD | DXF | Ours | Ours |
| Audio | MP3, WAV, OGG | Native browser | Free |
| Video | MP4, WEBM | Native browser | Free |
| Data | JSON, XML | Native | Free |
| Native | .fpad | Ours (ZIP via CompressionStream) | Ours |

Third-party libraries load from a CDN only when a file needs them (MODULE: libraries); everything else works offline.

Folder sync: Settings → Sync writes every document as `.fpad` into a folder you pick (put it inside OneDrive/Dropbox/iCloud Drive to sync devices). Uses the File System Access API `showDirectoryPicker`, so Chrome/Edge desktop only; elsewhere use .fpad export/import. Eyedropper uses the EyeDropper API where present, otherwise tap-to-pick on the page.

Installable app: `manifest.webmanifest`, `sw.js` and `icon.svg` / `icon-192.png` / `icon-512.png` sit beside `index.html`. They are optional extras for install and offline caching when served over https; `index.html` alone still runs everything.

Blocked: **Mammoth.js** (previously listed for DOCX) is BSD-2-Clause, not on the permitted list. Replaced by our own DOCX reader. **dxf-parser** (MIT) was permitted but unnecessary; DXF is read by our own parser.

`.fpad` layout: `manifest.json` (format `protopad.fpad`, version, type, title), `content/document.json`, `layers.json` (FreePad), `assets/<id>` (binary layer files).

---

## FreePad Module Rules

- FreePad is a separate template in `TEMPLATES` and a separate block in `views`. It does not mix with doc/sheet/slides/todo internals.
- FreePad reuses `store`, `el()`, `router`, and `touchLock` from core — nothing else.
- Layer panel lives on the right edge, collapsible via arrow tab.
- Each layer has: type icon, name, visibility toggle, lock toggle.
- Clicking a layer loads that file type's toolset at the top.
- Toolbar tabs are context-sensitive to the selected layer's file type.
- Layer merge rules are non-destructive. The original layer is always preserved.

---

## The One-Line Test

Before committing anything: "Would I be embarrassed if a senior dev read this cold?" If yes, rewrite it.
