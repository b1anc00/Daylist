<div align="center">
  <img src="assets/icons/favicon.svg" width="64" alt="Daylist logo">
  <h1>Daylist</h1>
  <p><strong>A little better every day.</strong></p>
  <p>A calm, bilingual task manager for everyday planning.<br>Make space for what matters, one task at a time.</p>
  <p><strong><a href="https://b1anc00.github.io/Daylist/">Live Demo</a></strong> · <a href="https://github.com/b1anc00/Daylist">Source code</a></p>
  <p><code>HTML5</code> · <code>CSS3</code> · <code>Vanilla JavaScript</code> · <code>LocalStorage</code></p>
  <p><strong>English</strong> · <a href="README.ru.md">Русский</a></p>
  <p><a href="#features">Features</a> · <a href="#run-locally">Run locally</a> · <a href="#ai-assisted-development">AI-assisted development</a></p>
</div>

![Daylist — Paper theme, task list and completion progress](screenshots/desktop-light.png)

## About

Daylist was created as a take-home assignment for an AI-assisted developer internship. The brief was to build a simple website that lets users create, complete and delete tasks, with persistence across page reloads.

The result goes beyond the original requirements while keeping the experience deliberately simple: a focused interface, two visual themes, English and Russian localization, inline editing and intuitive task ordering. Everything runs in the browser, without an account, backend, runtime dependencies or build step.

## Features

| Everyday essentials | Thoughtful additions |
| --- | --- |
| Add, complete, reopen and delete tasks | Animated completion progress and live counters |
| Save tasks and their order across reloads | Filters: All, Active and Completed |
| Clear completed tasks | Inline editing and undoable deletion |
| English and Russian interface | Drag-and-drop ordering with keyboard support |
| Responsive layouts | Paper & Ink themes and system theme detection |

## Paper & Ink

Two themes, one visual identity. **Paper** combines a warm cream canvas, serif headings and muted green accents. **Ink** uses neutral graphite surfaces, keeping green for key actions and completion states.

<div align="center">
  <a href="screenshots/desktop-dark.png"><img src="screenshots/desktop-dark.png" width="720" alt="Ink theme on desktop"></a>
</div>

The layout adapts to smaller screens, with localized controls and touch-friendly interactions.

<div align="center">
  <img src="screenshots/mobile-light.png" width="230" alt="Paper theme on mobile, Russian interface">
  &nbsp;&nbsp;
  <img src="screenshots/mobile-dark.png" width="230" alt="Ink theme on mobile, Russian interface">
</div>

<details>
<summary>More interface states</summary>

| Empty list | Inline editing |
| :---: | :---: |
| [![Empty state](screenshots/empty-state.png)](screenshots/empty-state.png) | [![Editing a task](screenshots/task-editing.png)](screenshots/task-editing.png) |

All screenshots show the actual application. Sample tasks were added in isolated browser contexts; a fresh installation starts with an empty list.

</details>

## Run locally

No package installation or compilation is required.

**VS Code + Live Server** (recommended)

1. Clone or download this repository and open its folder in VS Code.
2. Install the Live Server extension if needed.
3. Right-click `index.html` and select **Open with Live Server**.

**Alternative: Python 3**

From the project directory, if Python is installed and available as `python`:

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Use Ctrl+C to stop the server. On systems where the command is `python3`, substitute it for `python`.

Serve the application over HTTP rather than opening `index.html` through `file://`, as browsers restrict local ES module loading. The repository root can also be hosted directly on GitHub Pages.

## Engineering highlights

- **Modular architecture.** Task operations, storage, rendering, localization and reordering are separated into ES modules.
- **Stable DOM updates.** Task rows are retained by ID, avoiding repeated appearance animations when completing tasks, filtering or switching languages. Existing editor drafts are preserved across language and theme changes.
- **Reliable local persistence.** Stored records are validated, duplicate IDs are filtered, and failed saves display a localized notice. Task text is rendered through `textContent` rather than interpreted as HTML.
- **Accessible interactions.** Semantic HTML, native form controls, visible keyboard focus, localized accessible names, live announcements and reduced-motion support.
- **Intentional reordering.** Pointer Events unify mouse and touch handling. The task model is updated only when a move is confirmed; Undo uses neighboring task IDs to preserve the order of surviving tasks.

