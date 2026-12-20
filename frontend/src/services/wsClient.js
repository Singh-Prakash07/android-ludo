export function getDefaultBackendUrl() {
  return import.meta.env?.VITE_BACKEND_URL || window.location.origin;
}

export function socketUrl(address, clientId) {
  const base = address.trim().replace(/\/+$/, '');
  const url = new URL(/^[a-z]+:\/\//i.test(base) ? base : `http://${base}`);
  if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) || url.search || url.hash) {
    throw new Error('Enter the server address without a query or fragment.');
  }
  url.protocol = url.protocol.replace('http', 'ws');
  url.pathname = `${url.pathname.replace(/\/$/, '')}/ws/${clientId}`;
  return url.href;
}

function generateClientId() {
  return globalThis.crypto?.randomUUID?.() || `client-${Math.random().toString(36).slice(2)}`;
}

const TIMEOUT = 6000;

// Each browser tab owns one socket. Acks finish requests, broadcasts update every player.
class WsMultiplayerClient {
  clientId = generateClientId();
  ws = null;
  pending = new Map();
  reqCounter = 0;

  connect(address, onRoom, onDisconnect) {
    const url = socketUrl(address, this.clientId);
    this.disconnect();

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      this.ws = ws;
      const timer = setTimeout(() => {
        reject(new Error('Connection timed out. Check the multiplayer server in Settings.'));
        this.disconnect();
      }, TIMEOUT);

      ws.onopen = () => {
        clearTimeout(timer);
        resolve();
      };

      ws.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.type === 'ack') {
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
        reject(new Error('Could not connect. Check the multiplayer server in Settings.'));
        this.disconnect();
        onDisconnect();
      };
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timeout);
      entry.reject(new Error('Lost connection to the room.'));
    }
    this.pending.clear();
  }

  sendAction(action, payload = {}) {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState !== WebSocket.OPEN) {
        reject(new Error('Lost connection to the room.'));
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

export const wsClient = new WsMultiplayerClient();
