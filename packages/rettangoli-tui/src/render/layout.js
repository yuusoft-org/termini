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
  return SPACING[value] || 0;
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
  const p = resolveSpacing(node.p);
  const ph = resolveSpacing(node.ph);
  const pv = resolveSpacing(node.pv);
  return {
    t: resolveSpacing(node.pt) || pv || p,
    r: resolveSpacing(node.pr) || ph || p,
    b: resolveSpacing(node.pb) || pv || p,
    l: resolveSpacing(node.pl) || ph || p
  };
}

/**
 * Expand margin shorthand to { t, r, b, l }.
 * @param {object} node
 * @returns {{ t: number, r: number, b: number, l: number }}
 */
function getMargin(node) {
  const m = resolveSpacing(node.m);
  const mh = resolveSpacing(node.mh);
  const mv = resolveSpacing(node.mv);
  return {
    t: resolveSpacing(node.mt) || mv || m,
    r: resolveSpacing(node.mr) || mh || m,
    b: resolveSpacing(node.mb) || mv || m,
    l: resolveSpacing(node.ml) || mh || m
  };
}

/**
 * Check if node has border.
 * @param {object} node
 * @returns {number} - Border width (0 or 1)
 */
function getBorderWidth(node) {
  if (node.bw) return resolveSpacing(node.bw) > 0 ? 1 : 0;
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
  const children = node.children || [];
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
  const children = node.children || [];
  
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
 * @param {number} parentRow
 * @param {number} parentCol
 */
function collectAbsolutes(node, absolutes, parentRow, parentCol) {
  if (node.pos === 'abs') {
    const top = node.top || 0;
    const left = node.left || 0;
    node.row = parentRow + top;
    node.col = parentCol + left;
    absolutes.push(node);
  }
  
  if (node.children) {
    for (const child of node.children) {
      collectAbsolutes(child, absolutes, node.row || parentRow, node.col || parentCol);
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
  collectAbsolutes(root, absolutes, 1, 1);
  absolutes.sort((a, b) => (a.z || 0) - (b.z || 0));
  
  // Layout absolute nodes
  for (const abs of absolutes) {
    const w = resolveSize(abs.w, viewport.cols);
    const h = resolveSize(abs.h, viewport.rows);
    layoutNode(abs, w, h);
  }
  
  return root;
}
