#!/usr/bin/env node
/**
 * Hello World - Basic rettangoli-tui example
 * Run: node examples/hello.js
 */

import { render } from '../src/index.js';
import { render as toAnsi } from 'ansi-json';

const tree = [
  { 'rtgl-text c=cyan bold': 'Hello, TUI!' }
];

const ansiJson = render(tree, { 
  cols: process.stdout.columns || 80, 
  rows: process.stdout.rows || 24 
});

process.stdout.write(toAnsi(ansiJson));
process.stdout.write('\n');
