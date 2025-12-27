# Layout Engine Design

A simplified flexbox layout engine for terminal grids.

## Input / Output

### Input

```javascript
// 1. Node tree (parsed from YAHTML - attribute names preserved)
const tree = {
  type: 'flex',
  d: 'v',                 // direction
  w: 'f',                 // width
  h: 'f',                 // height
  bgc: 'blue',
  children: [
    { type: 'text', content: 'Hello', c: 'white', bold: true },
    { type: 'flex', d: 'h', children: [...] }
  ]
};

// 2. Terminal dimensions
const viewport = { cols: 80, rows: 24 };
```

### Output

```javascript
// Same tree, layout just ADDS computed position/size
const result = {
  type: 'flex',
  d: 'v',
  w: 'f',
  h: 'f',
  bgc: 'blue',
  // ↓ ADDED BY LAYOUT ↓
  row: 1,
  col: 1,
  computedWidth: 80,
  computedHeight: 24,
  children: [
    { 
      type: 'text', 
      content: 'Hello',
      c: 'white',
      bold: true,
      row: 1,
      col: 1,
      computedWidth: 5,
      computedHeight: 1
    },
    // ...
  ]
};
```

**What the renderer needs (all available):**

| For | Properties |
|-----|------------|
| Cursor position | `row`, `col` |
| Text content | `content`, `color`, `bold`, `dim`, `italic`, `underline`, `strike` |
| Background fill | `bgc`, `computedWidth`, `computedHeight` |
| Borders | `border.style`, `border.color`, `computedWidth`, `computedHeight` |

**Example conversion to ansi-json:**

```javascript
// Positioned node:
{ type: 'text', content: 'Hello', color: 'cyan', bold: true, row: 3, col: 5 }

// Becomes ansi-json:
[
  { ctrl: 'cursor', to: { row: 3, col: 5 } },
  { text: 'Hello', style: { fg: 'cyan', bold: true } }
]

// Background fill (row 1, col 1, 40 wide):
{ type: 'flex', bgc: 'blue', row: 1, col: 1, computedWidth: 40, computedHeight: 1 }

// Becomes:
[
  { ctrl: 'cursor', to: { row: 1, col: 1 } },
  { text: '                                        ', style: { bg: 'blue' } }  // 40 spaces
]
```

### Function Signature

```javascript
/**
 * @param {object} tree - Node tree
 * @param {{ cols: number, rows: number }} viewport - Terminal size
 * @returns {object} - Same tree with row, col, computedWidth, computedHeight added
 */
function layout(tree, viewport) { ... }
```

---

## Overview

```
Node Tree  →  Measure  →  Layout  →  Position  →  Positioned Nodes
                 ↑                       ↑
           intrinsic sizes         terminal size
```

## Coordinate System

```
(1,1)─────────────────────────→ col
  │
  │    ┌──────────────┐
  │    │ (row=2,col=3)│
  │    │              │
  │    └──────────────┘
  │
  ↓
 row
```

- Origin: `(1, 1)` top-left (ANSI standard)
- Units: characters (integers only)
- No sub-character positioning

---

## Node Types

Attribute names match yahtml exactly - no mapping needed.

### FlexNode (rtgl-view)

```javascript
{
  type: 'flex',
  id: 'header',
  d: 'v',                // 'v' | 'h'
  ah: 's',               // 's' | 'c' | 'e' (start/center/end)
  av: 's',               // 's' | 'c' | 'e'
  w: 'f',                // 'f' | number | '50%'
  h: 'f',                // 'f' | number | '50%'
  p: 0,                  // padding (all sides) or { t, r, b, l }
  m: 0,                  // margin (all sides) or { t, r, b, l }
  g: 0,                  // gap
  flex: 0,               // flex grow factor (0 = fixed)
  bgc: null,             // background color
  bc: null,              // border color
  bw: 0,                 // border width (0 or 1)
  bs: 'single',          // border style: 'single' | 'double' | 'rounded' | 'heavy'
  pos: null,             // null (flow) | 'abs'
  top: null,             // absolute positioning
  left: null,
  z: 0,                  // z-index
  children: []
}
```

### TextNode (rtgl-text)

```javascript
{
  type: 'text',
  content: 'Hello',
  c: null,               // color (foreground)
  bold: false,
  dim: false,
  italic: false,
  underline: false,
  strike: false,
  ta: 's'                // text align: 's' | 'c' | 'e'
}
```

---

## Layout Algorithm

### Phase 1: Measure (Bottom-Up)

Calculate intrinsic size of each node.

```
measureNode(node) → { width, height }
```

**Text nodes:**
```javascript
measure(textNode) = {
  width: textNode.content.length,
  height: 1
}
```

**Flex nodes (vertical):**
```javascript
measure(flexNode) = {
  width: max(children.outerWidth) + padding.l + padding.r + border*2,
  height: sum(children.outerHeight) + gaps + padding.t + padding.b + border*2
}
// where outerWidth = child.width + child.margin.l + child.margin.r
// and outerHeight = child.height + child.margin.t + child.margin.b
```

**Flex nodes (horizontal):**
```javascript
measure(flexNode) = {
  width: sum(children.outerWidth) + gaps + padding.l + padding.r + border*2,
  height: max(children.outerHeight) + padding.t + padding.b + border*2
}
```

