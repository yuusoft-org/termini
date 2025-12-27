export const handleKey = (deps, event) => {
  const { store, render, exit } = deps;
  
  switch (event.key) {
    case 'j':
    case 'down':
      store.moveDown();
      render();
      break;
    case 'k':
    case 'up':
      store.moveUp();
      render();
      break;
    case 'space':
      store.toggleTodo();
      render();
      break;
    case 'd':
      store.deleteTodo();
      render();
      break;
    case 'q':
    case 'escape':
      exit();
      break;
  }
};
