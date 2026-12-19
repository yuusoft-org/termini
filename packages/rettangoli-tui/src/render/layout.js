/**
 * @fileoverview Layout engine for terminal grids
 * 
 * Three-phase layout:
 * 1. Measure - compute intrinsic sizes (bottom-up)
 * 2. Layout - distribute space (top-down)
 * 3. Position - assign row/col coordinates (top-down)
 */

const SPACING = { xs: 1, sm: 1, md: 2, lg: 2, xl: 3 };

/**
 * Resolve spacing value (token or number).
 * @param {string|number|undefined} value
 * @returns {number}
 */
function resolveSpacing(value) {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  return Object.hasOwn(SPACING, value) ? SPACING[value] : 0;
}

/**
 * Pick the first defined spacing value, so an explicit 0 wins.
 * @param {...*} values
 * @returns {*}
 */
function pickSpacing(...values) {
  return values.find(v => v !== undefined && v !== null);
}

/**
 * Resolve size value.
 * @param {string|number|undefined} size - 'f', number, or '50%'
 * @param {number} available - Available space
 * @returns {number}
 */
function resolveSize(size, available) {
  if (size === 'f' || size === undefined) return available;
  if (typeof size === 'number') return size;
  if (typeof size === 'string' && size.endsWith('%')) {
    return Math.floor(available * parseInt(size) / 100);
  }
  return available;
}

/**
 * Expand padding shorthand to { t, r, b, l }.
 * @param {object} node
 * @returns {{ t: number, r: number, b: number, l: number }}
 */
function getPadding(node) {
  return {
    t: resolveSpacing(pickSpacing(node.pt, node.pv, node.p)),
    r: resolveSpacing(pickSpacing(node.pr, node.ph, node.p)),
    b: resolveSpacing(pickSpacing(node.pb, node.pv, node.p)),
    l: resolveSpacing(pickSpacing(node.pl, node.ph, node.p))
  };
}

/**
 * Expand margin shorthand to { t, r, b, l }.
 * @param {object} node
 * @returns {{ t: number, r: number, b: number, l: number }}
 */
function getMargin(node) {
  return {
    t: resolveSpacing(pickSpacing(node.mt, node.mv, node.m)),
    r: resolveSpacing(pickSpacing(node.mr, node.mh, node.m)),
    b: resolveSpacing(pickSpacing(node.mb, node.mv, node.m)),
    l: resolveSpacing(pickSpacing(node.ml, node.mh, node.m))
  };
}

/**
 * Check if node has border.
 * @param {object} node
 * @returns {number} - Border width (0 or 1)
 */
function getBorderWidth(node) {
  if (node.bw !== undefined && node.bw !== null) return resolveSpacing(node.bw) > 0 ? 1 : 0;
  if (node.bc || node.bs) return 1;
  return 0;
}

/**
 * Measure intrinsic size of a node.
 * @param {object} node
 * @returns {{ w: number, h: number }}
 */
function measure(node) {
  if (node.type === 'text') {
    const content = node.content || '';
    const lines = content.split('\n');
    return {
      w: Math.max(...lines.map(l => l.length), 0),
      h: lines.length
    };
  }
  
  // Flex node
  const padding = getPadding(node);
  const border = getBorderWidth(node);
  const gap = resolveSpacing(node.g);
  const children = (node.children || []).filter(c => c.pos !== 'abs');
  const d = node.d || 'v';
  
  if (children.length === 0) {
    return {
      w: padding.l + padding.r + border * 2,
      h: padding.t + padding.b + border * 2
    };
  }
  
  // Measure children
  const childSizes = children.map(c => {
    const size = measure(c);
    const margin = getMargin(c);
    return {
      w: size.w + margin.l + margin.r,
      h: size.h + margin.t + margin.b
    };
  });
  
  const totalGap = (children.length - 1) * gap;
  
  if (d === 'h') {
    return {
      w: childSizes.reduce((sum, s) => sum + s.w, 0) + totalGap + padding.l + padding.r + border * 2,
      h: Math.max(...childSizes.map(s => s.h)) + padding.t + padding.b + border * 2
    };
  } else {
    return {
      w: Math.max(...childSizes.map(s => s.w)) + padding.l + padding.r + border * 2,
      h: childSizes.reduce((sum, s) => sum + s.h, 0) + totalGap + padding.t + padding.b + border * 2
    };
  }
}