### Phase 2: Layout (Top-Down)

Distribute available space and compute final sizes.

```
layoutNode(node, availableWidth, availableHeight) → { width, height }
```

**Algorithm:**

```javascript
function layoutFlex(node, availW, availH) {
  // 1. Resolve own size
  const width = resolveSize(node.width, availW);
  const height = resolveSize(node.height, availH);
  
  // 2. Calculate content area (subtract padding + border)
  const contentW = width - padding.l - padding.r - border*2;
  const contentH = height - padding.t - padding.b - border*2;
  
  // 3. Separate fixed vs flex children
  const fixed = children.filter(c => c.flex === 0);
  const flexible = children.filter(c => c.flex > 0);
  
  // 4. Measure fixed children
  const fixedSize = sum(fixed.map(c => measure(c)[mainAxis]));
  const totalGaps = (children.length - 1) * gap;
  
  // 5. Distribute remaining to flex children
  const remaining = mainAxisSize - fixedSize - totalGaps;
  const flexTotal = sum(flexible.map(c => c.flex));
  
  flexible.forEach(child => {
    child.computedSize = (child.flex / flexTotal) * remaining;
  });
  
  // 6. Layout each child with its allocated space
  children.forEach(child => {
    layoutNode(child, childAvailW, childAvailH);
  });
  
  return { width, height };
}
```

**Size resolution:**
```javascript
function resolveSize(size, available) {
  if (size === 'f') return available;           // fill
  if (typeof size === 'number') return size;    // fixed
  if (typeof size === 'string' && size.endsWith('%')) {
    return Math.floor(available * parseInt(size) / 100);
  }
  return available;  // default fill
}
```

### Phase 3: Position (Top-Down)

Assign absolute `(row, col)` to each node.

```
positionNode(node, startRow, startCol) → assigns node.row, node.col
```

**Algorithm:**

```javascript
function positionFlex(node, row, col) {
  node.row = row;
  node.col = col;
  
  // Content area start (inside padding + border)
  let cursorRow = row + padding.t + (border ? 1 : 0);
  let cursorCol = col + padding.l + (border ? 1 : 0);
  
  const contentW = node.width - padding.l - padding.r - border*2;
  const contentH = node.height - padding.t - padding.b - border*2;
  
  children.forEach(child => {
    // Apply child's margin
    cursorRow += child.margin.t;
    cursorCol += child.margin.l;
    
    // Align on cross axis
    const offset = alignOffset(node.alignH/alignV, contentSize, childSize);
    
    if (node.direction === 'v') {
      positionNode(child, cursorRow, cursorCol + offset);
      cursorRow += child.height + child.margin.b + node.gap;
    } else {
      positionNode(child, cursorRow + offset, cursorCol);
      cursorCol += child.width + child.margin.r + node.gap;
    }
  });
}

function alignOffset(align, container, child) {
  if (align === 's') return 0;
  if (align === 'c') return Math.floor((container - child) / 2);
  if (align === 'e') return container - child;
}
```

---

## Absolute Positioning

Nodes with `position: 'abs'` skip the flex flow.

```javascript
{
  type: 'flex',
  position: 'abs',
  top: 5,
  left: 10,
  width: 30,
  height: 10,
  zIndex: 10,
  children: [...]
}
```

**Rendering order:**
1. Layout and render flow nodes (position: null)
2. Sort absolute nodes by zIndex
3. Position absolute nodes using `top`/`left` (relative to parent or screen)
4. Render absolute nodes on top

**Popup example:**
```yaml
- rtgl-view w=f h=f:
    - rtgl-text: "Background content"
    - rtgl-view pos=abs top=5 left=10 w=30 h=8 bgc=black bc=white:
        - rtgl-text: "Popup title"
        - rtgl-text: "Popup content"
```

---

## Border Handling

Borders consume 1 character on each side.

```
┌──────────────┐  ← border row
│ padding      │
│   ┌──────┐   │
│   │content   │
│   └──────┘   │
│              │
└──────────────┘
```

**Box-drawing characters:**
```javascript
const BORDERS = {
  single:  { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│' },
  double:  { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║' },
  rounded: { tl: '╭', tr: '╮', bl: '╰', br: '╯', h: '─', v: '│' },
  heavy:   { tl: '┏', tr: '┓', bl: '┗', br: '┛', h: '━', v: '┃' },
  ascii:   { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' }
};
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Content overflows | Clip (don't wrap by default) |
| Negative remaining space | Flex children get 0, fixed children clip |
| No flex children | Fixed children positioned, remaining space empty |
| All flex children | Divide space proportionally |
| Empty container | Render padding/border only |
| Zero-size container | Skip rendering |

---

## Complexity

| Component | Approx Lines |
|-----------|--------------|
| Measure pass | ~60 |
| Layout pass | ~100 |
| Position pass | ~80 |
| Size resolution | ~30 |
| Alignment | ~20 |
| Margin handling | ~30 |
| Absolute positioning | ~50 |
| Border handling | ~40 |
| **Total** | **~410** |

Not complex enough to warrant a separate package. Keep in `src/layout.js`.
