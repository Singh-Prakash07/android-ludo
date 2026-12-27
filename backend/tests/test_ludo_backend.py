import json

import pytest
from fastapi.testclient import TestClient

from app.constants import get_active_corner_colors
from app.board_coords import OUTER_TRACK_CELLS, HOME_STRETCH_CELLS, SAFE_TRACK_INDICES, get_track_index
from app.game_logic import create_initial_game_state, move_token, restart_game_state, roll_dice
from app.main import create_app


def test_board_coordinates_and_diagonal_corners():
    assert len(OUTER_TRACK_CELLS) == 52
    assert len({tuple(cell) for cell in OUTER_TRACK_CELLS}) == 52
    for color, cells in HOME_STRETCH_CELLS.items():
        assert len(cells) == 5
        for cell in cells:
            assert cell not in OUTER_TRACK_CELLS

    assert get_active_corner_colors(2) == ["red", "yellow"]
    assert get_active_corner_colors(3) == ["red", "green", "yellow"]
    assert get_active_corner_colors(4) == ["red", "green", "yellow", "blue"]


def test_standard_ludo_rules_and_restart():
    state = create_initial_game_state([
        {"id": "p1", "name": "Player 1", "isHost": True},
        {"id": "p2", "name": "Player 2", "isHost": False},
    ])
    assert state["activeColors"] == ["red", "yellow"]

    # Roll 4 with all tokens in yard -> no valid moves
    state = roll_dice(state, forced_roll=4)
    assert state["lastEvent"]["type"] == "NO_MOVES"
    assert state["currentTurnIndex"] == 1

    # Roll 6 -> automatically unlock one token and get a bonus turn
    state = roll_dice(state, forced_roll=6)
    assert state["players"][1]["tokens"] == [0, -1, -1, -1]
    assert state["phase"] == "ROLL"
    assert state["lastEvent"]["autoMove"] is True
    assert state["currentTurnIndex"] == 1
    assert state["consecutiveSixes"] == 1

    # A second six gives a choice between moving and leaving the yard.
    state = roll_dice(state, forced_roll=6)
    assert state["phase"] == "MOVE"
    assert state["validMoves"] == [0, 1, 2, 3]
    state = move_token(state, 0)
    assert state["players"][1]["tokens"] == [6, -1, -1, -1]

    assert state["consecutiveSixes"] == 2
    state = roll_dice(state, forced_roll=5)
    assert state["players"][1]["tokens"][0] == 11
    assert state["consecutiveSixes"] == 0
    assert state["currentTurnIndex"] == 0

    # Capture test on non-safe track index 28
    cap_state = create_initial_game_state([
        {"id": "p1", "name": "Player 1", "isHost": True},
        {"id": "p2", "name": "Player 2", "isHost": False},
    ])
    cap_state["players"][0]["tokens"] = [25, -1, -1, -1]
    cap_state["players"][1]["tokens"] = [2, -1, -1, -1]
    assert get_track_index("yellow", 2) == 28
    assert 28 not in SAFE_TRACK_INDICES

    cap_state = roll_dice(cap_state, forced_roll=3)
    assert cap_state["players"][0]["tokens"][0] == 28
    assert cap_state["players"][1]["tokens"][0] == -1
    assert cap_state["lastEvent"]["type"] == "CAPTURE"
    assert cap_state["lastEvent"]["autoMove"] is True
    assert cap_state["currentTurnIndex"] == 0

    # Win & restart
    win_state = create_initial_game_state([
        {"id": "p1", "name": "Player 1", "isHost": True},
        {"id": "p2", "name": "Player 2", "isHost": False},
    ])
    win_state["players"][0]["tokens"] = [56, 56, 56, 54]
    win_state["players"][0]["finishedCount"] = 3
    win_state = roll_dice(win_state, forced_roll=2)
    assert win_state["phase"] == "GAME_OVER"
    assert win_state["lastEvent"]["type"] == "WIN"
    assert win_state["lastEvent"]["autoMove"] is True
    assert win_state["winnerColor"] == "red"

    restarted = restart_game_state(win_state)
    assert restarted["phase"] == "ROLL"
    assert restarted["players"][0]["tokens"] == [-1, -1, -1, -1]
    assert restarted["players"][1]["tokens"] == [-1, -1, -1, -1]


@pytest.mark.parametrize("third_roll", range(1, 6))
def test_only_the_roll_after_two_sixes_is_limited(monkeypatch, third_roll):
    ranges = []

    def draw(low, high):
        ranges.append((low, high))
        return third_roll if high == 5 else high

    monkeypatch.setattr("app.game_logic.random.randint", draw)
    state = create_initial_game_state([{"id": "a", "name": "A"}, {"id": "b", "name": "B"}])
    state = roll_dice(state)
    state = move_token(roll_dice(state), 0)
    state = roll_dice(state)
    assert state["diceValue"] == third_roll
    assert state["players"][0]["tokens"][0] == 6 + third_roll
    assert state["currentTurnIndex"] == 1
    assert roll_dice(state)["diceValue"] == 6
    assert ranges == [(1, 6), (1, 6), (1, 5), (1, 6)]


