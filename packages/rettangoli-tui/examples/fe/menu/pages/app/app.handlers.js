export const handleKey = (deps, event) => {
  const { store, render, exit } = deps;
  
  switch (event.key) {
    case 'up':
      store.moveUp();
      render();
      break;
    case 'down':
      store.moveDown();
      render();
      break;
    case 'enter':
      const item = store.getSelectedItem();
      console.log(`Selected: ${item.label}`);
      if (item.label === 'Exit') {
        exit();
      }
      break;
    case 'q':
      exit();
      break;
  }
};
