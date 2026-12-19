/**
 * @fileoverview Parse yahtml element declarations
 * 
 * Parses strings like:
 *   "rtgl-view#myid d=v w=f bgc=blue"
 *   "rtgl-text c=white bold"
 * 
 * Into node objects with tag, id, and attributes.
 */

/**
 * Parse an element declaration string.
 * @param {string} decl - Element declaration (e.g., "rtgl-view#id d=v w=f")
 * @returns {{ tag: string, id: string|null, attrs: object }}
 */
export function parseElement(decl) {
  const parts = decl.split(/\s+/);
  const tagPart = parts[0];
  const attrParts = parts.slice(1);
  
  // Parse tag and id: "rtgl-view#myid" -> { tag: "rtgl-view", id: "myid" }
  const hashIdx = tagPart.indexOf('#');
  let tag, id = null;
  if (hashIdx !== -1) {
    tag = tagPart.slice(0, hashIdx);
    id = tagPart.slice(hashIdx + 1);
  } else {
    tag = tagPart;
  }
  
  // Parse attributes
  const attrs = {};
  for (const part of attrParts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx !== -1) {
      const key = part.slice(0, eqIdx);
      let value = part.slice(eqIdx + 1);
      // Strip quotes if present
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      // Try to parse as number
      if (/^-?\d+(\.\d+)?$/.test(value)) {
        value = Number(value);
      }
      attrs[key] = value;
    } else {
      // Flag attribute (e.g., "bold")
      attrs[part] = true;
    }
  }
  
  return { tag, id, attrs };
}

/**
 * Build a node tree from parsed YAML structure.
 * @param {Array} yamlTree - Parsed YAML array
 * @returns {Array} - Array of nodes
 */
export function buildTree(yamlTree) {
  if (!Array.isArray(yamlTree)) {
    return [];
  }
  
  const nodes = [];
  
  for (const item of yamlTree) {
    if (typeof item === 'string') {
      // Plain text node
      nodes.push({ type: 'text', content: item });
    } else if (typeof item === 'object' && item !== null) {
      // Element node - object with single key
      const keys = Object.keys(item);
      if (keys.length === 0) continue;
      
      const decl = keys[0];
      const value = item[decl];
      const { tag, id, attrs } = parseElement(decl);
      
      const node = {
        type: tag.startsWith('rtgl-text') ? 'text' : 'flex',
        ...attrs
      };
      
      if (id) {
        node.id = id;
      }
      
      if (node.type === 'text') {
        // Text node: value is the content
        if (typeof value === 'string') {
          node.content = value;
        } else if (Array.isArray(value)) {
          // Children under text node - recurse
          node.children = buildTree(value);
        }
      } else {
        // Flex node: value is children array
        if (Array.isArray(value)) {
          node.children = buildTree(value);
        } else {
          node.children = [];
        }
      }
      
      nodes.push(node);
    }
  }
  
  return nodes;
}
