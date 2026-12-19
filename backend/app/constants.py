PLAYER_COLORS = ["red", "green", "yellow", "blue"]

TOKENS_PER_PLAYER = 4
YARD_PROGRESS = -1
FINISH_PROGRESS = 56
MAIN_TRACK_LENGTH = 52
LAST_MAIN_TRACK_PROGRESS = 50


def get_active_corner_colors(player_count: int) -> list[str]:
    """
    Maps 2, 3, or 4 players onto the unified 4-corner Ludo board.
    For 2 players, places them on opposite diagonal corners (Red top-left & Yellow bottom-right).
    """
    if player_count == 2:
        return ["red", "yellow"]
    if player_count == 3:
        return ["red", "green", "yellow"]
    if player_count == 4:
        return ["red", "green", "yellow", "blue"]
    raise ValueError(f"Unsupported player count: {player_count}. Expected 2, 3, or 4.")
