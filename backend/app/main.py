import asyncio
import json
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .room_manager import RoomManager

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


def create_app(frontend_dir: Path = FRONTEND_DIST) -> FastAPI:
    app = FastAPI(title="Ludo Arena API", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    manager = RoomManager()
    connections: dict[str, WebSocket] = {}

    async def broadcast_room(room: dict, event_type: str) -> None:
        message = json.dumps({"type": event_type, "room": room})
        targets = [
            connections[player["id"]]
            for player in room["players"]
            if not player["disconnected"] and player["id"] in connections
        ]
        if targets:
            await asyncio.gather(*(ws.send_text(message) for ws in targets), return_exceptions=True)

    @app.get("/health")
    async def health():
        return {"ok": True, "service": "ludo-fastapi-backend"}

    @app.get("/api/rooms/{code}")
    async def get_room(code: str):
        room = manager.get_room(code)
        if not room:
            return {"ok": False, "error": f'Room "{code.strip().upper()}" not found.'}
        return {"ok": True, "room": room}

    @app.websocket("/ws/{client_id}")
    async def websocket_endpoint(websocket: WebSocket, client_id: str):
        await websocket.accept()
        if client_id in connections:
            await websocket.close(code=1008, reason="Player already connected")
            return
        connections[client_id] = websocket

        try:
            while True:
                raw = await websocket.receive_text()
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError:
                    await websocket.send_text(
                        json.dumps({"type": "ack", "ok": False, "error": "Invalid JSON message."})
                    )
                    continue

                if not isinstance(data, dict):
                    await websocket.send_text(
                        json.dumps({"type": "ack", "ok": False, "error": "Invalid message format."})
                    )
                    continue

                action = data.get("action")
                payload = data.get("payload") if isinstance(data.get("payload"), dict) else {}
                request_id = data.get("requestId")

                result = {"ok": False, "error": f"Unknown action: {action}"}
                broadcast_event = None

                if action == "create_room":
                    result = manager.create_room(
                        client_id, payload.get("maxPlayers", 4), payload.get("name")
                    )
                    broadcast_event = "room_updated"
                elif action == "join_room":
                    result = manager.join_room(client_id, payload.get("code", ""), payload.get("name"))
                    broadcast_event = "room_updated"
                elif action == "start_game":
                    result = manager.start_game(client_id)
                    broadcast_event = "game_started"
                elif action == "roll_dice":
                    result = manager.handle_roll_dice(client_id)
                    broadcast_event = "game_state"
                elif action == "move_token":
                    token_index = payload.get("tokenIndex")
                    if isinstance(token_index, bool) or not isinstance(token_index, int):
                        result = {"ok": False, "error": "Invalid tokenIndex."}
                    else:
                        result = manager.handle_move_token(client_id, token_index)
                        broadcast_event = "game_state"
                elif action == "restart_game":
                    result = manager.restart_game(client_id)
                    broadcast_event = "game_restarted"
                elif action == "leave_room":
                    prev = manager.leave_current_room(client_id)
                    result = {"ok": True}
                    if prev and not prev.get("deleted"):
                        await broadcast_room(prev["room"], "room_updated")

                try:
                    await websocket.send_text(
                        json.dumps({
                            "type": "ack",
                            "requestId": request_id,
                            **result,
                        })
                    )
                except Exception:
                    break

                if result.get("ok") and broadcast_event and "room" in result:
                    await broadcast_room(result["room"], broadcast_event)

        except WebSocketDisconnect:
            pass
        finally:
            if connections.get(client_id) is websocket:
                connections.pop(client_id, None)
            prev = manager.leave_current_room(client_id)
            if prev and not prev.get("deleted"):
                await broadcast_room(prev["room"], "room_updated")

    # Keep API and socket routes ahead of the optional Vite build.
    if (frontend_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")

    return app


app = create_app()
