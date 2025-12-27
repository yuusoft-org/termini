export const handleKey = (deps, event) => {
  const { store, render, exit } = deps;
  
  if (event.key === 'q') {
    exit();
    return;
  }
  
  store.nextName();
  render();
};
