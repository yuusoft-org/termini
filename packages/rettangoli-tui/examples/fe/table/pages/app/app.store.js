export const createInitialState = () => ({
  todos: [
    { 
      id: 1, 
      task: 'Review pull requests', 
      done: false, 
      priority: 'high',
      content: `# Review Pull Requests

Check the following PRs:

- **#42** - Add user authentication
- **#43** - Fix memory leak in worker
- **#44** - Update README

## Notes

Make sure to run tests locally before approving.`
    },
    { 
      id: 2, 
      task: 'Write documentation', 
      done: true, 
      priority: 'medium',
      content: `# Write Documentation

Document the new API endpoints:

1. GET /api/users
2. POST /api/users
3. DELETE /api/users/:id

## Format

Use OpenAPI 3.0 specification.`
    },
    { 
      id: 3, 
      task: 'Fix login bug', 
      done: false, 
      priority: 'high',
      content: `# Fix Login Bug

## Issue

Users are unable to login after password reset.

## Steps to reproduce

1. Request password reset
2. Click link in email
3. Set new password
4. Try to login

## Root cause

Session token not invalidated properly.`
    },
    { 
      id: 4, 
      task: 'Update dependencies', 
      done: false, 
      priority: 'low',
      content: `# Update Dependencies

## Outdated packages

- express: 4.17 -> 4.18
- lodash: 4.17.20 -> 4.17.21
- jest: 27.0 -> 29.0

## Notes

Run full test suite after update.`
    },
    { 
      id: 5, 
      task: 'Add unit tests', 
      done: true, 
      priority: 'medium',
      content: `# Add Unit Tests

## Coverage targets

- Auth module: 80%
- API handlers: 75%
- Utils: 90%

## Completed

All targets achieved.`
    },
    { 
      id: 6, 
      task: 'Deploy to staging', 
      done: false, 
      priority: 'high',
      content: `# Deploy to Staging

## Checklist

- [ ] Run migrations
- [ ] Update env variables
- [ ] Clear cache
- [ ] Smoke test

## Command

\`\`\`
npm run deploy:staging
\`\`\``
    },
    { 
      id: 7, 
      task: 'Team meeting notes', 
      done: true, 
      priority: 'low',
      content: `# Team Meeting Notes

## Date: Dec 27, 2024

### Attendees

- Alice, Bob, Charlie

### Action items

- Alice: Review PRs
- Bob: Fix login bug
- Charlie: Update docs`
    },
  ],
  selectedIndex: 0
});

export const selectViewData = ({ state }) => {
  const selectedTodo = state.todos[state.selectedIndex];
  const contentLines = selectedTodo ? selectedTodo.content.split('\n') : [];
  
  return {
    items: state.todos.map((todo, i) => {
      const isSelected = i === state.selectedIndex;
      return {
        index: String(i + 1),
        task: todo.task.length > 20 ? todo.task.slice(0, 18) + '..' : todo.task,
        status: todo.done ? '✓' : '○',
        statusColor: todo.done ? 'green' : 'yellow',
        priority: todo.priority[0].toUpperCase(),
        priorityColor: todo.priority === 'high' ? 'red' : 
                       todo.priority === 'medium' ? 'yellow' : 'default',
        color: isSelected ? 'cyan' : '',
        bgc: isSelected ? 'brightBlack' : ''
      };
    }),
    contentLines: contentLines.map(line => ({ text: line })),
    selectedTask: selectedTodo ? selectedTodo.task : '',
    selectedIndex: state.selectedIndex
  };
};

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
