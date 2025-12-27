#!/usr/bin/env node
/**
 * Flex Layout - Shows horizontal and vertical layouts
 * Run: node examples/layout.js
 */

import { render } from '../src/index.js';
import { render as toAnsi } from 'ansi-json';

const cols = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;

const tree = [
  { 'rtgl-view d=v w=60 h=12 bs=single bc=white': [
    // Header
    { 'rtgl-view w=f h=3 bgc=blue ah=c av=c': [
      { 'rtgl-text c=white bold': 'Flex Layout Demo' }
    ]},
    // Body - horizontal layout
    { 'rtgl-view d=h w=f flex=1': [
      // Sidebar
      { 'rtgl-view w=15 bgc=brightBlack': [
        { 'rtgl-view p=1 d=v g=1': [
          { 'rtgl-text c=white': '> Home' },
          { 'rtgl-text c=white dim': '  About' },
          { 'rtgl-text c=white dim': '  Contact' }
        ]}
      ]},
      // Content
      { 'rtgl-view flex=1 p=1': [
        { 'rtgl-text': 'Main content area' },
        { 'rtgl-text dim': 'This takes remaining space' }
      ]}
    ]},
    // Footer
    { 'rtgl-view w=f h=1 bgc=brightBlack ah=c': [
      { 'rtgl-text dim': 'Status: Ready' }
    ]}
  ]}
];

const ansiJson = render(tree, { cols, rows });

// Clear and render
process.stdout.write('\x1b[2J\x1b[H'); // Clear screen, home cursor
process.stdout.write(toAnsi(ansiJson));
process.stdout.write('\x1b[14;1H'); // Move cursor below the box
