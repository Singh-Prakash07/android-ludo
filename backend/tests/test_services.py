from io import BytesIO
import wave

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.room_manager import RoomManager


@pytest.mark.parametrize("cue, duration", [
    ("tap", .19), ("roll", .37), ("move", .25), ("capture", .31), ("win", .55),
])
def test_sounds_are_cacheable_mono_wav(cue, duration):
    with TestClient(create_app()) as client:
        response = client.get(f"/api/sounds/{cue}.wav")
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/wav"
    assert "max-age" in response.headers["cache-control"]
    with wave.open(BytesIO(response.content), "rb") as clip:
        assert clip.getnchannels() == 1
        assert clip.getsampwidth() == 2
        assert clip.getnframes() / clip.getframerate() == pytest.approx(duration)
        assert any(clip.readframes(clip.getnframes()))


def test_unknown_sound_returns_404():
    with TestClient(create_app()) as client:
        assert client.get("/api/sounds/missing.wav").status_code == 404


def test_browser_sessions_get_distinct_ids_and_the_correct_turn(monkeypatch):
    monkeypatch.setattr("app.game_logic.random.randint", lambda low, high: 2)
    with (
        TestClient(create_app()) as client,
        client.websocket_connect("/ws") as host,
        client.websocket_connect("/ws") as guest,
    ):
        host_info, guest_info = host.receive_json(), guest.receive_json()
        assert host_info["type"] == guest_info["type"] == "connected"
        assert host_info["clientId"] != guest_info["clientId"]
        host.send_json({"action": "create_room"})
        lobby = host.receive_json()["room"]
        assert lobby["hostId"] == host_info["clientId"]
        assert not lobby["canStart"]
        assert host.receive_json()["type"] == "room_updated"

        guest.send_json({"action": "join_room", "payload": {"code": "ab!123"}})
        invalid = guest.receive_json()
        assert not invalid["ok"] and "six characters" in invalid["error"]
        guest.send_json({"action": "join_room", "payload": {"code": f' {lobby["code"].lower()} '}})
        assert guest.receive_json()["ok"]
        for ws in (host, guest):
            assert ws.receive_json()["room"]["canStart"]

        host.send_json({"action": "start_game"})
        assert host.receive_json()["ok"]
        for ws in (host, guest):
            room = ws.receive_json()["room"]
            assert room["gameState"]["turnClientId"] == host_info["clientId"]
            assert room["canRestart"] and not room["canStart"]

        guest.send_json({"action": "roll_dice"})
        assert not guest.receive_json()["ok"]
        host.send_json({"action": "roll_dice"})
        assert host.receive_json()["ok"]
        for ws in (host, guest):
            game = ws.receive_json()["room"]["gameState"]
            assert game["turnClientId"] == guest_info["clientId"]
            assert game["lastEvent"]["sound"] == "roll"
        guest.send_json({"action": "leave_room"})
        assert guest.receive_json()["ok"]
        final = host.receive_json()["room"]
        assert not final["canRestart"]
        assert final["gameState"]["turnClientId"] is None


def test_pass_and_play_and_bot_controls_match_server_permissions():
    manager = RoomManager()
    manager.start_local_game("device", "local", 2)
    passed = manager.handle_roll_dice("device", 1)["room"]["gameState"]
    assert passed["currentTurnIndex"] == 1
    assert passed["turnClientId"] == "device" and passed["needsSix"]
    opened = manager.handle_roll_dice("device", 6)["room"]["gameState"]
    assert not opened["needsSix"]
    assert opened["lastEvent"]["rollEvent"]["sound"] == "roll"
    assert opened["lastEvent"]["sound"] == "move"

    manager.start_local_game("device", "computer", 2)
    bot = manager.handle_roll_dice("device", 1)["room"]["gameState"]
    assert bot["turnClientId"] is None
    assert not manager.handle_roll_dice("device", 6)["ok"]
