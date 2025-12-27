# rettangoli-tui Frontend Architecture

Implementation details for the TUI frontend framework.

## Web → TUI Mapping

| Web (rettangoli-fe) | Purpose | TUI (rettangoli-tui) |
|---------------------|---------|----------------------|
| **Snabbdom** | Virtual DOM diffing | Not needed - full re-render |
| **Web Components** | Encapsulation | Plain objects/functions |
| **DOM** | Render target | Terminal stdout |
| **Shadow DOM** | Style isolation | N/A (no CSS) |
| **DOM Events** | User input | stdin key events |
| **Immer** | State management | Immer (same) |
| **Jempl** | Templates | Jempl (same) |

## Why No Virtual DOM?

**Web needs diffing:**
- DOM manipulation is slow
- Minimal changes = better performance
- Reflows/repaints are expensive

**TUI doesn't need it:**
- Writing to stdout is fast (~1ms for typical UI)
- Alternate screen buffer prevents flicker
- No layout engine in terminal (we compute positions)
- Full re-render is cheap

## Data Flow

```
patch('<app></app>', deps)
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│  1. Resolve component from deps.pages or deps.components        │
│  2. Load sibling .view.yaml and .handlers.js by convention      │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│  view.yaml ──► Jempl ──► Node Tree ──► Layout ──► ansi-json     │
│                                           │            │        │
│                                    rettangoli-tui      │        │
│                                    (render/)           ▼        │
│                                           └───────► stdout      │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│  stdin ──► parseKey ──► handleKey(deps, event) ──► render()     │
└─────────────────────────────────────────────────────────────────┘
```

## File Structure

```
packages/rettangoli-tui/
├── src/
│   ├── index.js           # Main exports
│   ├── render/
│   │   ├── parser.js      # YAHTML to node tree
│   │   ├── layout.js      # Layout engine
│   │   └── render.js      # Node tree to ansi-json
│   └── fe/
│       ├── patch.js       # createTuiPatch(), main entry
│       ├── runtime.js     # Terminal setup, render loop
│       ├── input.js       # Key parsing, raw mode
│       ├── component.js   # Component loader (by convention)
│       ├── store.js       # Immer-based store wrapper
│       └── template.js    # Jempl integration
├── examples/
│   ├── render/            # Render-only examples
│   └── fe/                # Frontend framework examples
│       ├── hello/
│       └── menu/
└── docs/
    ├── UI-DESIGN.md
    ├── LAYOUT.md
    ├── FE-DESIGN.md
    └── FE-ARCHITECTURE.md
```

## Module Breakdown

| Module | Lines | Purpose |
|--------|-------|---------|
| `patch.js` | ~50 | `createTuiPatch()`, orchestrates everything |
| `runtime.js` | ~100 | Terminal setup/teardown, render loop |
| `input.js` | ~80 | Raw mode, key parsing |
| `component.js` | ~80 | Load component by folder convention |
| `store.js` | ~50 | Immer wrapper |
| `template.js` | ~60 | Jempl integration |
| **Total** | **~420** | |

## Dependencies

| Package | Source | Purpose |
|---------|--------|---------|
| `ansi-json` | This monorepo | ANSI escape sequences |
| `jempl` | npm | Template engine ($for, $if, ${var}) |
| `immer` | npm | Immutable state |
| `yaml` | npm | Parse .view.yaml |

## Module Details

### patch.js (~50 lines)

Main entry point. Creates the patch function.

```javascript
import { createRuntime } from './runtime.js';
import { loadComponent } from './component.js';

export function createTuiPatch(baseUrl) {
  return function patch(tagString, deps) {
    // Parse tag: '<app></app>' → 'app'
    const tagName = parseTag(tagString);
    
    // Load component by convention from pages/ or components/
    const component = loadComponent(baseUrl, tagName);
    
    // Create and start runtime
    const runtime = createRuntime(component, deps);
    runtime.start();
  };
}
```

### runtime.js (~100 lines)

Terminal management and render loop.

```javascript
import { createInputHandler } from './input.js';
import { renderTemplate } from './template.js';
import { layout, renderToAnsiJson } from '../render/index.js';
import { render as toAnsi } from 'ansi-json';

export function createRuntime(component, deps) {
  const { template, store, handlers } = component;
  
  function render() {
    const viewData = store.selectViewData();
    const tree = renderTemplate(template, viewData);
    const positioned = layout(tree, { 
      cols: process.stdout.columns, 
      rows: process.stdout.rows 
    });
    const ansiJson = renderToAnsiJson(positioned);
    
    process.stdout.write('\x1b[H');  // cursor home
    process.stdout.write(toAnsi(ansiJson));
  }
  
  function start() {
    setupTerminal();
    render();
    
    const handlerDeps = {
      store,
      render,
      exit: stop,
      terminal: {
        cols: process.stdout.columns,
        rows: process.stdout.rows
      }
    };
    
    createInputHandler((event) => {
      handlers.handleKey(handlerDeps, event);
    });
  }
  
  function stop(code = 0) {
    restoreTerminal();
    process.exit(code);
  }
  
  return { render, start, stop };
}

function setupTerminal() {
  process.stdout.write('\x1b[?1049h');  // alternate screen
  process.stdout.write('\x1b[?25l');    // hide cursor
  process.stdout.write('\x1b[2J');      // clear
  process.stdin.setRawMode(true);
  process.stdin.resume();
}

function restoreTerminal() {
  process.stdout.write('\x1b[?25h');    // show cursor
  process.stdout.write('\x1b[?1049l');  // restore screen
  process.stdin.setRawMode(false);
  process.stdin.pause();
}
```

