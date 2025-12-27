/**
 * @fileoverview Template rendering using jempl
 */

import { parseAndRender } from 'jempl';

/**
 * Render a template with view data
 * @param {Array|object} template - The parsed YAML template
 * @param {object} viewData - Data to interpolate
 * @returns {Array|object} Rendered template
 */
export function renderTemplate(template, viewData) {
  return parseAndRender(template, viewData);
}