/**
 * Layout a node tree.
 * @param {object} node - Root node
 * @param {number} availW - Available width
 * @param {number} availH - Available height
 */
function layoutNode(node, availW, availH) {
  if (node.type === 'text') {
    const content = node.content || '';
    const lines = content.split('\n');
    node.computedWidth = Math.max(...lines.map(l => l.length), 0);
    node.computedHeight = lines.length;
    return;
  }
  
  // Resolve own size
  node.computedWidth = resolveSize(node.w, availW);
  node.computedHeight = resolveSize(node.h, availH);
  
  const padding = getPadding(node);
  const border = getBorderWidth(node);
  const gap = resolveSpacing(node.g);
  const d = node.d || 'v';
  const children = (node.children || []).filter(c => c.pos !== 'abs');
  
  if (children.length === 0) return;
  
  // Content area
  const contentW = node.computedWidth - padding.l - padding.r - border * 2;
  const contentH = node.computedHeight - padding.t - padding.b - border * 2;
  
  // Separate fixed vs flex children
  const totalGap = (children.length - 1) * gap;
  const mainAxis = d === 'h' ? 'w' : 'h';
  const crossAxis = d === 'h' ? 'h' : 'w';
  const mainSize = d === 'h' ? contentW : contentH;
  const crossSize = d === 'h' ? contentH : contentW;
  
  // First pass: measure fixed children
  let fixedTotal = 0;
  let flexTotal = 0;
  
  for (const child of children) {
    const margin = getMargin(child);
    const marginMain = d === 'h' ? margin.l + margin.r : margin.t + margin.b;
    const childMainSpec = d === 'h' ? child.w : child.h;
    
    // Treat flex > 0 OR main axis size = 'f' as flex children
    if ((child.flex && child.flex > 0) || childMainSpec === 'f') {
      flexTotal += child.flex || 1;
    } else {
      // Use explicit size if specified, otherwise measure intrinsic size
      let childMain;
      if (childMainSpec !== undefined) {
        childMain = resolveSize(childMainSpec, mainSize);
      } else {
        const measured = measure(child);
        childMain = d === 'h' ? measured.w : measured.h;
      }
      fixedTotal += childMain + marginMain;
    }
  }
  
  // Calculate space for flex children
  const remaining = Math.max(0, mainSize - fixedTotal - totalGap);
  
  // Second pass: layout each child
  for (const child of children) {
    const margin = getMargin(child);
    const marginCross = d === 'h' ? margin.t + margin.b : margin.l + margin.r;
    const childMainSpec = d === 'h' ? child.w : child.h;
    
    let childMainSize, childCrossSize;
    
    // Treat flex > 0 OR main axis size = 'f' as flex children
    if ((child.flex && child.flex > 0) || childMainSpec === 'f') {
      const flexValue = child.flex || 1;
      childMainSize = Math.floor((flexValue / flexTotal) * remaining);
    } else {
      // Use explicit size if specified, otherwise measure intrinsic size
      if (childMainSpec !== undefined) {
        childMainSize = resolveSize(childMainSpec, mainSize);
      } else {
        const measured = measure(child);
        childMainSize = d === 'h' ? measured.w : measured.h;
      }
    }
    
    // Cross axis: fill available or use specified size
    const childCrossSpec = d === 'h' ? child.h : child.w;
    if (childCrossSpec === 'f' || childCrossSpec === undefined) {
      childCrossSize = crossSize - marginCross;
    } else {
      childCrossSize = resolveSize(childCrossSpec, crossSize - marginCross);
    }
    
    if (d === 'h') {
      layoutNode(child, childMainSize, childCrossSize);
    } else {
      layoutNode(child, childCrossSize, childMainSize);
    }
  }
}

