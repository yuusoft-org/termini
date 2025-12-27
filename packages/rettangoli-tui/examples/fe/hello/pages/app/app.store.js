const names = ['World', 'TUI', 'Terminal', 'Rettangoli'];

export const createInitialState = () => ({
  name: 'World',
  index: 0
});

export const selectViewData = ({ state }) => ({
  name: state.name
});

export const nextName = (state) => {
  state.index = (state.index + 1) % names.length;
  state.name = names[state.index];
};
