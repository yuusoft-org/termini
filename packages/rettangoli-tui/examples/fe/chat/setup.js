import { createTuiPatch } from '../../../src/index.js';

const componentDependencies = {
};

const pageDependencies = {
};

const deps = {
  components: componentDependencies,
  pages: pageDependencies,
};

const patch = createTuiPatch(import.meta.url);

export {
  patch,
  deps,
};
