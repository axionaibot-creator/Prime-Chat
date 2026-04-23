import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';

// Mock DB
let users = new Map();
let conversations = new Map();
let messages = [];

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = createServer(app);
  
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
    }
  });

  app.use(express.json());

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', nexus: true });
  });

  app.post('/api/admin/reset', (req, res) => {
    // Clear in-memory data
    users = new Map();
    conversations = new Map();
    messages = [];
    
    // Signal all clients to logout
    io.emit('system:logout');
    
    res.json({ success: true, message: 'All users logged out and mock data reset' });
  });

// Socket.io for Real-time events
  const connectedUsers = new Map<string, string>(); // uid -> socket.id
  const userStatusMap = new Map<string, any>(); // uid -> { status, lastSeen }

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    socket.on('user:online', (user) => {
      if (user && user.uid) {
        connectedUsers.set(user.uid, socket.id);
        userStatusMap.set(user.uid, { ...user, status: 'online', lastSeen: Date.now() });
      }
      users.set(socket.id, user);
      io.emit('user:online', Array.from(userStatusMap.values()));
    });

    socket.on('call:initiate', ({ from, to, type }) => {
      if (!to || !to.uid) return;
      const targetSocketId = connectedUsers.get(to.uid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:incoming', { from, type });
      }
    });

    socket.on('call:accept', ({ to }) => {
      if (!to || !to.uid) return;
      const targetSocketId = connectedUsers.get(to.uid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:accepted');
      }
    });

    socket.on('call:reject', ({ to }) => {
      if (!to || !to.uid) return;
      const targetSocketId = connectedUsers.get(to.uid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:rejected');
      }
    });

    socket.on('call:end', ({ to }) => {
      if (!to || !to.uid) return;
      const targetSocketId = connectedUsers.get(to.uid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:ended');
      }
    });

    socket.on('message:send', (msg) => {
      const newMsg = {
        ...msg,
        _id: Math.random().toString(36).substring(7),
        createdAt: new Date(),
        readBy: []
      };
      messages.push(newMsg);
      io.emit('message:new', newMsg);
    });
    
    socket.on('typing:start', ({ fromUid, toUid, chatId }) => {
      const targetSocketId = connectedUsers.get(toUid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('user:typing', { fromUid, chatId, isTyping: true });
      }
    });
    
    socket.on('typing:stop', ({ fromUid, toUid, chatId }) => {
      const targetSocketId = connectedUsers.get(toUid);
      if (targetSocketId) {
        io.to(targetSocketId).emit('user:typing', { fromUid, chatId, isTyping: false });
      }
    });

    socket.on('disconnect', () => {
      // remove from connectedUsers
      const user = users.get(socket.id);
      if (user && user.uid) {
        connectedUsers.delete(user.uid);
        // Update user status to offline with lastSeen
        const status = userStatusMap.get(user.uid);
        if (status) {
          userStatusMap.set(user.uid, { ...status, status: 'offline', lastSeen: Date.now() });
        }
      }
      users.delete(socket.id);
      io.emit('user:online', Array.from(userStatusMap.values()));
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`NEXUS Server running on http://localhost:${PORT}`);
  });
}

startServer();
