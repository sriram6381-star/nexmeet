/**
 * NexMeet Signaling Server
 * Local network WebRTC signaling via WebSocket
 * Run: node server.js
 * Then open http://<your-ip>:3000 on any device on the LAN
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = 3000;
const MAX_MEMBERS = 10;

// Serve the client HTML
const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    const file = path.join(__dirname, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else {
    res.writeHead(404); res.end();
  }
});

const wss = new WebSocketServer({ server });

// rooms: Map<roomId, Map<peerId, ws>>
const rooms = new Map();

function broadcast(room, senderId, msg) {
  const members = rooms.get(room);
  if (!members) return;
  const data = JSON.stringify(msg);
  members.forEach((ws, id) => {
    if (id !== senderId && ws.readyState === ws.OPEN) ws.send(data);
  });
}

function sendTo(room, targetId, msg) {
  const members = rooms.get(room);
  if (!members) return;
  const ws = members.get(targetId);
  if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

wss.on('connection', (ws) => {
  let peerId = null;
  let roomId = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {

      case 'join': {
        const room = msg.room || 'default';
        const id = msg.peerId;
        if (!rooms.has(room)) rooms.set(room, new Map());
        const members = rooms.get(room);

        if (members.size >= MAX_MEMBERS) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room full (max 10 members)' }));
          return;
        }

        peerId = id;
        roomId = room;
        members.set(peerId, ws);

        // Send existing peers list to new joiner
        const peers = [...members.keys()].filter(p => p !== peerId);
        ws.send(JSON.stringify({ type: 'peers', peers, room }));

        // Notify existing peers
        broadcast(room, peerId, { type: 'peer-joined', peerId, name: msg.name });
        console.log(`[${room}] ${msg.name} (${peerId}) joined. Total: ${members.size}`);
        break;
      }

      case 'offer':
      case 'answer':
      case 'ice-candidate':
        // Relay WebRTC signaling to target peer
        sendTo(roomId, msg.target, { ...msg, from: peerId });
        break;

      case 'chat':
        broadcast(roomId, peerId, { type: 'chat', from: peerId, name: msg.name, text: msg.text, ts: Date.now() });
        break;

      case 'media-state':
        broadcast(roomId, peerId, { type: 'media-state', peerId, audio: msg.audio, video: msg.video, name: msg.name });
        break;

      case 'leave':
        cleanup();
        break;
    }
  });

  ws.on('close', cleanup);
  ws.on('error', cleanup);

  function cleanup() {
    if (!roomId || !peerId) return;
    const members = rooms.get(roomId);
    if (members) {
      members.delete(peerId);
      broadcast(roomId, peerId, { type: 'peer-left', peerId });
      console.log(`[${roomId}] ${peerId} left. Total: ${members.size}`);
      if (members.size === 0) rooms.delete(roomId);
    }
    peerId = null;
    roomId = null;
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  console.log('\n╔══════════════════════════════════════╗');
  console.log('║       NexMeet Server Running         ║');
  console.log('╠══════════════════════════════════════╣');
  Object.values(nets).flat().filter(n => n.family === 'IPv4' && !n.internal).forEach(n => {
    console.log(`║  http://${n.address}:${PORT}              ║`);
  });
  console.log(`║  http://localhost:${PORT}                  ║`);
  console.log('╚══════════════════════════════════════╝\n');
});