/**
 * Position nodes with absolute coordinates.
 * @param {object} node
 * @param {number} row - Starting row
 * @param {number} col - Starting col
 */
function positionNode(node, row, col) {
  node.row = row;
  node.col = col;
  
  if (node.type === 'text' || !node.children || node.children.length === 0) {
    return;
  }
  
  const padding = getPadding(node);
  const border = getBorderWidth(node);
  const gap = resolveSpacing(node.g);
  const d = node.d || 'v';
  const ah = node.ah || 's';
  const av = node.av || 's';
  
  const contentW = node.computedWidth - padding.l - padding.r - border * 2;
  const contentH = node.computedHeight - padding.t - padding.b - border * 2;
  
  let cursorRow = row + padding.t + border;
  let cursorCol = col + padding.l + border;
  
  for (const child of node.children) {
    if (child.pos === 'abs') continue;
    const margin = getMargin(child);
    
    // Apply margin
    const childRow = cursorRow + margin.t;
    const childCol = cursorCol + margin.l;
    
    // Calculate alignment offset
    let offsetRow = 0, offsetCol = 0;
    
    if (d === 'v') {
      // Vertical layout: align horizontally
      const space = contentW - child.computedWidth - margin.l - margin.r;
      if (ah === 'c') offsetCol = Math.floor(space / 2);
      else if (ah === 'e') offsetCol = space;
    } else {
      // Horizontal layout: align vertically
      const space = contentH - child.computedHeight - margin.t - margin.b;
      if (av === 'c') offsetRow = Math.floor(space / 2);
      else if (av === 'e') offsetRow = space;
    }
    
    positionNode(child, childRow + offsetRow, childCol + offsetCol);
    
    // Advance cursor
    if (d === 'v') {
      cursorRow += child.computedHeight + margin.t + margin.b + gap;
    } else {
      cursorCol += child.computedWidth + margin.l + margin.r + gap;
    }
  }
}

/**
 * Collect and position absolute nodes.
 * @param {object} node
 * @param {Array} absolutes - Collector array
 * @param {object|null} parent
 */
function collectAbsolutes(node, absolutes, parent = null) {
  if (node.pos === 'abs') {
    absolutes.push({ node, parent });
  }
  
  if (node.children) {
    for (const child of node.children) {
      collectAbsolutes(child, absolutes, node);
    }
  }
}

/**
 * Main layout function.
 * @param {object|Array} tree - Node tree (single root or array)
 * @param {{ cols: number, rows: number }} viewport
 * @returns {object} - Positioned node tree
 */
export function layout(tree, viewport) {
  // Wrap array in root flex container
  let root;
  if (Array.isArray(tree)) {
    root = {
      type: 'flex',
      d: 'v',
      w: 'f',
      h: 'f',
      children: tree
    };
  } else {
    root = tree;
  }
  
  // Phase 1 & 2: Layout
  layoutNode(root, viewport.cols, viewport.rows);
  
  // Phase 3: Position
  positionNode(root, 1, 1);
  
  // Handle absolute positioning
  const absolutes = [];
  collectAbsolutes(root, absolutes);
  absolutes.sort((a, b) => (a.node.z || 0) - (b.node.z || 0));
  
  // Layout absolute nodes
  for (const { node: abs, parent } of absolutes) {
    const w = resolveSize(abs.w, viewport.cols);
    const h = resolveSize(abs.h, viewport.rows);
    layoutNode(abs, w, h);
    const parentRow = parent && parent.row !== undefined ? parent.row : 1;
    const parentCol = parent && parent.col !== undefined ? parent.col : 1;
    positionNode(abs, parentRow + (abs.top || 0), parentCol + (abs.left || 0));
  }
  
  return root;
}
