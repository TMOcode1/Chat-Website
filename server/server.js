const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, '../client')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3000;
const rooms = {};
const users = {};

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

io.on('connection', (socket) => {
  socket.on('joinRoom', ({ username, room }, callback) => {
    if (!username || !room) {
      return callback && callback({ error: 'Username and room code are required.' });
    }

    room = room.trim().toUpperCase();
    username = username.trim();

    socket.join(room);
    users[socket.id] = { username, room };

    if (!rooms[room]) {
      rooms[room] = { messages: [], users: {} };
    }

    rooms[room].users[socket.id] = username;

    socket.emit('chatHistory', rooms[room].messages);
    io.to(room).emit('roomUsers', {
      room,
      users: Object.values(rooms[room].users),
    });

    io.to(room).emit('status', `${username} joined the room.`);
    callback && callback({ success: true });
  });

  socket.on('sendMessage', (text, callback) => {
    const user = users[socket.id];
    if (!user || !text || !text.trim()) {
      return callback && callback({ error: 'Message cannot be empty.' });
    }

    const message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      username: user.username,
      text: text.trim(),
      time: formatTime(new Date()),
    };

    const room = user.room;
    if (!rooms[room]) {
      rooms[room] = { messages: [], users: {} };
    }

    rooms[room].messages.push(message);
    if (rooms[room].messages.length > 200) {
      rooms[room].messages.shift();
    }

    io.to(room).emit('newMessage', message);
    callback && callback({ success: true });
  });

  socket.on('clearChat', () => {
    const user = users[socket.id];
    if (!user) return;

    const room = user.room;
    if (!rooms[room]) return;

    rooms[room].messages = [];
    io.to(room).emit('chatCleared');
    io.to(room).emit('status', 'Chat history was cleared.');
  });

  socket.on('typing', (isTyping) => {
    const user = users[socket.id];
    if (!user) return;
    socket.to(user.room).emit('typing', { username: user.username, isTyping });
  });

  socket.on('disconnect', () => {
    const user = users[socket.id];
    if (!user) return;

    const { username, room } = user;

    if (rooms[room]) {
      delete rooms[room].users[socket.id];

      if (Object.keys(rooms[room].users).length === 0) {
        delete rooms[room];
      } else {
        io.to(room).emit('roomUsers', {
          room,
          users: Object.values(rooms[room].users),
        });
        io.to(room).emit('status', `${username} left the room.`);
      }
    }

    delete users[socket.id];
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
