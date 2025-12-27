/**
 * @fileoverview rettangoli-tui - TUI framework built on ansi-json
 */

import { buildTree } from './render/parser.js';
import { layout } from './render/layout.js';
import { renderToAnsiJson } from './render/render.js';

// Render exports
export { parseElement, buildTree } from './render/parser.js';
export { layout } from './render/layout.js';
export { renderToAnsiJson } from './render/render.js';

// FE exports
export { createTuiPatch } from './fe/patch.js';

/**
 * Render a YAHTML tree to ansi-json.
 * @param {Array} tree - Parsed YAML array (yahtml structure)
 * @param {{ cols: number, rows: number }} viewport - Terminal size
 * @returns {{ content: Array }} - ansi-json document
 */
export function render(tree, viewport) {
  const nodes = buildTree(tree);
  const positioned = layout(nodes, viewport);
  return renderToAnsiJson(positioned);
}
