# rettangoli-tui Design Document

## Goal

Build a TUI framework that:
1. Uses YAHTML syntax (YAML-based markup)
2. Mirrors rettangoli-ui's primitives (`rtgl-view`, `rtgl-text`) with TUI-appropriate attributes
3. Outputs `ansi-json` for rendering to terminal

## Architecture Overview

```
YAHTML (YAML)  →  Parse  →  Layout Tree  →  Layout Engine  →  ansi-json  →  ANSI string
                                                ↑
                                          Terminal size
                                          (cols × rows)
```

## Example: YAHTML to ansi-json

### Input (YAHTML)

```yaml
- rtgl-view#root d=v ah=c av=c w=f h=f:
    - rtgl-view#header w=f bgc=blue ph=2 pv=1:
        - rtgl-text c=white bold: "My App"
    - rtgl-view#content flex=1 p=2:
        - rtgl-text: "Hello, World!"
    - rtgl-view#footer w=f bgc=gray:
        - rtgl-text c=white ta=c: "Press q to quit"
```

### Output (ansi-json)

```json
{
  "content": [
    { "ctrl": "cursor", "to": { "row": 1, "col": 1 } },
    { "ctrl": "clear", "mode": "screen" },
    
    { "ctrl": "cursor", "to": { "row": 1, "col": 1 } },
    { "text": "                    My App                    ", "style": { "bg": "blue", "fg": "white" } },
    
    { "ctrl": "cursor", "to": { "row": 3, "col": 3 } },
    { "text": "Hello, World!" },
    
    { "ctrl": "cursor", "to": { "row": 24, "col": 1 } },
    { "text": "              Press q to quit              ", "style": { "bg": "brightBlack", "fg": "white" } }
  ]
}
```

---

## Primitives

### rtgl-view (Container/Box)

Flexbox-like container that positions children.

| Attribute | Values | Description | TUI Mapping |
|-----------|--------|-------------|-------------|
| `d` | `v`, `h` | Direction (vertical/horizontal) | Stack children vertically or horizontally |
| `ah` | `s`, `c`, `e` | Align horizontal (start/center/end) | Pad with spaces to align |
| `av` | `s`, `c`, `e` | Align vertical (start/center/end) | Pad with empty lines to align |
| `w` | `f`, `<n>`, `<n>%` | Width (fill/fixed/percent) | Character columns |
| `h` | `f`, `<n>`, `<n>%` | Height (fill/fixed/percent) | Character rows |
| `wh` | same as w/h | Width and height | Shorthand |
| `p` | `xs`-`xl`, `<n>` | Padding (all sides) | Space characters |
| `ph`, `pv` | same | Padding horizontal/vertical | |
| `pt`, `pr`, `pb`, `pl` | same | Padding per side | |
| `m` | `xs`-`xl`, `<n>` | Margin (all sides) | Space outside box |
| `mh`, `mv` | same | Margin horizontal/vertical | |
| `mt`, `mr`, `mb`, `ml` | same | Margin per side | |
| `g` | `xs`-`xl`, `<n>` | Gap between children | Empty lines or spaces |
| `bgc` | color name | Background color | ANSI bg color |
| `bc` | color name | Border color | Box-drawing chars + color |
| `bw` | `xs`-`xl`, `<n>` | Border width | 0 or 1 (no thick borders in TUI) |
| `flex` | `<n>` | Flex grow factor | Proportional space distribution |

### rtgl-text (Text Content)

Text node with styling.

| Attribute | Values | Description | TUI Mapping |
|-----------|--------|-------------|-------------|
| `c` | color name | Text color | ANSI fg color |
| `s` | `xs`-`h1` | Size | Ignored in TUI (fixed char size) |
| `ta` | `l`, `c`, `r` | Text align | Pad with spaces |
| `bold` | flag | Bold text | SGR 1 |
| `dim` | flag | Dim text | SGR 2 |
| `italic` | flag | Italic text | SGR 3 |
| `underline` | flag | Underline | SGR 4 |
| `strike` | flag | Strikethrough | SGR 9 |

### rtgl-box (Border Box) - TUI-specific

Box with border using box-drawing characters.

| Attribute | Values | Description |
|-----------|--------|-------------|
| `border` | `single`, `double`, `rounded`, `heavy` | Border style |
| `bc` | color | Border color |
| `title` | string | Title in top border |

---

## Spacing Scale

Map size tokens to character units:

| Token | Pixels (web) | Characters (TUI) |
|-------|--------------|------------------|
| `xs` | 4px | 1 |
| `sm` | 8px | 1 |
| `md` | 12px | 2 |
| `lg` | 16px | 2 |
| `xl` | 24px | 3 |

---

## Color Mapping

Use semantic color names that map to ansi-json colors:

| Semantic | ansi-json color |
|----------|-----------------|
| `fg` | `default` (terminal fg) |
| `bg` | `default` (terminal bg) |
| `ac` | `cyan` (accent) |
| `ac-fg` | `cyan` |
| `mu` | `brightBlack` (muted) |
| `mu-fg` | `brightBlack` |
| `er` | `red` (error) |
| `er-fg` | `red` |
| `su` | `green` (success) |
| `su-fg` | `green` |
| `wa` | `yellow` (warning) |
| `wa-fg` | `yellow` |

Direct ANSI colors also work: `red`, `green`, `blue`, `cyan`, `magenta`, `yellow`, `white`, `black`, `brightRed`, etc.

---

## Layout Engine

See [LAYOUT.md](LAYOUT.md) for detailed design.

**Summary:**
- 3-phase algorithm: Measure → Layout → Position
- Simplified flexbox (direction, align, flex grow)
- Absolute positioning for popups (`pos=abs top=5 left=10`)
- Integer grid only (no subpixel)
- ~410 lines total

