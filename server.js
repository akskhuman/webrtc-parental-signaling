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
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room: [${roomId}]`);
  });

  socket.on("command", ({ roomId, command }) => {
    console.log(`Command in room [${roomId}]: ${command}`);
    socket.to(roomId).emit("command", command);
  });

  socket.on("offer", ({ roomId, sdp }) => {
    console.log(`Offer sent in room [${roomId}]`);
    socket.to(roomId).emit("offer", sdp);
  });

  socket.on("answer", ({ roomId, sdp }) => {
    console.log(`Answer sent in room [${roomId}]`);
    socket.to(roomId).emit("answer", sdp);
  });

  socket.on("ice-candidate", ({ roomId, candidate }) => {
    console.log(`ICE candidate in room [${roomId}]`);
    socket.to(roomId).emit("ice-candidate", candidate);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});
