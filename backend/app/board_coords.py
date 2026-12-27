from .constants import (
    FINISH_PROGRESS,
    LAST_MAIN_TRACK_PROGRESS,
    MAIN_TRACK_LENGTH,
    YARD_PROGRESS,
    get_active_corner_colors,
)
from .sounds import EVENT_SOUNDS

GRID_SIZE = 15

OUTER_TRACK_CELLS = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7],
    [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14],
    [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7],
    [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0],
]

START_TRACK_INDICES = {
    "red": 0,
    "green": 13,
    "yellow": 26,
    "blue": 39,
}

STAR_TRACK_INDICES = {8, 21, 34, 47}

SAFE_TRACK_INDICES = STAR_TRACK_INDICES.union(START_TRACK_INDICES.values())

HOME_STRETCH_CELLS = {
    "red": [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    "green": [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    "yellow": [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    "blue": [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
}

YARD_BASE_COORDS = {
    "red": [(2, 2), (4, 2), (2, 4), (4, 4)],
    "green": [(11, 2), (13, 2), (11, 4), (13, 4)],
    "yellow": [(11, 11), (13, 11), (11, 13), (13, 13)],
    "blue": [(2, 11), (4, 11), (2, 13), (4, 13)],
}

GOAL_TOKEN_COORDS = {
    "red": [(6.38, 7.05), (6.38, 7.95), (6.82, 7.3), (6.82, 7.7)],
    "green": [(7.05, 6.38), (7.95, 6.38), (7.3, 6.82), (7.7, 6.82)],
    "yellow": [(8.62, 7.05), (8.62, 7.95), (8.18, 7.3), (8.18, 7.7)],
    "blue": [(7.05, 8.62), (7.95, 8.62), (7.3, 8.18), (7.7, 8.18)],
}

BOARD_LAYOUT = {
    "gridSize": GRID_SIZE,
    "yardProgress": YARD_PROGRESS,
    "finishProgress": FINISH_PROGRESS,
    "colorsByCount": {count: get_active_corner_colors(count) for count in (2, 3, 4)},
    "track": OUTER_TRACK_CELLS,
    "starts": {index: color for color, index in START_TRACK_INDICES.items()},
    "stars": sorted(STAR_TRACK_INDICES),
    "homeStretch": HOME_STRETCH_CELLS,
    "yards": YARD_BASE_COORDS,
}


def get_track_index(color: str, progress: int) -> int | None:
    if progress < 0 or progress > LAST_MAIN_TRACK_PROGRESS:
        return None
    offset = START_TRACK_INDICES[color]
    return (offset + progress) % MAIN_TRACK_LENGTH


def get_token_coord(color: str, token_index: int, progress: int) -> dict:
    if progress == YARD_PROGRESS:
        x, y = YARD_BASE_COORDS[color][token_index]
    elif progress == FINISH_PROGRESS:
        x, y = GOAL_TOKEN_COORDS[color][token_index]
    else:
        track_index = get_track_index(color, progress)
        if track_index is None:
            row, col = HOME_STRETCH_CELLS[color][progress - LAST_MAIN_TRACK_PROGRESS - 1]
        else:
            row, col = OUTER_TRACK_CELLS[track_index]
        x, y = col + 0.5, row + 0.5
    return {"x": x, "y": y}


def game_view(state: dict) -> dict:
    """Prepare board positions, motion and sound cues without changing the game."""
    players = [
        {
            **player,
            "tokenCoords": [
                get_token_coord(player["color"], index, progress)
                for index, progress in enumerate(player["tokens"])
            ],
        }
        for player in state["players"]
    ]
    event = dict(state["lastEvent"])
    event["sound"] = EVENT_SOUNDS.get(event["type"])
    if event.get("autoMove"):
        event["rollEvent"] = {
            "type": "ROLL",
            "color": event["color"],
            "diceValue": event["diceValue"],
            "maxRoll": event["maxRoll"],
            "sound": EVENT_SOUNDS["ROLL"],
        }
    if "tokenIndex" in event:
        event["path"] = [
            get_token_coord(event["color"], event["tokenIndex"], progress)
            for progress in range(event["fromProgress"], event["toProgress"] + 1)
        ]
        event["capturedTokens"] = [
            {**piece, "origin": get_token_coord(piece["color"], piece["tokenIndex"], piece["fromProgress"])}
            for piece in event["capturedTokens"]
        ]
    current = players[state["currentTurnIndex"]]
    return {
        **state,
        "players": players,
        "lastEvent": event,
        "needsSix": all(progress == YARD_PROGRESS for progress in current["tokens"]),
    }
