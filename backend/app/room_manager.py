import random
from .game_logic import (
    create_initial_game_state,
    mark_player_disconnected,
    move_token,
    restart_game_state,
    roll_dice,
)

CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def generate_room_code(existing_rooms: dict) -> str:
    for _ in range(50):
        code = "".join(random.choice(CODE_CHARS) for _ in range(6))
        if code not in existing_rooms:
            return code
    raise RuntimeError("Failed to generate unique room code")


def _player_name(players: list[dict], requested: str | None) -> str:
    """Keep display names distinct, including guests with the same saved name."""
    used = {p["name"].casefold() for p in players}
    if isinstance(requested, str):
        name = " ".join(requested.split())[:16].strip()
        if name and name.isprintable():
            if name.casefold() not in used:
                return name
            for suffix in range(2, 5):
                candidate = f"{name[:14]} {suffix}"
                if candidate.casefold() not in used:
                    return candidate
    for num in range(1, 5):
        candidate = f"Player {num}"
        if candidate.casefold() not in used:
            return candidate
    return f"Player {len(players) + 1}"


class RoomManager:
    def __init__(self):
        self.rooms: dict[str, dict] = {}
        self.client_to_room: dict[str, str] = {}

    def serialize_room(self, room: dict) -> dict:
        return {
            "code": room["code"],
            "hostId": room["hostId"],
            "maxPlayers": room["maxPlayers"],
            "status": room["status"],
            "players": [dict(p) for p in room["players"]],
            "gameState": room["gameState"],
        }

    def get_room(self, code: str) -> dict | None:
        room = self.rooms.get(code.strip().upper())
        return self.serialize_room(room) if room else None

    def create_room(self, client_id: str, max_players: int = 4, name: str | None = None) -> dict:
        self.leave_current_room(client_id)
        try:
            parsed_max = int(max_players) if max_players is not None else 4
        except (TypeError, ValueError):
            parsed_max = 4
        clamped_max = min(4, max(2, parsed_max))
        code = generate_room_code(self.rooms)
        host_player = {
            "id": client_id,
            "name": _player_name([], name),
            "isHost": True,
            "isAI": False,
            "disconnected": False,
        }
        room = {
            "code": code,
            "hostId": client_id,
            "maxPlayers": clamped_max,
            "status": "LOBBY",
            "players": [host_player],
            "gameState": None,
        }
        self.rooms[code] = room
        self.client_to_room[client_id] = code
        return {"ok": True, "room": self.serialize_room(room)}

    def join_room(self, client_id: str, raw_code: str, name: str | None = None) -> dict:
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        if len(code) < 4:
            return {"ok": False, "error": "Please enter a valid room code."}

        room = self.rooms.get(code)
        if not room:
            return {"ok": False, "error": f'Room "{code}" not found. Check the code and try again.'}

        if room["status"] != "LOBBY":
            return {"ok": False, "error": "This game has already started."}

        if any(p["id"] == client_id for p in room["players"]):
            return {"ok": True, "room": self.serialize_room(room)}

        if len(room["players"]) >= room["maxPlayers"]:
            return {"ok": False, "error": f'Room "{code}" is full (max {room["maxPlayers"]} players).'}

        self.leave_current_room(client_id)

        player = {
            "id": client_id,
            "name": _player_name(room["players"], name),
            "isHost": False,
            "isAI": False,
            "disconnected": False,
        }
        room["players"].append(player)
        self.client_to_room[client_id] = code
        return {"ok": True, "room": self.serialize_room(room)}

    def start_game(self, client_id: str) -> dict:
        code = self.client_to_room.get(client_id)
        room = self.rooms.get(code) if code else None
        if not room:
            return {"ok": False, "error": "Room not found."}
        if room["hostId"] != client_id:
            return {"ok": False, "error": "Only the host can start the game."}
        if room["status"] != "LOBBY":
            return {"ok": False, "error": "Game is already in progress."}
        if len(room["players"]) < 2:
            return {"ok": False, "error": "At least 2 players are required to start."}

        room["status"] = "PLAYING"
        room["gameState"] = create_initial_game_state(room["players"])
        return {"ok": True, "room": self.serialize_room(room)}

    def _validate_turn_action(self, client_id: str, expected_phase: str) -> tuple[dict | None, dict | None]:
        code = self.client_to_room.get(client_id)
        room = self.rooms.get(code) if code else None
        if not room or not room["gameState"]:
            return None, {"ok": False, "error": "Active game not found."}

        current_player = room["gameState"]["players"][room["gameState"]["currentTurnIndex"]]
        if current_player["id"] != client_id:
            return None, {"ok": False, "error": "Not your turn."}
        if room["gameState"]["phase"] != expected_phase:
            msg = (
                "Cannot roll dice right now."
                if expected_phase == "ROLL"
                else "Roll the dice before moving a token."
            )
            return None, {"ok": False, "error": msg}
        return room, None

    def handle_roll_dice(self, client_id: str, forced_roll: int | None = None) -> dict:
        room, err = self._validate_turn_action(client_id, "ROLL")
        if err:
            return err

        room["gameState"] = roll_dice(room["gameState"], forced_roll)
        return {"ok": True, "room": self.serialize_room(room)}

    def handle_move_token(self, client_id: str, token_index: int) -> dict:
        room, err = self._validate_turn_action(client_id, "MOVE")
        if err:
            return err
        if token_index not in room["gameState"]["validMoves"]:
            return {"ok": False, "error": "Invalid token selection."}

        room["gameState"] = move_token(room["gameState"], token_index)
        return {"ok": True, "room": self.serialize_room(room)}

    def restart_game(self, client_id: str) -> dict:
        code = self.client_to_room.get(client_id)
        room = self.rooms.get(code) if code else None
        if not room or not room["gameState"]:
            return {"ok": False, "error": "Active game not found."}
        if room["hostId"] != client_id:
            return {"ok": False, "error": "Only the host can restart the game."}
        connected_players = [p for p in room["players"] if not p["disconnected"]]
        if len(connected_players) < 2:
            return {"ok": False, "error": "At least 2 connected players are required to restart."}

        room["gameState"] = restart_game_state(room["gameState"])
        room["status"] = "PLAYING"
        return {"ok": True, "room": self.serialize_room(room)}

    def _promote_host_if_needed(self, room: dict, leaving_id: str) -> None:
        if room["hostId"] != leaving_id:
            return
        next_host = next(
            (p for p in room["players"] if not p["disconnected"] and p["id"] != leaving_id),
            None,
        )
        if not next_host:
            return

        room["hostId"] = next_host["id"]
        for p in room["players"]:
            p["isHost"] = p["id"] == next_host["id"]
        if room["gameState"]:
            for p in room["gameState"]["players"]:
                p["isHost"] = p["id"] == next_host["id"]

    def leave_current_room(self, client_id: str) -> dict | None:
        code = self.client_to_room.pop(client_id, None)
        if not code:
            return None
        room = self.rooms.get(code)
        if not room:
            return None

        if room["status"] == "LOBBY":
            self._promote_host_if_needed(room, client_id)
            room["players"] = [p for p in room["players"] if p["id"] != client_id]
            if not room["players"]:
                self.rooms.pop(code, None)
                return {"deleted": True, "code": code}
            return {"deleted": False, "code": code, "room": self.serialize_room(room)}

        for p in room["players"]:
            if p["id"] == client_id:
                p["disconnected"] = True
        self._promote_host_if_needed(room, client_id)
        room["gameState"] = mark_player_disconnected(room["gameState"], client_id)

        remaining = [p for p in room["players"] if not p["disconnected"]]
        if not remaining:
            self.rooms.pop(code, None)
            return {"deleted": True, "code": code}

        return {"deleted": False, "code": code, "room": self.serialize_room(room)}
