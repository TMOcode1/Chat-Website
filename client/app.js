const socket = io();
const joinScreen = document.getElementById('join-screen');
const chatScreen = document.getElementById('chat-screen');
const joinForm = document.getElementById('join-form');
const messageForm = document.getElementById('message-form');
const usernameInput = document.getElementById('username');
const roomInput = document.getElementById('room');
const messageInput = document.getElementById('message-input');
const messagesContainer = document.getElementById('messages');
const roomNameElement = document.getElementById('room-name');
const connectionStatus = document.getElementById('connection-status');
const typingIndicator = document.getElementById('typing-indicator');
const clearChatButton = document.getElementById('clear-chat');

let currentRoom = '';
let currentUsername = '';
let sessionId = '';
let typingTimeout;
let isTyping = false;

function showElement(element) {
  element.classList.remove('hidden');
}

function hideElement(element) {
  element.classList.add('hidden');
}

function setStatus(connected) {
  connectionStatus.textContent = connected ? 'Connected' : 'Disconnected';
  connectionStatus.classList.toggle('status-connected', connected);
  connectionStatus.classList.toggle('status-disconnected', !connected);
}

function formatTimestamp(iso) {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function addMessage(message, isSystem = false) {
  const own = message.sessionId === sessionId;
  const messageEl = document.createElement('div');
  messageEl.className = `message ${own ? 'own' : 'other'}`;

  if (isSystem) {
    messageEl.className = 'message other';
    messageEl.innerHTML = `<span class="message-text">${message}</span>`;
  } else {
    messageEl.innerHTML = `
      <span class="message-username">${own ? 'You' : message.username}</span>
      <span class="message-text">${message.text}</span>
      <span class="message-time">${formatTimestamp(message.timestamp)}</span>
    `;
  }

  messagesContainer.appendChild(messageEl);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showHistory(history) {
  messagesContainer.innerHTML = '';
  history.forEach((message) => addMessage(message));
}

function showStatusMessage(text) {
  if (!text) return;
  const statusEl = document.createElement('div');
  statusEl.className = 'message other';
  statusEl.innerHTML = `<span class="message-text"><em>${text}</em></span>`;
  messagesContainer.appendChild(statusEl);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function handleTypingInput() {
  if (!currentRoom || !currentUsername) return;
  if (!isTyping) {
    isTyping = true;
    socket.emit('typing', { room: currentRoom, isTyping: true, username: currentUsername });
  }

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    isTyping = false;
    socket.emit('typing', { room: currentRoom, isTyping: false, username: currentUsername });
  }, 900);
}

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  currentUsername = usernameInput.value.trim();
  currentRoom = roomInput.value.trim().toLowerCase();

  if (!currentUsername || !currentRoom) {
    return;
  }

  socket.emit('joinRoom', {
    username: currentUsername,
    room: currentRoom
  });
});

messageForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text || !currentRoom) return;

  socket.emit('newMessage', {
    room: currentRoom,
    text
  });

  messageInput.value = '';
  messageInput.focus();
});

messageInput.addEventListener('input', handleTypingInput);

clearChatButton.addEventListener('click', () => {
  if (!currentRoom) return;
  socket.emit('clearChat', { room: currentRoom });
});

socket.on('connect', () => {
  setStatus(true);
});

socket.on('disconnect', () => {
  setStatus(false);
  showStatusMessage('Connection lost. Reconnecting...');
});

socket.on('joinedRoom', ({ room, sessionId: id, history }) => {
  sessionId = id;
  roomNameElement.textContent = room;
  showElement(chatScreen);
  hideElement(joinScreen);
  setStatus(true);
  showHistory(history);
  showStatusMessage('You joined the room.');
});

socket.on('joinError', (error) => {
  alert(error);
});

socket.on('message', (message) => {
  addMessage(message);
});

socket.on('clearChat', () => {
  messagesContainer.innerHTML = '';
  showStatusMessage('Chat was cleared.');
});

socket.on('status', ({ message }) => {
  showStatusMessage(message);
});

socket.on('typing', ({ username, isTyping }) => {
  if (!isTyping) {
    typingIndicator.textContent = '';
    return;
  }
  if (username === currentUsername) {
    typingIndicator.textContent = '';
    return;
  }
  typingIndicator.textContent = `${username} is typing...`;
});

socket.on('roomUsers', ({ users }) => {
  // room user list can be extended here if needed
});

setStatus(false);
