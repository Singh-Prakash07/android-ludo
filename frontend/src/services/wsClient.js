export function getDefaultBackendUrl() {
  return import.meta.env?.VITE_BACKEND_URL || window.location.origin;
}

function serverUrl(address) {
  const base = address.trim().replace(/\/+$/, '');
  const url = new URL(/^[a-z]+:\/\//i.test(base) ? base : `http://${base}`);
  if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) || url.search || url.hash) {
    throw new Error('Enter the server address without a query or fragment.');
  }
  return url;
}

export function socketUrl(address) {
  const url = serverUrl(address);
  url.protocol = url.protocol.replace('http', 'ws');
  url.pathname = `${url.pathname.replace(/\/$/, '')}/ws`;
  return url.href;
}

export function apiUrl(address, path) {
  const url = serverUrl(address);
  url.protocol = url.protocol.replace('ws', 'http');
  url.pathname = `${url.pathname.replace(/\/$/, '')}/api/${path}`;
  return url;
}

export async function fetchBoard(address, signal = AbortSignal.timeout(TIMEOUT)) {
  try {
    const response = await fetch(apiUrl(address, 'board'), { signal });
    if (response.ok) return await response.json();
  } catch (err) {
    if (err.name === 'AbortError') throw err;
  }
  throw new Error('Could not load the board. Check the game server in Settings.');
}

const TIMEOUT = 6000;

// Each browser tab owns one socket. Acks finish requests, broadcasts update every player.
class GameClient {
  clientId = null;
  ws = null;
  pending = new Map();
  reqCounter = 0;

  connect(address, onRoom, onDisconnect) {
    const url = socketUrl(address);
    this.disconnect();

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      this.ws = ws;
      const timer = setTimeout(() => {
        reject(new Error('Connection timed out. Check the game server in Settings.'));
        this.disconnect();
      }, TIMEOUT);

      ws.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.type === 'connected') {
          clearTimeout(timer);
          this.clientId = message.clientId;
          resolve();
        } else if (message.type === 'ack') {
          const request = this.pending.get(message.requestId);
          if (!request) return;
          clearTimeout(request.timeout);
          this.pending.delete(message.requestId);
          if (message.ok) request.resolve(message);
          else request.reject(new Error(message.error || 'Request failed.'));
        } else if (message.room) {
          onRoom(message.room);
        }
      };

      ws.onclose = () => {
        clearTimeout(timer);
        reject(new Error('Could not connect. Check the game server in Settings.'));
        this.disconnect();
        onDisconnect();
      };
    });
  }

  disconnect() {
    this.clientId = null;
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onmessage = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timeout);
      entry.reject(new Error('Lost connection to the game server.'));
    }
    this.pending.clear();
  }

  sendAction(action, payload = {}) {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState !== WebSocket.OPEN) {
        reject(new Error('Lost connection to the game server.'));
        return;
      }
      const requestId = `req-${++this.reqCounter}`;
      const timeout = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error('Server timed out.'));
      }, TIMEOUT);

      this.pending.set(requestId, { resolve, reject, timeout });
      this.ws.send(JSON.stringify({ action, payload, requestId }));
    });
  }
}

export const wsClient = new GameClient();
