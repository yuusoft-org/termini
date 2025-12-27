/**
 * @fileoverview Runtime - terminal management and render loop
 */

import { createInputHandler } from './input.js';
import { renderTemplate } from './template.js';
import { buildTree } from '../render/parser.js';
import { layout } from '../render/layout.js';
import { renderToAnsiJson } from '../render/render.js';
import { render as toAnsi } from 'ansi-json';

/**
 * Setup terminal for TUI (alternate buffer, hide cursor, raw mode)
 */
function setupTerminal() {
  process.stdout.write('\x1b[?1049h');  // alternate screen buffer
  process.stdout.write('\x1b[?25l');    // hide cursor
  process.stdout.write('\x1b[2J');      // clear screen
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }
  process.stdin.resume();
}

/**
 * Restore terminal to normal state
 */
function restoreTerminal() {
  process.stdout.write('\x1b[?25h');    // show cursor
  process.stdout.write('\x1b[?1049l');  // restore main buffer
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
  }
  process.stdin.pause();
}

/**
 * Create a runtime for a component
 * @param {{ template: Array, store: object, handlers: object }} component
 * @param {object} userDeps - User-provided dependencies from setup.js
 * @returns {{ start: () => void, stop: (code?: number) => void, render: () => void }}
 */
export function createRuntime(component, userDeps) {
  const { template, store, handlers } = component;
  let cleanupInput = null;
  let isRunning = false;
  
  /**
   * Render the current state to terminal
   */
  function render() {
    if (!isRunning) return;
    
    // 1. Get view data from store
    const viewData = store.selectViewData();
    
    // 2. Render template with jempl
    const rendered = renderTemplate(template, viewData);
    
    // 3. Build node tree
    const nodes = buildTree(rendered);
    
    // 4. Layout
    const viewport = {
      cols: process.stdout.columns || 80,
      rows: process.stdout.rows || 24
    };
    const positioned = layout(nodes, viewport);
    
    // 5. Render to ansi-json
    const ansiJson = renderToAnsiJson(positioned);
    
    // 6. Output to terminal
    process.stdout.write('\x1b[2J');  // clear screen
    process.stdout.write('\x1b[H');   // cursor home
    process.stdout.write(toAnsi(ansiJson));
  }
  
  /**
   * Stop the runtime and restore terminal
   */
  function stop(code = 0) {
    if (!isRunning) return;
    isRunning = false;
    
    if (cleanupInput) {
      cleanupInput();
      cleanupInput = null;
    }
    
    restoreTerminal();
    process.exit(code);
  }
  
  /**
   * Start the runtime
   */
  function start() {
    isRunning = true;
    
    // Setup terminal
    setupTerminal();
    
    // Create handler deps (auto-injected by framework)
    const deps = {
      ...userDeps,
      store,
      render,
      exit: stop,
      terminal: {
        cols: process.stdout.columns || 80,
        rows: process.stdout.rows || 24
      }
    };
    
    // Initial render
    render();
    
    // Start input loop
    cleanupInput = createInputHandler((event) => {
      if (handlers.handleKey) {
        handlers.handleKey(deps, event);
      }
    });
    
    // Handle terminal resize
    process.stdout.on('resize', () => {
      deps.terminal.cols = process.stdout.columns || 80;
      deps.terminal.rows = process.stdout.rows || 24;
      render();
    });
    
    // Ensure cleanup on exit
    process.on('SIGINT', () => stop(0));
    process.on('SIGTERM', () => stop(0));
    process.on('exit', restoreTerminal);
  }
  
  return { start, stop, render };
}