### Constraints

Terminal is a fixed grid: `cols × rows` (e.g., 80×24).

---

## Feasibility Analysis

### ✅ Feasible

| Feature | Notes |
|---------|-------|
| Flexbox layout (d, ah, av) | Core algorithm is the same |
| Fixed/fill sizing (w, h, wh) | Maps directly to cols/rows |
| Padding (p, ph, pv, etc.) | Space characters |
| Gap (g) | Empty lines or spaces |
| Colors (c, bgc) | Full ansi-json color support |
| Text styling (bold, italic, etc.) | Full SGR support |
| Borders | Box-drawing characters (┌┐└┘─│) |
| Nested layouts | Recursive layout algorithm |

### ⚠️ Partially Feasible

| Feature | Limitation |
|---------|------------|
| Percent widths (w=50%) | Needs terminal size query |
| Text wrapping | Needs word-wrap algorithm |
| Scrolling | Needs virtual viewport |
| Text sizes (s=h1) | All text same size in TUI |

### ❌ Not Feasible (Ignore)

| Feature | Why |
|---------|-----|
| Shadows | No shadow in terminal |
| Border radius | Characters are rectangular |
| Opacity | No alpha blending |
| Gradients | No gradients |
| Images | No image support (except sixel) |
| Sub-pixel positioning | Fixed character grid |

---

## Implementation Plan

### Phase 1: Core Layout

1. **element-parser** - Parse element declarations
   - Input: `"rtgl-view#id d=v w=f"` 
   - Output: `{ tag: "rtgl-view", id: "id", attrs: { d: "v", w: "f" } }`
   - Same syntax as yahtml but we process it ourselves

2. **tree-builder** - Convert parsed YAML to node tree
   - Walk the YAML array structure
   - Parse each element declaration
   - Build hierarchical node tree

3. **layout-engine** - Compute positions
   - Input: node tree + terminal size
   - Output: positioned nodes with { row, col, width, height }

4. **ansi-renderer** - Generate ansi-json
   - Walk positioned tree
   - Emit cursor moves + styled text

### Phase 2: Primitives

1. `rtgl-view` - Basic container with flex layout
2. `rtgl-text` - Text with styling
3. `rtgl-box` - Bordered container

### Phase 3: Advanced

1. Text wrapping
2. Scrollable regions
3. Viewport management

---

## API Design

yahtml takes **parsed YAML** (JS arrays), not raw strings. Use a YAML parser first:

```javascript
import { parse } from 'yaml';  // or js-yaml
import { render } from 'rettangoli-tui';
import { render as renderAnsi } from 'ansi-json';

// YAML string
const yamlStr = `
- rtgl-view d=v w=f h=f:
    - rtgl-text bold c=cyan: "Hello TUI"
`;

// Parse YAML to JS array
const tree = parse(yamlStr);

// Render to ansi-json
const ansiJson = render(tree, { cols: 80, rows: 24 });

// Render to ANSI string
const ansiString = renderAnsi(ansiJson);

process.stdout.write(ansiString);
```

Or pass the JS array directly:

```javascript
import { render } from 'rettangoli-tui';
import { render as renderAnsi } from 'ansi-json';

const tree = [
  { 'rtgl-view d=v w=f h=f': [
    { 'rtgl-text bold c=cyan': 'Hello TUI' }
  ]}
];

const ansiJson = render(tree, { cols: 80, rows: 24 });
process.stdout.write(renderAnsi(ansiJson));
```

### Options

```javascript
/**
 * @typedef {object} RenderOptions
 * @property {number} cols - Terminal width in columns
 * @property {number} rows - Terminal height in rows
 * @property {object} [theme] - Color theme overrides
 * @property {string} [theme.fg] - Default foreground
 * @property {string} [theme.bg] - Default background
 * @property {string} [theme.ac] - Accent color
 */
```

---

## File Structure

```
packages/rettangoli-tui/
├── src/
│   ├── index.js           # Main entry: render(yahtml, options)
│   ├── parser.js          # YAHTML to node tree
│   ├── layout.js          # Layout engine
│   ├── render.js          # Node tree to ansi-json
│   ├── primitives/
│   │   ├── view.js        # rtgl-view
│   │   ├── text.js        # rtgl-text
│   │   └── box.js         # rtgl-box
│   └── utils/
│       ├── spacing.js     # Token to char mapping
│       └── colors.js      # Semantic color mapping
├── spec/
│   ├── layout.spec.yaml
│   ├── view.spec.yaml
│   ├── text.spec.yaml
│   └── integration.spec.yaml
└── docs/
    └── DESIGN.md
```

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `yaml` | Parse YAML strings to JS (or `js-yaml`) |
| `ansi-json` | Render to ANSI escape sequences |

Note: We don't use `yahtml` directly since it outputs HTML. We parse element declarations ourselves using the same syntax (`element#id.class attr=val`).

---

## Open Questions

1. **Terminal size detection** - Should we auto-detect via `process.stdout.columns/rows`?
2. **Reactive updates** - Should we support diff-based re-rendering?
3. **Input handling** - Out of scope for now (focus on output/rendering)
4. **Box-drawing characters** - Which character set? (Unicode box-drawing vs ASCII)

---

## Conclusion

**This is feasible.** The core layout algorithm (flexbox-like) translates well to terminal grids. The main work is:

1. Parsing YAHTML element declarations with shorthand attributes
2. Implementing a simplified flex layout engine
3. Generating positioned ansi-json output

The rettangoli-ui attribute shorthand (`d=v`, `ah=c`, `w=f`) works well for TUI since it's concise and the concepts (direction, alignment, sizing) apply directly.
