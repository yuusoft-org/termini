/**
 * @fileoverview Main entry point - createTuiPatch
 */

import { loadComponent } from './component.js';
import { createRuntime } from './runtime.js';

/**
 * Parse a tag string like '<app></app>' to get the tag name
 * @param {string} tagString
 * @returns {string}
 */
function parseTag(tagString) {
  const match = tagString.match(/<(\w+)>/);
  if (!match) {
    throw new Error(`Invalid tag string: ${tagString}`);
  }
  return match[1];
}

/**
 * Create a TUI patch function
 * @param {string} baseUrl - Base URL for component discovery (use import.meta.url)
 * @returns {(tagString: string, deps: object) => Promise<void>}
 */
export function createTuiPatch(baseUrl) {
  return async function patch(tagString, deps = {}) {
    // Parse tag: '<app></app>' → 'app'
    const tagName = parseTag(tagString);
    
    // Load component by convention from pages/ or components/
    const component = await loadComponent(baseUrl, tagName);
    
    // Create and start runtime
    const runtime = createRuntime(component, deps);
    runtime.start();
  };
}