def test_capture_on_restricted_roll_restores_six_for_same_player(monkeypatch):
    state = create_initial_game_state([{"id": "a", "name": "A"}, {"id": "b", "name": "B"}])
    state["players"][0]["tokens"][0] = 25
    state["players"][1]["tokens"][0] = 2
    state["consecutiveSixes"] = 2
    state = roll_dice(state, forced_roll=3)
    assert state["lastEvent"]["type"] == "CAPTURE"
    assert state["currentTurnIndex"] == 0
    assert state["consecutiveSixes"] == 0
    monkeypatch.setattr("app.game_logic.random.randint", lambda low, high: high)
    assert roll_dice(state)["diceValue"] == 6


@pytest.mark.parametrize(("tokens", "roll", "expected", "index"), [
    ([-1, 10, -1, -1], 3, [-1, 13, -1, -1], 1),
    ([-1, 10, 10, -1], 3, [-1, 13, 10, -1], 1),
    ([55, 56, 10, -1], 3, [55, 56, 13, -1], 2),
    ([55, -1, 56, -1], 6, [55, 0, 56, -1], 1),
    ([10, 10, 10, 10], 6, [16, 10, 10, 10], 0),
    ([54, 54, 56, 56], 2, [56, 54, 56, 56], 0),
])
def test_auto_move_uses_only_legal_starting_squares(tokens, roll, expected, index):
    state = create_initial_game_state([{"id": "a", "name": "A"}, {"id": "b", "name": "B"}])
    state["players"][0]["tokens"] = tokens.copy()
    state["players"][0]["finishedCount"] = tokens.count(56)

    result = roll_dice(state, forced_roll=roll)

    assert state["players"][0]["tokens"] == tokens
    assert result["players"][0]["tokens"] == expected
    assert result["players"][0]["finishedCount"] == expected.count(56)
    assert result["lastEvent"]["autoMove"] is True
    assert result["lastEvent"]["tokenIndex"] == index
    assert result["phase"] == "ROLL"
    assert result["validMoves"] == []
    assert result["currentTurnIndex"] == (0 if roll == 6 or expected[index] == 56 else 1)


def test_roll_waits_for_choice_between_distinct_squares():
    state = create_initial_game_state([{"id": "a", "name": "A"}, {"id": "b", "name": "B"}])
    state["players"][0]["tokens"] = [4, 4, 9, -1]
    rolled = roll_dice(state, forced_roll=3)
    assert rolled["phase"] == "MOVE"
    assert rolled["validMoves"] == [0, 1, 2]
    assert rolled["players"][0]["tokens"] == [4, 4, 9, -1]
    assert move_token(rolled, 2)["players"][0]["tokens"] == [4, 4, 12, -1]


def _ws_cmd(ws, action: str, payload: dict | None = None, req_id: str = "1") -> dict:
    ws.send_text(json.dumps({"action": action, "payload": payload or {}, "requestId": req_id}))
    while True:
        msg = json.loads(ws.receive_text())
        if msg.get("type") == "ack" and msg.get("requestId") == req_id:
            return msg


def test_roll_broadcasts_automatic_move_to_both_players(monkeypatch):
    rolls = iter([6, 3])
    monkeypatch.setattr("app.game_logic.random.randint", lambda low, high: next(rolls))
    with (
        TestClient(create_app()) as client,
        client.websocket_connect("/ws/host") as host,
        client.websocket_connect("/ws/guest") as guest,
    ):
        code = _ws_cmd(host, "create_room")["room"]["code"]
        assert _ws_cmd(guest, "join_room", {"code": code})["ok"]
        assert _ws_cmd(host, "start_game")["ok"]

        for progress, next_player in [(0, 0), (3, 1)]:
            result = _ws_cmd(host, "roll_dice")
            state = result["room"]["gameState"]
            assert state["phase"] == "ROLL"
            assert state["players"][0]["tokens"] == [progress, -1, -1, -1]
            assert state["currentTurnIndex"] == next_player
            for socket in (host, guest):
                message = socket.receive_json()
                while message["type"] in ("room_updated", "game_started"):
                    message = socket.receive_json()
                assert message["type"] == "game_state"
                assert message["room"]["gameState"] == state

            # A follow-up click must never apply the same roll a second time.
            assert not _ws_cmd(host, "move_token", {"tokenIndex": 0})["ok"]


