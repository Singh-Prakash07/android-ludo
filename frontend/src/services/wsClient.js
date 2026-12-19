export function getDefaultBackendUrl() {
  if (import.meta.env?.VITE_BACKEND_URL) {
    return import.meta.env.VITE_BACKEND_URL;
  }
  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return `${protocol}//${hostname}:8000`;
}

function generateClientId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `client-${Math.random().toString(36).slice(2, 10)}`;
}

class WsMultiplayerClient {
  constructor() {
    this.ws = null;
    this.clientId = generateClientId();
    this.backendUrl = getDefaultBackendUrl();
    this.pending = new Map();
    this.listeners = new Map();
    this.reqCounter = 0;
  }

  connect(backendUrl = this.backendUrl) {
    let cleanUrl = (backendUrl || '').trim().replace(/\/+$/, '');
    if (!cleanUrl) {
      return Promise.reject(new Error('Please enter a valid FastAPI server URL.'));
    }
    if (!/^(https?|wss?):\/\//i.test(cleanUrl)) {
      cleanUrl = `http://${cleanUrl}`;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.backendUrl === cleanUrl) {
      return Promise.resolve(this.clientId);
    }

    this.disconnect();
    this.backendUrl = cleanUrl;
    const wsProtocolUrl = cleanUrl.replace(/^http/i, 'ws') + `/ws/${this.clientId}`;

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsProtocolUrl);
      const timer = setTimeout(() => {
        ws.onclose = null;
        ws.close();
        reject(new Error(`Connection timed out (${cleanUrl}). Is the FastAPI server running?`));
      }, 6000);

      ws.onopen = () => {
        clearTimeout(timer);
        this.ws = ws;
        resolve(this.clientId);
      };

      ws.onerror = () => {
        clearTimeout(timer);
        ws.onclose = null;
        reject(new Error(`Cannot connect to FastAPI server at ${cleanUrl}.`));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ack' && msg.requestId) {
            const pendingEntry = this.pending.get(msg.requestId);
            if (pendingEntry) {
              this.pending.delete(msg.requestId);
              clearTimeout(pendingEntry.timeout);
              if (msg.ok) pendingEntry.resolve(msg);
              else pendingEntry.reject(new Error(msg.error || 'Request failed.'));
            }
            return;
          }
          const handlers = this.listeners.get(msg.type);
          if (handlers) {
            handlers.forEach((fn) => fn(msg.room));
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        const handlers = this.listeners.get('disconnect');
        if (handlers) handlers.forEach((fn) => fn());
      };
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timeout);
      entry.reject(new Error('Disconnected from server.'));
    }
    this.pending.clear();
  }

  sendAction(action, payload = {}) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('Not connected to FastAPI server.'));
        return;
      }
      this.reqCounter += 1;
      const requestId = `req-${this.reqCounter}`;
      const timeout = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error('Server timed out.'));
      }, 6000);

      this.pending.set(requestId, { resolve, reject, timeout });
      this.ws.send(JSON.stringify({ action, payload, requestId }));
    });
  }

  createRoom(maxPlayers = 4) {
    return this.sendAction('create_room', { maxPlayers });
  }

  joinRoom(code) {
    return this.sendAction('join_room', { code });
  }

  startGame() {
    return this.sendAction('start_game', {});
  }

  rollDice() {
    return this.sendAction('roll_dice', {});
  }

  moveToken(tokenIndex) {
    return this.sendAction('move_token', { tokenIndex });
  }

  restartGame() {
    return this.sendAction('restart_game', {});
  }

  leaveRoom() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'leave_room', payload: {}, requestId: 'leave' }));
    }
  }

  on(eventType, handler) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(handler);
    return () => {
      this.listeners.get(eventType)?.delete(handler);
    };
  }
}

export const wsClient = new WsMultiplayerClient();
