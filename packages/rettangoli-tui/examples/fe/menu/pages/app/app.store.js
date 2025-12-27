export const createInitialState = () => ({
  items: [
    { id: 1, label: 'New File' },
    { id: 2, label: 'Open File' },
    { id: 3, label: 'Save' },
    { id: 4, label: 'Settings' },
    { id: 5, label: 'Exit' }
  ],
  selectedIndex: 0
});

export const selectViewData = ({ state }) => ({
  items: state.items.map((item, i) => ({
    ...item,
    color: i === state.selectedIndex ? 'cyan' : 'default',
    prefix: i === state.selectedIndex ? '>' : ' '
  })),
  selectedIndex: state.selectedIndex
});

export const moveUp = (state) => {
  if (state.selectedIndex > 0) {
    state.selectedIndex--;
  }
};

export const moveDown = (state) => {
  if (state.selectedIndex < state.items.length - 1) {
    state.selectedIndex++;
  }
};

export const getSelectedItem = ({ state }) => {
  return state.items[state.selectedIndex];
};
