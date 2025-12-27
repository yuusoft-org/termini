/**
 * @fileoverview Terminal input handling - raw mode and key parsing
 */

const KEY_MAP = {
  '\x1b[A': 'up',
  '\x1b[B': 'down',
  '\x1b[C': 'right',
  '\x1b[D': 'left',
  '\x1b[H': 'home',
  '\x1b[F': 'end',
  '\x1b[5~': 'pageup',
  '\x1b[6~': 'pagedown',
  '\x1b[3~': 'delete',
  '\r': 'enter',
  '\n': 'enter',
  '\t': 'tab',
  '\x7f': 'backspace',
  '\x1b': 'escape',
  ' ': 'space',
  '\x03': 'ctrl+c',
  '\x01': 'ctrl+a',
  '\x02': 'ctrl+b',
  '\x04': 'ctrl+d',
  '\x05': 'ctrl+e',
  '\x06': 'ctrl+f',
  '\x0b': 'ctrl+k',
  '\x0c': 'ctrl+l',
  '\x0e': 'ctrl+n',
  '\x0f': 'ctrl+o',
  '\x10': 'ctrl+p',
  '\x12': 'ctrl+r',
  '\x13': 'ctrl+s',
  '\x14': 'ctrl+t',
  '\x15': 'ctrl+u',
  '\x16': 'ctrl+v',
  '\x17': 'ctrl+w',
  '\x18': 'ctrl+x',
  '\x19': 'ctrl+y',
  '\x1a': 'ctrl+z',
};

/**
 * Parse raw input data into a key event
 * @param {string} data - Raw input data from stdin
 * @returns {{ key: string, char?: string, raw?: string }}
 */
export function parseKey(data) {
  if (KEY_MAP[data]) {
    const key = KEY_MAP[data];
    // Space is both a key and a character
    if (key === 'space') {
      return { key, char: ' ' };
    }
    return { key };
  }
  
  // Printable ASCII character
  if (data.length === 1 && data >= ' ' && data <= '~') {
    return { key: data, char: data };
  }
  
  return { key: 'unknown', raw: data };
}

/**
 * Create an input handler that listens for keyboard events
 * @param {(event: { key: string, char?: string }) => void} onKey - Callback for key events
 * @returns {() => void} Cleanup function
 */
export function createInputHandler(onKey) {
  process.stdin.setEncoding('utf8');
  
  const handler = (data) => {
    const event = parseKey(data);
    
    // Always handle Ctrl+C for exit
    if (event.key === 'ctrl+c') {
      process.emit('SIGINT');
      return;
    }
    
    onKey(event);
  };
  
  process.stdin.on('data', handler);
  
  // Return cleanup function
  return () => {
    process.stdin.off('data', handler);
  };
}
