import random

import pytest
from fastapi.testclient import TestClient

from app.ai_logic import choose_ai_move
from app.board_coords import game_view, get_token_coord
from app.game_logic import create_initial_game_state, move_token, roll_dice
from app.main import create_app
from app.room_manager import RoomManager


def command(ws, action, **payload):
    ws.send_json({"action": action, "requestId": action, "payload": payload})
    result = ws.receive_json()
    assert result["type"] == "ack" and result["requestId"] == action
    return result


def test_layout_and_capture_paths():
    with TestClient(create_app()) as client:
        board = client.get("/api/board").json()
    assert board["colorsByCount"]["2"] == ["red", "yellow"]
    assert board["starts"]["26"] == "yellow"
    assert board["yards"]["red"][0] == [2, 2]
    assert get_token_coord("red", 0, 51) == {"x": 1.5, "y": 7.5}
    assert get_token_coord("blue", 3, 56) == {"x": 7.7, "y": 8.18}

    # The yellow bot can capture red by moving the first token two steps.
    state = create_initial_game_state([
        {"id": "human", "name": "Player 1"},
        {"id": "bot", "name": "Bot 1", "isAI": True},
    ])
    state["currentTurnIndex"] = 1
    state["players"][0]["tokens"] = [28, -1, -1, -1]
    state["players"][1]["tokens"] = [0, 10, -1, -1]
    state = roll_dice(state, 2)
    assert choose_ai_move(state) == 0
    state = move_token(state, 0)
    view = game_view(state)
    event = view["lastEvent"]
    assert event["type"] == "CAPTURE"
    assert event["path"] == [{"x": 13.5, "y": 8.5}, {"x": 12.5, "y": 8.5}, {"x": 11.5, "y": 8.5}]
    assert event["capturedTokens"][0]["origin"] == event["path"][-1]
    assert view["players"][0]["tokenCoords"][0] == {"x": 2, "y": 2}
    assert "path" not in state["lastEvent"]


@pytest.mark.parametrize("mode", ["local", "computer"])
@pytest.mark.parametrize("count", [2, 3, 4])
def test_private_game_seats_restart_and_cleanup(mode, count):
    manager = RoomManager()
    room = manager.start_local_game("owner", mode, count, " Alex ")["room"]
    assert room["mode"] == mode
    players = room["gameState"]["players"]
    assert len(players) == count and players[0]["name"] == "Alex"
    assert len({player["id"] for player in players}) == count
    assert [player["isAI"] for player in players] == [False] + [mode == "computer"] * (count - 1)
    assert manager.get_room(room["code"]) is None
    assert not manager.join_room("guest", room["code"])["ok"]
    assert not manager.handle_roll_dice("guest")["ok"]
    manager.handle_roll_dice("owner", 4)
    if mode == "computer":
        assert not manager.handle_roll_dice("owner")["ok"]
    restarted = manager.restart_game("owner")["room"]["gameState"]
    assert restarted["currentTurnIndex"] == 0 and restarted["players"] == players
    assert manager.bot_turn("owner") is None
    manager.leave_current_room("owner")
    assert not manager.rooms and not manager.client_to_room


def test_pass_and_play_controls_each_human_seat(monkeypatch):
    rolls = iter([1, 6, 6])
    monkeypatch.setattr("app.game_logic.random.randint", lambda low, high: next(rolls))
    with TestClient(create_app()) as client, client.websocket_connect("/ws/local") as ws:
        for mode, count in [("friends", 3), ("local", 1), ("computer", 5), ("local", 2.5), ("local", "3")]:
            assert not command(ws, "start_local_game", mode=mode, playerCount=count)["ok"]
        room = command(ws, "start_local_game", mode="local", playerCount=2)["room"]
        assert client.get('/api/rooms/' + room["code"]).json()["ok"] is False

        def play(action, **payload):
            result = command(ws, action, **payload)
            broadcast = ws.receive_json()
            assert broadcast["room"] == result["room"]
            return broadcast["room"]["gameState"]

        assert play("roll_dice")["currentTurnIndex"] == 1
        opened = play("roll_dice")
        assert opened["lastEvent"]["autoMove"]
        assert opened["players"][1]["tokens"] == [0, -1, -1, -1]
        assert play("roll_dice")["phase"] == "MOVE"
        assert not command(ws, "move_token", tokenIndex=4)["ok"]
        assert play("move_token", tokenIndex=1)["players"][1]["tokens"] == [0, 0, -1, -1]
        assert play("restart_game")["players"][1]["tokens"] == [-1, -1, -1, -1]
        assert command(ws, "leave_room")["ok"]


