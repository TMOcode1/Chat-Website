const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*'
  }
});

const PORT = process.env.PORT || 3000;
const rooms = {};

function createRoom(room) {
  if (!rooms[room]) {
    rooms[room] = {
      messages: [],
      users: {}
    };
  }
}

function formatMessage(username, text, room, sessionId) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username,
    text,
    timestamp: new Date().toISOString(),
    room,
    sessionId
  };
}

io.on('connection', (socket) => {
  socket.on('joinRoom', ({ username, room }) => {
    if (!username || !room) {
      socket.emit('joinError', 'Username and room code are required.');
      return;
    }

    createRoom(room);
    socket.join(room);
    rooms[room].users[socket.id] = {
      username,
      connected: true,
      sessionId: socket.id
    };

    const history = rooms[room].messages.slice(-200);
    socket.emit('joinedRoom', {
      room,
      sessionId: socket.id,
      history,
      users: Object.values(rooms[room].users).map((user) => user.username)
    });

    socket.to(room).emit('status', {
      message: `${username} joined the room.`,
      type: 'joined'
    });

    io.to(room).emit('roomUsers', {
      users: Object.values(rooms[room].users).map((user) => user.username)
    });
  });

  socket.on('newMessage', ({ room, text }) => {
    const roomData = rooms[room];
    const user = roomData?.users[socket.id];

    if (!roomData || !user || !text || !text.trim()) {
      return;
    }

    const message = formatMessage(user.username, text.trim(), room, socket.id);
    roomData.messages.push(message);

    if (roomData.messages.length > 200) {
      roomData.messages.shift();
    }

    io.to(room).emit('message', message);
  });

  socket.on('clearChat', ({ room }) => {
    const roomData = rooms[room];
    const user = roomData?.users[socket.id];

    if (!roomData || !user) {
      return;
    }

    roomData.messages = [];
    io.to(room).emit('clearChat');
  });

  socket.on('typing', ({ room, isTyping, username }) => {
    if (!room || !username) {
      return;
    }
    socket.to(room).emit('typing', {
      username,
      isTyping
    });
  });

  socket.on('disconnect', () => {
    for (const room of Object.keys(rooms)) {
      const roomData = rooms[room];

      if (roomData.users[socket.id]) {
        const username = roomData.users[socket.id].username;
        delete roomData.users[socket.id];

        socket.to(room).emit('status', {
          message: `${username} left the room.`,
          type: 'left'
        });

        io.to(room).emit('roomUsers', {
          users: Object.values(roomData.users).map((user) => user.username)
        });

        if (Object.keys(roomData.users).length === 0) {
          delete rooms[room];
        }
      }
    }
  });
});

app.use(express.static(path.join(__dirname, '../client')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
