/**
 * @fileoverview Component loader - loads components by folder convention
 */

import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { parse as parseYaml } from 'yaml';
import { createStore } from './store.js';

/**
 * Load a component by name from pages/ or components/ folder
 * @param {string} baseUrl - Base URL (import.meta.url of setup.js)
 * @param {string} name - Component name (e.g., 'app')
 * @returns {Promise<{ template: Array, store: object, handlers: object }>}
 */
export async function loadComponent(baseUrl, name) {
  const baseDir = dirname(fileURLToPath(baseUrl));
  
  // Try pages/ first, then components/
  let dir = join(baseDir, 'pages', name);
  if (!existsSync(dir)) {
    dir = join(baseDir, 'components', name);
  }
  
  if (!existsSync(dir)) {
    throw new Error(`Component not found: ${name} (looked in pages/${name} and components/${name})`);
  }
  
  // Load all three files by convention
  const viewPath = join(dir, `${name}.view.yaml`);
  const storePath = join(dir, `${name}.store.js`);
  const handlersPath = join(dir, `${name}.handlers.js`);
  
  // Load and parse view
  if (!existsSync(viewPath)) {
    throw new Error(`View file not found: ${viewPath}`);
  }
  const viewYaml = readFileSync(viewPath, 'utf8');
  const parsed = parseYaml(viewYaml);
  const template = parsed.template;
  
  // Load store
  if (!existsSync(storePath)) {
    throw new Error(`Store file not found: ${storePath}`);
  }
  const storeModule = await import(`file://${storePath}`);
  const store = createStore(storeModule);
  
  // Load handlers
  if (!existsSync(handlersPath)) {
    throw new Error(`Handlers file not found: ${handlersPath}`);
  }
  const handlers = await import(`file://${handlersPath}`);
  
  return { template, store, handlers };
}
