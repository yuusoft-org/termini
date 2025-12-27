/**
 * @fileoverview Immer-based store wrapper for state management
 */

import { produce } from 'immer';

/**
 * Create a store instance from a store definition
 * @param {object} storeDef - Store definition with createInitialState, selectViewData, and actions
 * @returns {object} Store instance with wrapped actions
 */
export function createStore(storeDef) {
  let state = storeDef.createInitialState();
  
  const actions = {};
  
  for (const [name, fn] of Object.entries(storeDef)) {
    if (name === 'createInitialState') continue;
    if (typeof fn !== 'function') continue;
    
    if (name.startsWith('select') || name.startsWith('get')) {
      // Selector - read only, receives { state }
      actions[name] = (...args) => fn({ state }, ...args);
    } else {
      // Action - mutates state via Immer
      actions[name] = (...args) => {
        state = produce(state, draft => fn(draft, ...args));
      };
    }
  }
  
  return actions;
}