### input.js (~80 lines)

Raw mode and key parsing.

```javascript
const KEY_MAP = {
  '\x1b[A': 'up',
  '\x1b[B': 'down', 
  '\x1b[C': 'right',
  '\x1b[D': 'left',
  '\x1b[H': 'home',
  '\x1b[F': 'end',
  '\x1b[5~': 'pageup',
  '\x1b[6~': 'pagedown',
  '\x1b[3~': 'delete',
  '\r': 'enter',
  '\t': 'tab',
  '\x7f': 'backspace',
  '\x1b': 'escape',
  ' ': 'space',
  '\x03': 'ctrl+c',
  '\x13': 'ctrl+s',
};

export function parseKey(data) {
  if (KEY_MAP[data]) {
    return { key: KEY_MAP[data] };
  }
  if (data.length === 1 && data >= ' ' && data <= '~') {
    return { key: data, char: data };
  }
  return { key: 'unknown', raw: data };
}

export function createInputHandler(onKey) {
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (data) => {
    const event = parseKey(data);
    
    // Always handle Ctrl+C
    if (event.key === 'ctrl+c') {
      process.emit('SIGINT');
      return;
    }
    
    onKey(event);
  });
}
```

### component.js (~80 lines)

Load component files by folder convention.

```javascript
import { readFileSync } from 'fs';
import { parse as parseYaml } from 'yaml';
import { createStore } from './store.js';

export async function loadComponent(baseUrl, name) {
  // Try pages/ first, then components/
  let dir = new URL(`./pages/${name}/`, baseUrl);
  
  // Load all three files by convention
  const viewPath = new URL(`${name}.view.yaml`, dir);
  const storePath = new URL(`${name}.store.js`, dir);
  const handlersPath = new URL(`${name}.handlers.js`, dir);
  
  const viewYaml = readFileSync(viewPath, 'utf8');
  const template = parseYaml(viewYaml).template;
  
  const storeDef = await import(storePath);
  const handlers = await import(handlersPath);
  
  const store = createStore(storeDef);
  
  return { template, store, handlers };
}
```

### store.js (~50 lines)

Immer wrapper for state management.

```javascript
import { produce } from 'immer';

export function createStore(storeDef) {
  let state = storeDef.createInitialState();
  
  const actions = {};
  
  for (const [name, fn] of Object.entries(storeDef)) {
    if (name === 'createInitialState') continue;
    
    if (name.startsWith('select') || name.startsWith('get')) {
      // Selector - read only
      actions[name] = (...args) => fn({ state }, ...args);
    } else if (typeof fn === 'function') {
      // Action - mutates state via Immer
      actions[name] = (...args) => {
        state = produce(state, draft => fn(draft, ...args));
      };
    }
  }
  
  return actions;
}
```

### template.js (~60 lines)

Jempl integration for template rendering.

```javascript
import { render as jemplRender } from 'jempl';

export function renderTemplate(template, viewData) {
  // Jempl handles $for, $if, ${interpolation}
  return jemplRender(template, viewData);
}
```

## Terminal Setup/Teardown

```javascript
// Setup
process.stdout.write('\x1b[?1049h');  // alternate screen buffer
process.stdout.write('\x1b[?25l');    // hide cursor
process.stdout.write('\x1b[2J');      // clear screen
process.stdin.setRawMode(true);       // raw mode
process.stdin.resume();

// Teardown
process.stdout.write('\x1b[?25h');    // show cursor
process.stdout.write('\x1b[?1049l');  // restore main buffer
process.stdin.setRawMode(false);      // cooked mode
process.stdin.pause();

// Ensure cleanup
process.on('SIGINT', restoreTerminal);
process.on('SIGTERM', restoreTerminal);
process.on('exit', restoreTerminal);
```

## Implementation Order

1. **input.js** - Raw mode + key parsing (can test standalone)
2. **store.js** - Immer wrapper (can test standalone)
3. **template.js** - Jempl integration
4. **component.js** - Component loader
5. **runtime.js** - Terminal + render loop
6. **patch.js** - Main entry point
7. **index.js** - Public exports

## Implementation Plan

### Phase 1: Core
- [ ] `input.js` - Key parsing
- [ ] `store.js` - Immer wrapper
- [ ] `runtime.js` - Terminal setup, render loop

### Phase 2: Component Loading
- [ ] `component.js` - Load by convention
- [ ] `template.js` - Jempl integration
- [ ] `patch.js` - Main entry

### Phase 3: Examples & Testing
- [ ] hello example working
- [ ] menu example working
- [ ] Tests
