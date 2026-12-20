"""Choose between legal moves for a computer player."""

from .board_coords import SAFE_TRACK_INDICES, get_track_index
from .constants import FINISH_PROGRESS, LAST_MAIN_TRACK_PROGRESS, MAIN_TRACK_LENGTH, YARD_PROGRESS


def choose_ai_move(state: dict) -> int | None:
    valid = state["validMoves"]
    if not valid:
        return None

    current = state["currentTurnIndex"]
    player = state["players"][current]
    opponents = [
        get_track_index(other["color"], progress)
        for index, other in enumerate(state["players"])
        if index != current
        for progress in other["tokens"]
        if 0 <= progress <= LAST_MAIN_TRACK_PROGRESS
    ]

    def threatened(square: int) -> bool:
        return any(1 <= (square - other) % MAIN_TRACK_LENGTH <= 6 for other in opponents)

    def score(index: int) -> float:
        start = player["tokens"][index]
        end = 0 if start == YARD_PROGRESS else start + state["diceValue"]
        value = 0
        if end == FINISH_PROGRESS:
            value += 110
        if start == YARD_PROGRESS:
            value += 75
        if start <= LAST_MAIN_TRACK_PROGRESS < end < FINISH_PROGRESS:
            value += 40

        target = get_track_index(player["color"], end)
        if target in SAFE_TRACK_INDICES:
            value += 45
        elif target is not None:
            value += 130 * opponents.count(target)
            if threatened(target):
                value -= 20

        origin = get_track_index(player["color"], start)
        if origin in SAFE_TRACK_INDICES:
            value -= 10
        elif origin is not None and threatened(origin):
            value += 35
        return value + end * 0.4

    return max(valid, key=score)