def test_bot_acts_without_client_commands_and_returns_control(monkeypatch):
    rolls = iter([1, 6, 6, 2])
    monkeypatch.setattr("app.game_logic.random.randint", lambda low, high: next(rolls))
    monkeypatch.setattr("app.main.bot_delay", lambda state: 0.01)
    with TestClient(create_app()) as client, client.websocket_connect("/ws/computer") as ws:
        assert command(ws, "start_local_game", mode="computer", playerCount=2)["ok"]
        assert command(ws, "roll_dice")["ok"]
        states = [ws.receive_json()["room"]["gameState"] for _ in range(5)]
        assert [s["lastEvent"]["type"] for s in states] == ["NO_MOVES", "MOVE", "ROLL", "MOVE", "MOVE"]
        assert states[3]["players"][1]["tokens"] == [0, 0, -1, -1]
        assert states[-1]["lastEvent"]["rollEvent"]["maxRoll"] == 5
        assert states[-1]["players"][1]["tokens"] == [2, 0, -1, -1]
        assert states[-1]["currentTurnIndex"] == 0
        assert states[-1]["phase"] == "ROLL"


def test_online_finishers_keep_their_places_and_cannot_take_another_turn():
    manager = RoomManager()
    code = manager.create_room("a")["room"]["code"]
    for guest in ("b", "c", "d"):
        manager.join_room(guest, code)
    manager.start_game("a")
    state = manager.rooms[code]["gameState"]
    state["currentTurnIndex"] = 2
    for player in state["players"]:
        player.update(tokens=[56, 56, 56, 50], finishedCount=3)

    def roll(player_id, value):
        return manager.handle_roll_dice(player_id, value)["room"]["gameState"]

    # A last move of six ends the player's turns, including their bonus roll.
    first = roll("c", 6)
    assert first["phase"] == "ROLL"
    assert first["turnClientId"] == "d"
    assert first["consecutiveSixes"] == 0
    assert first["lastEvent"]["type"] == "FINISH"
    assert first["lastEvent"]["path"][-1] == get_token_coord("yellow", 3, 56)
    assert first["players"][2]["rank"] == 1
    assert not manager.handle_roll_dice("c")["ok"]
    assert roll("d", 1)["turnClientId"] == "a"
    second = roll("a", 6)
    assert second["phase"] == "ROLL"
    assert second["turnClientId"] == "b"
    assert [p["id"] for p in second["rankings"]] == ["c", "a"]
    assert not manager.handle_roll_dice("a")["ok"]
    assert roll("b", 2)["turnClientId"] == "d"
    assert roll("d", 6)["turnClientId"] == "b"  # No moves, skip both finishers.
    final = roll("b", 4)
    assert final["phase"] == "GAME_OVER"
    assert final["turnClientId"] is None
    assert final["winnerColor"] == first["winnerColor"] == "yellow"
    assert [p["id"] for p in final["rankings"]] == ["c", "a", "b", "d"]
    assert [p["rank"] for p in final["rankings"]] == [1, 2, 3, 4]


def test_disconnecting_after_finishing_keeps_place_and_does_not_end_match():
    manager = RoomManager()
    code = manager.create_room("host")["room"]["code"]
    for guest in ("b", "c"):
        manager.join_room(guest, code)
    manager.start_game("host")
    state = manager.rooms[code]["gameState"]
    state["players"][0].update(tokens=[56, 56, 56, 55], finishedCount=3)
    manager.handle_roll_dice("host", 1)
    playing = manager.leave_current_room("host")["room"]["gameState"]
    assert playing["phase"] == "ROLL"
    assert playing["turnClientId"] == "b"
    assert playing["rankings"][0]["id"] == "host"
    assert playing["rankings"][0]["disconnected"]
    final = manager.leave_current_room("b")["room"]["gameState"]
    assert final["phase"] == "GAME_OVER"
    assert final["winnerColor"] == "red"
    assert [p["id"] for p in final["rankings"]] == ["host", "c", "b"]


@pytest.mark.parametrize("mode", ["local", "computer"])
@pytest.mark.parametrize("count", [3, 4])
def test_complete_game_and_restart(monkeypatch, mode, count):
    rng = random.Random(41)
    monkeypatch.setattr("app.game_logic.random.randint", rng.randint)
    manager = RoomManager()
    room = manager.start_local_game("host", mode, count)["room"]
    for _ in range(3000):
        state = room["gameState"]
        if state["phase"] == "GAME_OVER":
            break
        assert state["players"][state["currentTurnIndex"]]["rank"] is None
        if state["players"][state["currentTurnIndex"]]["isAI"]:
            room = manager.advance_bot("host")
        elif state["phase"] == "ROLL":
            room = manager.handle_roll_dice("host")["room"]
        else:
            room = manager.handle_move_token("host", state["validMoves"][0])["room"]
    assert state["phase"] == "GAME_OVER"
    assert len(state["rankings"]) == count
    assert all(p["finishedCount"] == 4 for p in state["rankings"][:-1])
    assert state["rankings"][-1]["finishedCount"] < 4
    assert manager.bot_turn("host") is None
    restarted = manager.restart_game("host")["room"]["gameState"]
    assert restarted["phase"] == "ROLL"
    assert restarted["rankings"] == []
    assert restarted["winnerColor"] is None
    assert all(p["rank"] is None for p in restarted["players"])
