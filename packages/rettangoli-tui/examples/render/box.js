#!/usr/bin/env node
/**
 * Bordered Box - Shows border styles
 * Run: node examples/box.js
 */

import { render } from '../src/index.js';
import { render as toAnsi } from 'ansi-json';

const cols = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;

const tree = [
  { 'rtgl-view d=h w=f g=2': [
    { 'rtgl-view w=20 h=5 bs=single bc=cyan': [
      { 'rtgl-view p=1': [
        { 'rtgl-text c=cyan': 'Single' }
      ]}
    ]},
    { 'rtgl-view w=20 h=5 bs=double bc=yellow': [
      { 'rtgl-view p=1': [
        { 'rtgl-text c=yellow': 'Double' }
      ]}
    ]},
    { 'rtgl-view w=20 h=5 bs=rounded bc=green': [
      { 'rtgl-view p=1': [
        { 'rtgl-text c=green': 'Rounded' }
      ]}
    ]},
    { 'rtgl-view w=20 h=5 bs=heavy bc=red': [
      { 'rtgl-view p=1': [
        { 'rtgl-text c=red': 'Heavy' }
      ]}
    ]}
  ]}
];

const ansiJson = render(tree, { cols, rows });
process.stdout.write(toAnsi(ansiJson));
process.stdout.write('\n\n\n\n\n\n');
