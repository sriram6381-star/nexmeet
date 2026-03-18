# NexMeet — Private Local Video Calls

Peer-to-peer WebRTC video calling for up to 10 members on the same local network.
No external cloud. No media relay. All video traffic stays on your LAN.

## Features
- HD video (up to 1280×720 @ 30fps)
- Mute mic / disable camera
- Screen sharing
- In-call recording (saves as .webm locally)
- Group chat with unread badge
- Speaking indicator (green border)
- Members list with mute status
- Call duration timer
- Max 10 members enforced server-side

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Start the server
```bash
node server.js
```

The terminal will print your local IP, e.g.:
```
╔══════════════════════════════════════╗
║       NexMeet Server Running         ║
╠══════════════════════════════════════╣
║  http://192.168.1.42:3000            ║
║  http://localhost:3000               ║
╚══════════════════════════════════════╝
```

### 3. Share the link
Send `http://192.168.1.42:3000` to all members on the same WiFi/LAN.
Everyone opens it in Chrome or Firefox, enters their name and the same room code, and joins.

## Requirements
- Node.js 16+
- All members on the same local network (WiFi or LAN)
- Modern browser (Chrome 90+, Firefox 88+, Edge 90+)
- Camera & microphone permissions

## How it works
- The Node.js server only handles WebSocket **signaling** (< 1KB per connection)
- All video/audio travels **directly peer-to-peer** via WebRTC — the server never touches media
- On the same LAN, ICE candidates resolve locally (no TURN server needed)
- With 10 members: mesh topology = 45 direct connections, each ~1.5 Mbps HD

## Network requirements (for 10 members)
Each device needs ~8 Mbps upload (sending to 9 peers) and ~8 Mbps download.
On a standard gigabit LAN this is trivially satisfied.

## Recording
Recordings save as `nexmeet-{room}-{timestamp}.webm` to your Downloads folder.
Open with VLC, Chrome, or convert with ffmpeg: `ffmpeg -i recording.webm output.mp4`

## Security note
This server has no authentication. Run it only on a trusted local network.
For added security you can add a room password check in server.js.
