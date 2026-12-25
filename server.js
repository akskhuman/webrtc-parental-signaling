const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.get("/", (req, res) => {
  res.send("WebRTC Signaling Server Running");
});

// Quick browser check: visit https://onrender.com to see active rooms & sockets
app.get("/status", (req, res) => {
  const rooms = {};
  for (const [roomName, sockets] of io.sockets.adapter.rooms.entries()) {
    // Filter out default individual socket rooms
    if (!sockets.has(roomName)) {
      rooms[roomName] = Array.from(sockets);
    }
  }
  res.json({
    totalConnected: io.engine.clientsCount,
    activeRooms: rooms
  });
});

io.on("connection", (socket) => {
  console.log(`[CONNECT] Client connected: ${socket.id} | Total online: ${io.engine.clientsCount}`);

  // Logs EVERY event sent by any client
  socket.onAny((eventName, ...args) => {
    const preview = JSON.stringify(args).slice(0, 150);
    console.log(`[EVENT] Socket ${socket.id} -> "${eventName}": ${preview}`);
  });

  socket.on("join-room", (roomId) => {
    const cleanRoom = typeof roomId === "object" ? (roomId.roomId || roomId.room) : roomId;
    socket.join(cleanRoom);
    socket.currentRoom = cleanRoom;

    const roomCount = io.sockets.adapter.rooms.get(cleanRoom)?.size || 1;
    console.log(`[JOIN] Socket ${socket.id} joined room: [${cleanRoom}] (Users in room: ${roomCount})`);

    // Notify any existing peer in the room (e.g., Parent) that the Child just came online
    socket.to(cleanRoom).emit("peer-joined", socket.id);

    // Tell the newly joined socket (e.g., Parent) if another peer is already in the room
    socket.emit("room-status", { online: roomCount > 1, count: roomCount });
  });

  socket.on("command", (data) => {
    const targetRoom = data?.roomId || data?.room || socket.currentRoom;
    const cmd = typeof data === "string" ? data : data?.command;
    console.log(`Command in room [${targetRoom}]: ${cmd}`);
    if (targetRoom) socket.to(targetRoom).emit("command", cmd);
  });

  socket.on("offer", (data) => {
    const targetRoom = data?.roomId || data?.room || socket.currentRoom;
    const sdp = typeof data === "string" ? data : data?.sdp;
    console.log(`Offer sent in room [${targetRoom}]`);
    if (targetRoom) socket.to(targetRoom).emit("offer", sdp);
  });

  socket.on("answer", (data) => {
    const targetRoom = data?.roomId || data?.room || socket.currentRoom;
    const sdp = typeof data === "string" ? data : data?.sdp;
    console.log(`Answer sent in room [${targetRoom}]`);
    if (targetRoom) socket.to(targetRoom).emit("answer", sdp);
  });

  socket.on("ice-candidate", (data) => {
    const targetRoom = data?.roomId || data?.room || socket.currentRoom;
    const candidate = data?.candidate || data;
    console.log(`ICE candidate in room [${targetRoom}]`);
    if (targetRoom) socket.to(targetRoom).emit("ice-candidate", candidate);
  });

  socket.on("disconnect", (reason) => {
    console.log(`[DISCONNECT] Client disconnected: ${socket.id} (${reason}) | Room: [${socket.currentRoom || "NONE"}]`);
    if (socket.currentRoom) {
      const remainingCount = io.sockets.adapter.rooms.get(socket.currentRoom)?.size || 0;
      if (remainingCount <= 1) {
        socket.to(socket.currentRoom).emit("peer-left", socket.id);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});
