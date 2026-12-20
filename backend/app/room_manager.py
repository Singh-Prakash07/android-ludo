import random
from .ai_logic import choose_ai_move
from .board_coords import game_view
from .game_logic import (
    create_initial_game_state,
    mark_player_disconnected,
    move_token,
    restart_game_state,
    roll_dice,
)

CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
CODE_LENGTH = 6


def generate_room_code(existing_rooms: dict) -> str:
    for _ in range(50):
        code = "".join(random.choice(CODE_CHARS) for _ in range(CODE_LENGTH))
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


def _turn_client_id(room: dict) -> str | None:
    """Return the socket that controls the current seat, including Pass & Play."""
    state = room["gameState"]
    if not state or state["phase"] == "GAME_OVER":
        return None
    player = state["players"][state["currentTurnIndex"]]
    if player["isAI"]:
        return None
    return room["hostId"] if room["mode"] == "local" else player["id"]


def _enough_players(room: dict) -> bool:
    return sum(not player["disconnected"] for player in room["players"]) >= 2


class RoomManager:
    def __init__(self):
        self.rooms: dict[str, dict] = {}
        self.client_to_room: dict[str, str] = {}

    def serialize_room(self, room: dict) -> dict:
        ready = _enough_players(room)
        game = game_view(room["gameState"]) if room["gameState"] else None
        if game:
            game["turnClientId"] = _turn_client_id(room)
        return {
            "code": room["code"],
            "mode": room["mode"],
            "hostId": room["hostId"],
            "maxPlayers": room["maxPlayers"],
            "status": room["status"],
            "canStart": ready and room["status"] == "LOBBY",
            "canRestart": ready and room["gameState"] is not None,
            "players": [dict(p) for p in room["players"]],
            "gameState": game,
        }

    def get_room(self, code: str) -> dict | None:
        room = self.rooms.get(code.strip().upper())
        return self.serialize_room(room) if room and room["mode"] == "friends" else None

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
            "mode": "friends",
            "hostId": client_id,
            "maxPlayers": clamped_max,
            "status": "LOBBY",
            "players": [host_player],
            "gameState": None,
        }
        self.rooms[code] = room
        self.client_to_room[client_id] = code
        return {"ok": True, "room": self.serialize_room(room)}

    def start_local_game(self, client_id: str, mode: str, count: int, name: str | None = None) -> dict:
        if mode not in ("local", "computer"):
            return {"ok": False, "error": "Choose Pass & Play or vs Computer."}
        if type(count) is not int or not 2 <= count <= 4:
            return {"ok": False, "error": "Choose 2, 3, or 4 players."}

        # Only the owning device has a socket. The other seats are private to this game.
        self.create_room(client_id, count, name)
        room = self.rooms[self.client_to_room[client_id]]
        room["mode"] = mode
        for index in range(1, count):
            is_ai = mode == "computer"
            seat_name = f"Bot {index}" if is_ai else f"Player {index + 1}"
            room["players"].append({
                "id": f"{client_id}:{index}",
                "name": _player_name(room["players"], seat_name),
                "isHost": False,
                "isAI": is_ai,
                "disconnected": False,
            })
        return self.start_game(client_id)

    def join_room(self, client_id: str, raw_code: str, name: str | None = None) -> dict:
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        if len(code) != CODE_LENGTH or not code.isascii() or not code.isalnum():
            return {"ok": False, "error": "Enter the six characters from your invite."}

        room = self.rooms.get(code)
        if not room or room["mode"] != "friends":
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
        if not _enough_players(room):
            return {"ok": False, "error": "At least 2 players are required to start."}

        room["status"] = "PLAYING"
        room["gameState"] = create_initial_game_state(room["players"])
        return {"ok": True, "room": self.serialize_room(room)}

    def _validate_turn_action(self, client_id: str, expected_phase: str) -> tuple[dict | None, dict | None]:
        code = self.client_to_room.get(client_id)
        room = self.rooms.get(code) if code else None
        if not room or not room["gameState"]:
            return None, {"ok": False, "error": "Active game not found."}

        if _turn_client_id(room) != client_id:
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

    def bot_turn(self, client_id: str) -> dict | None:
        room = self.rooms.get(self.client_to_room.get(client_id))
        if not room or room["mode"] != "computer":
            return None
        state = room["gameState"]
        if state["phase"] == "GAME_OVER" or not state["players"][state["currentTurnIndex"]]["isAI"]:
            return None
        return state

    def advance_bot(self, client_id: str) -> dict:
        state = self.bot_turn(client_id)
        if state is None:
            raise ValueError("No computer turn is pending.")
        room = self.rooms[self.client_to_room[client_id]]
        if state["phase"] == "ROLL":
            room["gameState"] = roll_dice(state)
        else:
            room["gameState"] = move_token(state, choose_ai_move(state))
        return self.serialize_room(room)

    def restart_game(self, client_id: str) -> dict:
        code = self.client_to_room.get(client_id)
        room = self.rooms.get(code) if code else None
        if not room or not room["gameState"]:
            return {"ok": False, "error": "Active game not found."}
        if room["hostId"] != client_id:
            return {"ok": False, "error": "Only the host can restart the game."}
        if not _enough_players(room):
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

        if room["mode"] != "friends":
            self.rooms.pop(code)
            return {"deleted": True, "code": code}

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
