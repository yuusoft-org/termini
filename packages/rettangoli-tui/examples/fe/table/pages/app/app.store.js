export const createInitialState = () => ({
  todos: [
    { id: 1, task: 'Review pull requests', done: false, priority: 'high' },
    { id: 2, task: 'Write documentation', done: true, priority: 'medium' },
    { id: 3, task: 'Fix login bug', done: false, priority: 'high' },
    { id: 4, task: 'Update dependencies', done: false, priority: 'low' },
    { id: 5, task: 'Add unit tests', done: true, priority: 'medium' },
    { id: 6, task: 'Deploy to staging', done: false, priority: 'high' },
    { id: 7, task: 'Team meeting notes', done: true, priority: 'low' },
  ],
  selectedIndex: 0
});

export const selectViewData = ({ state }) => ({
  items: state.todos.map((todo, i) => {
    const isSelected = i === state.selectedIndex;
    return {
      index: String(i + 1),
      task: todo.task,
      status: todo.done ? '✓ Done' : '○ Todo',
      statusColor: todo.done ? 'green' : 'yellow',
      priority: todo.priority,
      priorityColor: todo.priority === 'high' ? 'red' : 
                     todo.priority === 'medium' ? 'yellow' : 'default',
      color: isSelected ? 'cyan' : '',
      bgc: isSelected ? 'brightBlack' : ''
    };
  }),
  selectedIndex: state.selectedIndex
});

export const moveUp = (state) => {
  if (state.selectedIndex > 0) {
    state.selectedIndex--;
  }
};

export const moveDown = (state) => {
  if (state.selectedIndex < state.todos.length - 1) {
    state.selectedIndex++;
  }
};

export const toggleTodo = (state) => {
  const todo = state.todos[state.selectedIndex];
  if (todo) {
    todo.done = !todo.done;
  }
};

export const deleteTodo = (state) => {
  state.todos.splice(state.selectedIndex, 1);
  if (state.selectedIndex >= state.todos.length && state.todos.length > 0) {
    state.selectedIndex = state.todos.length - 1;
  }
};

export const getSelectedTodo = ({ state }) => {
  return state.todos[state.selectedIndex];
};