def test_fastapi_websocket_multiplayer_lifecycle():
    app = create_app()
    client = TestClient(app)

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["ok"] is True

    with client.websocket_connect("/ws/host-1") as ws_host, client.websocket_connect("/ws/guest-1") as ws_guest:
        # 1. Host creates room
        res = _ws_cmd(ws_host, "create_room", {"maxPlayers": 4}, "c1")
        assert res["ok"] is True
        room_code = res["room"]["code"]
        assert res["room"]["players"][0]["name"] == "Player 1"
        assert res["room"]["players"][0]["isHost"] is True

        # 2. Cannot start with 1 player
        early = _ws_cmd(ws_host, "start_game", {}, "s0")
        assert early["ok"] is False
        assert "2 players" in early["error"].lower()

        # 3. Invalid room code rejected
        bad = _ws_cmd(ws_guest, "join_room", {"code": "ZZZZ99"}, "j0")
        assert bad["ok"] is False
        assert "not found" in bad["error"].lower()

        # 4. Guest joins -> Player 2
        joined = _ws_cmd(ws_guest, "join_room", {"code": room_code}, "j1")
        assert joined["ok"] is True
        assert joined["room"]["players"][1]["name"] == "Player 2"

        # 5. Non-host cannot start
        guest_start = _ws_cmd(ws_guest, "start_game", {}, "s1")
        assert guest_start["ok"] is False
        assert "only the host" in guest_start["error"].lower()

        # 6. Host starts 2P game -> opposite diagonal corners
        started = _ws_cmd(ws_host, "start_game", {}, "s2")
        assert started["ok"] is True
        assert started["room"]["gameState"]["activeColors"] == ["red", "yellow"]

        # 7. Turn guard + roll
        wrong_roll = _ws_cmd(ws_guest, "roll_dice", {}, "r0")
        assert wrong_roll["ok"] is False
        host_roll = _ws_cmd(ws_host, "roll_dice", {}, "r1")
        assert host_roll["ok"] is True

        # 8. Non-host cannot restart; host restart keeps exact same room & players
        guest_restart = _ws_cmd(ws_guest, "restart_game", {}, "rst0")
        assert guest_restart["ok"] is False
        host_restart = _ws_cmd(ws_host, "restart_game", {}, "rst1")
        assert host_restart["ok"] is True
        assert host_restart["room"]["code"] == room_code
        assert len(host_restart["room"]["players"]) == 2
        assert host_restart["room"]["gameState"]["phase"] == "ROLL"
        assert host_restart["room"]["gameState"]["diceValue"] is None

        # 9. Malformed JSON and invalid move_token payload return clean error acks
        ws_host.send_text("{bad json")
        while True:
            bad_json_ack = json.loads(ws_host.receive_text())
            if bad_json_ack.get("type") == "ack":
                break
        assert bad_json_ack["ok"] is False
        bad_token_ack = _ws_cmd(ws_host, "move_token", {"tokenIndex": "abc"}, "mv0")
        assert bad_token_ack["ok"] is False

    # 10. If host disconnects and only guest remains, guest is promoted to host (WIN_BY_DISCONNECT)
    # and cannot restart solo without 2 connected players
    with client.websocket_connect("/ws/host-2") as ws_h2, client.websocket_connect("/ws/guest-2") as ws_g2:
        c2 = _ws_cmd(ws_h2, "create_room", {"maxPlayers": 4}, "c2")
        code2 = c2["room"]["code"]
        _ws_cmd(ws_g2, "join_room", {"code": code2}, "j2")
        _ws_cmd(ws_h2, "start_game", {}, "s2b")
        ws_h2.close()
        solo_restart = _ws_cmd(ws_g2, "restart_game", {}, "solo1")
        assert solo_restart["ok"] is False
        assert "2 connected players" in solo_restart["error"].lower()


def test_room_rejects_a_fifth_player_before_the_game_starts():
    """Invite URLs join through join_room; the server must still enforce the four-player cap."""
    app = create_app()
    client = TestClient(app)

    with (
        client.websocket_connect("/ws/host-capacity") as host,
        client.websocket_connect("/ws/player-2") as player_2,
        client.websocket_connect("/ws/player-3") as player_3,
        client.websocket_connect("/ws/player-4") as player_4,
        client.websocket_connect("/ws/player-5") as player_5,
    ):
        created = _ws_cmd(host, "create_room", {"maxPlayers": 4}, "create-capacity")
        assert created["ok"] is True
        room_code = created["room"]["code"]

        for index, socket in enumerate((player_2, player_3, player_4), start=2):
            joined = _ws_cmd(socket, "join_room", {"code": room_code}, f"join-{index}")
            assert joined["ok"] is True

        full_room = _ws_cmd(player_5, "join_room", {"code": room_code}, "join-5")
        assert full_room["ok"] is False
        assert "full" in full_room["error"].lower()
