#!/usr/bin/env node
/**
 * Menu UI - Interactive-looking menu
 * Run: node examples/menu.js
 */

import { render } from '../src/index.js';
import { render as toAnsi } from 'ansi-json';

const cols = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;

const menuItems = [
  { label: 'New File', key: 'n', selected: true },
  { label: 'Open File', key: 'o', selected: false },
  { label: 'Save', key: 's', selected: false },
  { label: 'Save As...', key: 'S', selected: false },
  { label: 'Exit', key: 'q', selected: false }
];

const tree = [
  { 'rtgl-view d=v w=30 bs=rounded bc=cyan': [
    // Title bar
    { 'rtgl-view w=f h=1 bgc=cyan ah=c': [
      { 'rtgl-text c=black bold': ' File Menu ' }
    ]},
    // Menu items
    { 'rtgl-view d=v p=1 g=0': menuItems.map(item => {
      if (item.selected) {
        return { 'rtgl-view w=f bgc=cyan': [
          { 'rtgl-text c=black': `  ${item.label}` }
        ]};
      } else {
        return { 'rtgl-view w=f': [
          { 'rtgl-text': `  ${item.label}` },
        ]};
      }
    })},
    // Hint
    { 'rtgl-view w=f ph=1 pv=0': [
      { 'rtgl-text dim italic': '↑↓ Navigate  Enter Select' }
    ]}
  ]}
];

const ansiJson = render(tree, { cols, rows });

process.stdout.write('\x1b[2J\x1b[H');
process.stdout.write(toAnsi(ansiJson));
process.stdout.write('\x1b[12;1H');
