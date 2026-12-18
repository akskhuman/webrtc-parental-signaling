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

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join-room", (roomId) => {
    const cleanRoom = typeof roomId === "object" ? (roomId.roomId || roomId.room) : roomId;
    socket.join(cleanRoom);
    socket.currentRoom = cleanRoom;
    console.log(`Socket ${socket.id} joined room: [${cleanRoom}]`);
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

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});
