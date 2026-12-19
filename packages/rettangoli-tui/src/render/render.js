/**
 * @fileoverview Render positioned node tree to ansi-json
 */

const BORDERS = {
  single:  { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│' },
  double:  { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║' },
  rounded: { tl: '╭', tr: '╮', bl: '╰', br: '╯', h: '─', v: '│' },
  heavy:   { tl: '┏', tr: '┓', bl: '┗', br: '┛', h: '━', v: '┃' },
  ascii:   { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' }
};

/**
 * Map semantic colors to ansi-json colors.
 */
const COLOR_MAP = {
  'fg': 'default',
  'bg': 'default',
  'ac': 'cyan',
  'ac-fg': 'cyan',
  'mu': 'brightBlack',
  'mu-fg': 'brightBlack',
  'er': 'red',
  'er-fg': 'red',
  'su': 'green',
  'su-fg': 'green',
  'wa': 'yellow',
  'wa-fg': 'yellow'
};

/**
 * Resolve color to ansi-json color name.
 * @param {string} color
 * @returns {string}
 */
function resolveColor(color) {
  if (!color) return null;
  return Object.hasOwn(COLOR_MAP, color) ? COLOR_MAP[color] : color;
}

/**
 * Build style object for ansi-json.
 * @param {object} node
 * @returns {object|null}
 */
function buildStyle(node) {
  const style = {};
  
  if (node.c) style.fg = resolveColor(node.c);
  if (node.bgc) style.bg = resolveColor(node.bgc);
  if (node.bold) style.bold = true;
  if (node.dim) style.dim = true;
  if (node.italic) style.italic = true;
  if (node.underline) style.underline = true;
  if (node.strike) style.strike = true;
  
  return Object.keys(style).length > 0 ? style : null;
}

/**
 * Render a text node.
 * @param {object} node
 * @param {Array} output - ansi-json content array
 * @param {object} inheritedStyle - inherited style from parent
 */
function renderText(node, output, inheritedStyle = {}) {
  const content = node.content || '';
  if (!content) return;
  
  output.push({ ctrl: 'cursor', to: { row: node.row, col: node.col } });
  
  // Merge inherited style with node's own style (node style takes precedence)
  const nodeStyle = buildStyle(node);
  const style = { ...inheritedStyle, ...nodeStyle };
  
  if (Object.keys(style).length > 0) {
    output.push({ text: content, style });
  } else {
    output.push(content);
  }
}

/**
 * Render background fill for a flex node.
 * @param {object} node
 * @param {Array} output
 */
function renderBackground(node, output) {
  const bgc = resolveColor(node.bgc);
  if (!bgc) return;
  
  const w = node.computedWidth;
  const h = node.computedHeight;
  const fill = ' '.repeat(w);
  const style = { bg: bgc };
  
  for (let r = 0; r < h; r++) {
    output.push({ ctrl: 'cursor', to: { row: node.row + r, col: node.col } });
    output.push({ text: fill, style });
  }
}

/**
 * Render border for a flex node.
 * @param {object} node
 * @param {Array} output
 */
function renderBorder(node, output) {
  const bs = node.bs || 'single';
  const bc = resolveColor(node.bc);
  const chars = Object.hasOwn(BORDERS, bs) ? BORDERS[bs] : BORDERS.single;
  
  const w = node.computedWidth;
  const h = node.computedHeight;
  const row = node.row;
  const col = node.col;
  
  const style = bc ? { fg: bc } : null;
  
  // Top border
  const topLine = chars.tl + chars.h.repeat(Math.max(0, w - 2)) + chars.tr;
  output.push({ ctrl: 'cursor', to: { row, col } });
  if (style) {
    output.push({ text: topLine, style });
  } else {
    output.push(topLine);
  }
  
  // Side borders
  for (let r = 1; r < h - 1; r++) {
    output.push({ ctrl: 'cursor', to: { row: row + r, col } });
    if (style) {
      output.push({ text: chars.v, style });
    } else {
      output.push(chars.v);
    }
    
    output.push({ ctrl: 'cursor', to: { row: row + r, col: col + w - 1 } });
    if (style) {
      output.push({ text: chars.v, style });
    } else {
      output.push(chars.v);
    }
  }
  
  // Bottom border
  if (h > 1) {
    const bottomLine = chars.bl + chars.h.repeat(Math.max(0, w - 2)) + chars.br;
    output.push({ ctrl: 'cursor', to: { row: row + h - 1, col } });
    if (style) {
      output.push({ text: bottomLine, style });
    } else {
      output.push(bottomLine);
    }
  }
}

/**
 * Check if node has border.
 * @param {object} node
 * @returns {boolean}
 */
function hasBorder(node) {
  if (node.bw !== undefined && node.bw !== null) return node.bw > 0;
  return !!(node.bc || node.bs);
}

/**
 * Render a node and its children.
 * @param {object} node
 * @param {Array} output
 * @param {object} inheritedStyle - inherited style from parent
 */
function renderNode(node, output, inheritedStyle = {}) {
  // Skip absolute positioned nodes (rendered separately)
  if (node.pos === 'abs') return;
  
  if (node.type === 'text') {
    renderText(node, output, inheritedStyle);
    return;
  }
  
  // Flex node
  if (node.bgc) {
    renderBackground(node, output);
  }
  
  if (hasBorder(node)) {
    renderBorder(node, output);
  }
  
  // Build inherited style for children (include this node's bgc)
  const childInheritedStyle = { ...inheritedStyle };
  if (node.bgc) {
    childInheritedStyle.bg = resolveColor(node.bgc);
  }
  
  // Render children
  if (node.children) {
    for (const child of node.children) {
      renderNode(child, output, childInheritedStyle);
    }
  }
}

/**
 * Collect absolute nodes in z-order.
 * @param {object} node
 * @param {Array} absolutes
 */
function collectAbsolutes(node, absolutes) {
  if (node.pos === 'abs') {
    absolutes.push(node);
  }
  if (node.children) {
    for (const child of node.children) {
      collectAbsolutes(child, absolutes);
    }
  }
}

/**
 * Render positioned tree to ansi-json.
 * @param {object} tree - Positioned node tree
 * @returns {{ content: Array }} - ansi-json document
 */
export function renderToAnsiJson(tree) {
  const content = [];
  
  // Render flow nodes
  renderNode(tree, content);
  
  // Render absolute nodes in z-order
  const absolutes = [];
  collectAbsolutes(tree, absolutes);
  absolutes.sort((a, b) => (a.z || 0) - (b.z || 0));
  
  for (const abs of absolutes) {
    // Render absolute node and its children
    if (abs.bgc) renderBackground(abs, content);
    if (hasBorder(abs)) renderBorder(abs, content);
    
    // Build inherited style for absolute node's children
    const absInheritedStyle = {};
    if (abs.bgc) {
      absInheritedStyle.bg = resolveColor(abs.bgc);
    }
    
    if (abs.children) {
      for (const child of abs.children) {
        renderNode(child, content, absInheritedStyle);
      }
    }
  }
  
  return { content };
}
