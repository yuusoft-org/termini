const botResponses = [
  "Hello! How can I help you today?",
  "That's interesting! Tell me more.",
  "I understand. What else would you like to know?",
  "Great question! Let me think about that.",
  "Thanks for sharing that with me!",
];

export const createInitialState = () => ({
  messages: [
    { role: 'bot', text: 'Hello! Type a message and press Enter.' }
  ],
  inputText: '',
  responseIndex: 0
});

export const selectViewData = ({ state }) => ({
  messages: state.messages.map(msg => ({
    ...msg,
    prefix: msg.role === 'user' ? 'You:' : 'Bot:',
    color: msg.role === 'user' ? 'cyan' : 'green',
    bold: msg.role === 'bot'
  })),
  inputText: state.inputText
});

export const addChar = (state, char) => {
  state.inputText += char;
};

export const removeChar = (state) => {
  state.inputText = state.inputText.slice(0, -1);
};

export const sendMessage = (state) => {
  const text = state.inputText.trim();
  if (!text) return;
  
  // Add user message
  state.messages.push({ role: 'user', text });
  state.inputText = '';
  
  // Add bot response
  const response = botResponses[state.responseIndex % botResponses.length];
  state.messages.push({ role: 'bot', text: response });
  state.responseIndex++;
};

export const clearInput = (state) => {
  state.inputText = '';
};
