#!/usr/bin/env node
/**
 * Colors - Shows all available colors and styles
 * Run: node examples/colors.js
 */

import { render } from '../src/index.js';
import { render as toAnsi } from 'ansi-json';

const cols = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;

const colors = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const brightColors = colors.map(c => 'bright' + c.charAt(0).toUpperCase() + c.slice(1));
const semanticColors = ['fg', 'ac', 'mu', 'er', 'su', 'wa'];

const tree = [
  { 'rtgl-view d=v g=1': [
    // Standard colors
    { 'rtgl-text bold': 'Standard Colors:' },
    { 'rtgl-view d=h g=1': colors.map(c => 
      ({ [`rtgl-text c=${c}`]: c })
    )},
    
    // Bright colors  
    { 'rtgl-text bold': '\nBright Colors:' },
    { 'rtgl-view d=h g=1': brightColors.map(c => 
      ({ [`rtgl-text c=${c}`]: c.replace('bright', '') })
    )},
    
    // Semantic colors
    { 'rtgl-text bold': '\nSemantic Colors:' },
    { 'rtgl-view d=h g=2': semanticColors.map(c => 
      ({ [`rtgl-text c=${c}`]: c })
    )},
    
    // Text styles
    { 'rtgl-text bold': '\nText Styles:' },
    { 'rtgl-view d=h g=2': [
      { 'rtgl-text bold': 'bold' },
      { 'rtgl-text dim': 'dim' },
      { 'rtgl-text italic': 'italic' },
      { 'rtgl-text underline': 'underline' },
      { 'rtgl-text strike': 'strike' }
    ]},
    
    // Background colors
    { 'rtgl-text bold': '\nBackground Colors:' },
    { 'rtgl-view d=h g=1': [
      { 'rtgl-view bgc=red ph=1': [{ 'rtgl-text c=white': 'red' }] },
      { 'rtgl-view bgc=green ph=1': [{ 'rtgl-text c=black': 'green' }] },
      { 'rtgl-view bgc=blue ph=1': [{ 'rtgl-text c=white': 'blue' }] },
      { 'rtgl-view bgc=yellow ph=1': [{ 'rtgl-text c=black': 'yellow' }] },
      { 'rtgl-view bgc=cyan ph=1': [{ 'rtgl-text c=black': 'cyan' }] },
      { 'rtgl-view bgc=magenta ph=1': [{ 'rtgl-text c=white': 'magenta' }] }
    ]}
  ]}
];

const ansiJson = render(tree, { cols, rows });

process.stdout.write(toAnsi(ansiJson));
process.stdout.write('\n\n');