### Project structure

```text
Daylist/
├── index.html           # Application layout and initial theme
├── css/style.css        # Responsive styles and theme tokens
├── js/
│   ├── app.js           # Application state and event coordination
│   ├── tasks.js         # Task operations, statistics and ordering
│   ├── storage.js       # LocalStorage and data validation
│   ├── ui.js            # DOM rendering and interface updates
│   ├── i18n.js          # English and Russian localization
│   └── reorder.js       # Pointer and keyboard reordering
├── assets/              # Favicon and reserved font directory
├── screenshots/         # Six real application screenshots
├── tests/
│   └── tasks.test.mjs   # Task ordering and Undo unit tests
├── README.md
└── README.ru.md
```

<details>
<summary>Keyboard controls for task ordering</summary>

Reordering is available in the **All** filter. Focus a task's six-dot handle, then use:

| Key | Action |
| --- | --- |
| Space / Enter | Pick up or drop the task |
| Up / Down | Move by one position |
| Home / End | Move to the first or last position |
| Escape | Cancel the move |
| Tab | Cancel and continue keyboard navigation |

Filtered views retain the saved order. Mouse and touch users can drag the handle directly.

</details>

## AI-assisted development

The project was developed through an iterative, developer-directed AI workflow rather than a single generation prompt. The brief was broken into functional milestones, followed by implementation, targeted verification and visual refinements.

| Role / tool | Contribution |
| --- | --- |
| Developer | Defined the scope, selected the design direction, reviewed the working interface, provided usability feedback and directed revisions. |
| ChatGPT | Helped with requirements, architecture, design concepts, implementation briefs, source review and documentation. |
| OpenAI Codex | Implemented the application, refactored rendering, fixed defects, added unit tests, performed Chromium checks and prepared screenshots. |

For example, manual review identified distracting task flicker and an overly green dark theme. The next iteration introduced ID-based DOM updates and a more neutral graphite palette. This feedback loop kept the implementation aligned with the intended user experience.

## Testing & quality

| Area | Verification |
| --- | --- |
| Core task operations, validation and persistence | Chromium / Playwright |
| Filters, editing, Undo, localization and themes | Chromium / Playwright |
| Mouse, emulated touch and keyboard ordering | Chromium / Playwright |
| Responsive layouts, long text and reduced motion | Chromium / Playwright |
| Task creation, validation, status, editing, deletion, statistics, ordering and Undo | 20 automated unit tests |

Browser checks were carried out during development using Codex and Playwright. The original six task-model tests were also rerun independently with Node.js 22.16.0 and all passed. The expanded suite now contains 20 tests; all passed in the final targeted check on Node.js 24.13.1.

On December 8, 2026, the published GitHub Pages application was checked in Chromium using an isolated browser context. The page, CSS, favicon and all six JavaScript modules loaded successfully. Task creation with the button and Enter, completion, deletion, and persistence after reload passed. No console errors or failed resource requests were observed.

To run the optional tests, use a recent Node.js release (verified with 22.16.0; Node.js 24+ also recommended):

```sh
node --test tests/tasks.test.mjs
```

Node.js is needed only for these tests, not to run the application.

### Current limitations

- Tasks and preferences are stored locally for the current browser and origin. There is no account, cloud sync, cross-tab synchronization or backup.
- Undo history and unconfirmed edits are session-only. Storage failures are reported in the interface.
- Firefox, Safari, physical touch devices and actual screen-reader output have not been verified. Browser automation during development used Chromium, including emulated touch.

---

<div align="center"><sub>Daylist · Small steps count.</sub></div>
