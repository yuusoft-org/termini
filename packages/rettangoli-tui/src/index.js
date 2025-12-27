/**
 * @fileoverview rettangoli-tui - TUI framework built on ansi-json
 */

import { buildTree } from './parser.js';
import { layout } from './layout.js';
import { renderToAnsiJson } from './render.js';

export { parseElement, buildTree } from './parser.js';
export { layout } from './layout.js';
export { renderToAnsiJson } from './render.js';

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
