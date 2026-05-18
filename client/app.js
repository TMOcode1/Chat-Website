const BACKEND_URL = 'https://YOUR_DEPLOYED_BACKEND_URL';
const socket = BACKEND_URL.includes('YOUR_DEPLOYED_BACKEND_URL') ? io() : io(BACKEND_URL);

const joinScreen = document.getElementById('joinScreen');
const chatScreen = document.getElementById('chatScreen');
const joinForm = document.getElementById('joinForm');
const usernameInput = document.getElementById('username');
const roomInput = document.getElementById('room');
const roomLabel = document.getElementById('roomLabel');
const statusText = document.getElementById('statusText');
const participantsText = document.getElementById('participants');
const leaveBtn = document.getElementById('leaveBtn');
const messagesContainer = document.getElementById('messages');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const clearBtn = document.getElementById('clearBtn');
const typingRow = document.getElementById('typingRow');
const typingText = document.getElementById('typingText');

let currentUser = '';
let currentRoom = '';
let typingUsers = new Set();
let typingTimeout;

function updateStatus(text) {
  statusText.textContent = text;
}

function updateParticipants(users) {
  const count = users.length;
  participantsText.textContent = `${count} participant${count === 1 ? '' : 's'}`;
}

function showChatScreen() {
  joinScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  roomLabel.textContent = `Room: ${currentRoom}`;
  messageInput.focus();
}

function showJoinScreen() {
  chatScreen.classList.add('hidden');
  joinScreen.classList.remove('hidden');
}

function createMessageBubble(message) {
  const bubble = document.createElement('div');
  const isMine = message.username === currentUser;
  bubble.className = `message-bubble ${isMine ? 'mine' : 'other'}`;

  const author = document.createElement('div');
  author.className = 'message-author';
  author.textContent = message.username === currentUser ? 'You' : message.username;

  const text = document.createElement('div');
  text.className = 'message-text';
  text.textContent = message.text;

  const time = document.createElement('div');
  time.className = 'message-time';
  time.textContent = message.time;

  bubble.appendChild(author);
  bubble.appendChild(text);
  bubble.appendChild(time);

  return bubble;
}

function addMessage(message) {
  const bubble = createMessageBubble(message);
  messagesContainer.appendChild(bubble);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function loadChatHistory(messages) {
  messagesContainer.innerHTML = '';
  messages.forEach(addMessage);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function clearChatHistory() {
  messagesContainer.innerHTML = '';
  updateStatus('Chat was cleared.');
}

function setTypingIndicators() {
  if (typingUsers.size > 0) {
    const names = Array.from(typingUsers).join(', ');
    typingText.textContent = `${names} ${typingUsers.size === 1 ? 'is' : 'are'} typing...`;
    typingRow.classList.remove('hidden');
  } else {
    typingRow.classList.add('hidden');
  }
}

function stopTyping() {
  clearTimeout(typingTimeout);
  socket.emit('typing', false);
}

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  const room = roomInput.value.trim().toUpperCase();

  if (!username || !room) {
    return;
  }

  currentUser = username;
  currentRoom = room;
  showChatScreen();
  updateStatus('Connecting...');

  socket.emit('joinRoom', { username, room }, (response) => {
    if (response && response.error) {
      alert(response.error);
      showJoinScreen();
      return;
    }
    updateStatus('Connected');
  });
});

leaveBtn.addEventListener('click', () => {
  window.location.reload();
});

messageForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (!text) return;

  socket.emit('sendMessage', text, (response) => {
    if (response && response.error) {
      alert(response.error);
      return;
    }
    messageInput.value = '';
    stopTyping();
  });
});

messageInput.addEventListener('input', () => {
  const text = messageInput.value.trim();
  if (text) {
    socket.emit('typing', true);
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
      socket.emit('typing', false);
    }, 700);
  } else {
    socket.emit('typing', false);
    clearTimeout(typingTimeout);
  }
});

clearBtn.addEventListener('click', () => {
  if (!confirm('Clear the chat history for everyone in this room?')) return;
  socket.emit('clearChat');
});

socket.on('connect', () => {
  updateStatus('Connected');
});

socket.on('disconnect', () => {
  updateStatus('Disconnected — reconnecting...');
});

socket.on('chatHistory', (messages) => {
  loadChatHistory(messages);
});

socket.on('newMessage', (message) => {
  addMessage(message);
});

socket.on('chatCleared', () => {
  clearChatHistory();
});

socket.on('status', (message) => {
  updateStatus(message);
});

socket.on('roomUsers', ({ users }) => {
  updateParticipants(users);
});

socket.on('typing', ({ username, isTyping }) => {
  if (username === currentUser) return;

  if (isTyping) {
    typingUsers.add(username);
  } else {
    typingUsers.delete(username);
  }
  setTypingIndicators();
});

window.addEventListener('beforeunload', () => {
  socket.emit('typing', false);
});
