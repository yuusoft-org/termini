export const handleKey = (deps, event) => {
  const { store, render, exit } = deps;
  
  switch (event.key) {
    case 'enter':
      store.sendMessage();
      render();
      break;
    case 'backspace':
      store.removeChar();
      render();
      break;
    case 'escape':
      exit();
      break;
    case 'ctrl+c':
      exit();
      break;
    default:
      // Add printable characters (including 'q')
      if (event.char) {
        store.addChar(event.char);
        render();
      }
      break;
  }
};
