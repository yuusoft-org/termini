# rettangoli-tui Frontend Design

TUI frontend framework mirroring rettangoli-fe's patterns for terminal applications.

## Overview

| Web (rettangoli-fe) | TUI (rettangoli-tui) |
|---------------------|----------------------|
| Virtual DOM (Snabbdom) | Full re-render (fast for TUI) |
| DOM events | Keyboard/stdin events |
| Web Components | Plain component functions |
| Browser | Node.js terminal |

## Project Structure

```
my-app/
├── setup.js                    # Create patch, register deps
├── index.js                    # Entry point, render root
├── pages/
│   └── app/
│       ├── app.view.yaml       # Template
│       ├── app.store.js        # State + actions
│       └── app.handlers.js     # Event handlers
└── components/
    └── menu/
        ├── menu.view.yaml
        ├── menu.store.js
        └── menu.handlers.js
```

## setup.js

```javascript
import { createTuiPatch } from 'rettangoli-tui';

const componentDependencies = {
};

const pageDependencies = {
};

const deps = {
  components: componentDependencies,
  pages: pageDependencies,
};

const patch = createTuiPatch(import.meta.url);

export {
  patch,
  deps,
};
```

## index.js

```javascript
import { patch, deps } from './setup.js';

patch('<app></app>', deps);
```

## Three-File Pattern

### View (.view.yaml)

```yaml
template:
  - rtgl-view d=v w=f h=f:
      - rtgl-view w=f h=1 bgc=blue ph=1:
          - rtgl-text c=white bold: "${title}"
      - rtgl-view flex=1 d=v p=1:
          - $for item, i in items:
              - rtgl-text c="${i === selectedIndex ? 'cyan' : 'default'}": "${i === selectedIndex ? '>' : ' '} ${item.label}"
      - rtgl-view w=f h=1 bgc=brightBlack ph=1:
          - rtgl-text dim: "↑↓ Navigate  Enter Select  q Quit"
```

### Store (.store.js)

```javascript
export const createInitialState = () => ({
  title: 'My App',
  items: [],
  selectedIndex: 0
});

export const selectViewData = ({ state }) => ({
  title: state.title,
  items: state.items,
  selectedIndex: state.selectedIndex
});

export const moveUp = (state) => {
  if (state.selectedIndex > 0) {
    state.selectedIndex--;
  }
};

export const moveDown = (state) => {
  if (state.selectedIndex < state.items.length - 1) {
    state.selectedIndex++;
  }
};

export const getSelectedItem = ({ state }) => {
  return state.items[state.selectedIndex];
};
```

### Handlers (.handlers.js)

Single `handleKey` function handles all keyboard input:

```javascript
export const handleKey = (deps, event) => {
  const { store, render, exit } = deps;
  
  switch (event.key) {
    case 'up':
      store.moveUp();
      render();
      break;
    case 'down':
      store.moveDown();
      render();
      break;
    case 'enter':
      const item = store.getSelectedItem();
      console.log(`Selected: ${item.label}`);
      break;
    case 'q':
      exit();
      break;
  }
};
```

## Pages vs Components

Both use the same three-file pattern but receive different deps:

| Type | Folder | Purpose | Deps |
|------|--------|---------|------|
| **Pages** | `pages/` | Top-level screens | Full app deps |
| **Components** | `components/` | Reusable UI parts | Scoped deps |

This separation enables:
- Better organization at scale
- Different dependency injection per type
- Clear distinction between screens and widgets

## Handler Dependencies (deps)

The framework **auto-injects** component-specific deps:

```javascript
{
  // Auto-injected by framework
  store: {
    // All exported actions from .store.js (wrapped with Immer)
    moveUp: () => void,
    moveDown: () => void,
    // Selectors (read-only)
    getSelectedItem: () => item
  },
  render: () => void,           // Trigger re-render
  exit: (code?) => void,        // Exit application
  terminal: {
    cols: number,               // Terminal width
    rows: number                // Terminal height
  },
  
  // From setup.js deps (external dependencies)
  ...userDeps
}
```

## Key Event

```javascript
{
  key: string,    // 'up', 'down', 'enter', 'q', 'ctrl+c', etc.
  char?: string   // For printable characters: 'a', '1', ' ', etc.
}
```

Supported keys:
- Arrow keys: `up`, `down`, `left`, `right`
- Navigation: `enter`, `space`, `escape`, `tab`, `backspace`, `delete`, `home`, `end`, `pageup`, `pagedown`
- Modifiers: `ctrl+c`, `ctrl+s`, etc.
- Characters: any printable character

## Lifecycle

```
patch('<app></app>', deps)
       │
       ▼
Load component files by convention
(app.view.yaml, app.store.js, app.handlers.js)
       │
       ▼
createInitialState()
       │
       ▼
Initial render()
       │
       ▼
Input loop (stdin)
  key event → handleKey(deps, event)
       │
       ▼
exit() or Ctrl+C
  → restore terminal
```

## File Convention

Components are loaded by folder name. For `<app></app>`:
- Looks in `pages/app/` or `components/app/`
- Loads `app.view.yaml`, `app.store.js`, `app.handlers.js`

## Differences from rettangoli-fe

| Aspect | rettangoli-fe | rettangoli-tui |
|--------|---------------|----------------|
| Entry | `patch(h('app'), ...)` | `patch('<app></app>', deps)` |
| Events | DOM events (click, input) | Single `handleKey` |
| Render | Snabbdom diff/patch | Full re-render |
| Target | Browser DOM | Terminal stdout |
| Components | Web Components | Plain functions |
