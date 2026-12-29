from copy import deepcopy
import random
from .board_coords import SAFE_TRACK_INDICES, get_track_index
from .constants import (
    FINISH_PROGRESS,
    LAST_MAIN_TRACK_PROGRESS,
    TOKENS_PER_PLAYER,
    YARD_PROGRESS,
    get_active_corner_colors,
)


def _fresh_tokens() -> list[int]:
    return [YARD_PROGRESS for _ in range(TOKENS_PER_PLAYER)]


def create_initial_game_state(players_input: list[dict]) -> dict:
    if len(players_input) < 2 or len(players_input) > 4:
        raise ValueError("A Ludo game requires 2, 3, or 4 players.")

    active_colors = get_active_corner_colors(len(players_input))
    players = []
    for idx, p in enumerate(players_input):
        players.append({
            "id": p["id"],
            "name": p["name"],
            "isAI": bool(p.get("isAI", False)),
            "isHost": bool(p.get("isHost", False)),
            "disconnected": bool(p.get("disconnected", False)),
            "color": active_colors[idx],
            "tokens": _fresh_tokens(),
            "finishedCount": 0,
            "rank": None,
        })

    first_connected = next((i for i, p in enumerate(players) if not p["disconnected"]), 0)

    return {
        "activeColors": active_colors,
        "players": players,
        "currentTurnIndex": first_connected,
        "phase": "ROLL",
        "diceValue": None,
        "validMoves": [],
        "consecutiveSixes": 0,
        "winnerColor": None,
        "rankings": [],
        "turnId": 1,
        "statusMessage": f"{players[first_connected]['name']}'s turn to roll",
        "lastEvent": {
            "type": "START",
            "color": players[first_connected]["color"],
        },
    }


def restart_game_state(prev_state: dict) -> dict:
    fresh_players = []
    for p in prev_state["players"]:
        fresh_players.append({
            **p,
            "tokens": _fresh_tokens(),
            "finishedCount": 0,
            "rank": None,
        })

    first_connected = next((i for i, p in enumerate(fresh_players) if not p["disconnected"]), 0)

    return {
        **prev_state,
        "players": fresh_players,
        "currentTurnIndex": first_connected,
        "phase": "ROLL",
        "diceValue": None,
        "validMoves": [],
        "consecutiveSixes": 0,
        "winnerColor": None,
        "rankings": [],
        "turnId": prev_state.get("turnId", 0) + 1,
        "statusMessage": f"Game restarted! {fresh_players[first_connected]['name']}'s turn",
        "lastEvent": {
            "type": "RESTART",
            "color": fresh_players[first_connected]["color"],
        },
    }


def _still_playing(player: dict) -> bool:
    return not player["disconnected"] and player["finishedCount"] < TOKENS_PER_PLAYER


def _next_turn_index(players: list[dict], from_index: int) -> int:
    total = len(players)
    for offset in range(1, total + 1):
        candidate = (from_index + offset) % total
        if _still_playing(players[candidate]):
            return candidate
    return from_index


def get_valid_token_indices(player: dict, dice_value: int | None) -> list[int]:
    if not player or dice_value is None:
        return []
    valid = []
    for idx, progress in enumerate(player["tokens"]):
        if progress == YARD_PROGRESS:
            if dice_value == 6:
                valid.append(idx)
        elif progress < FINISH_PROGRESS and progress + dice_value <= FINISH_PROGRESS:
            valid.append(idx)
    return valid


def compute_rankings(players: list[dict], *, final: bool) -> list[dict]:
    # A place earned by finishing is permanent, even if that player leaves.
    ordered = sorted((p for p in players if p["rank"] is not None), key=lambda p: p["rank"])
    if final:
        ordered.extend(p for p in players if _still_playing(p))
        ordered.extend(sorted(
            (p for p in players if p["disconnected"] and p["rank"] is None),
            key=lambda p: (p["finishedCount"], sum(p["tokens"])),
            reverse=True,
        ))
    return [
        {
            "rank": idx + 1,
            "id": p["id"],
            "name": p["name"],
            "color": p["color"],
            "isAI": p["isAI"],
            "finishedCount": p["finishedCount"],
            "disconnected": p["disconnected"],
        }
        for idx, p in enumerate(ordered)
    ]


def roll_dice(state: dict, forced_roll: int | None = None) -> dict:
    if state["phase"] != "ROLL":
        return state

    players = deepcopy(state["players"])
    current_idx = state["currentTurnIndex"]
    current_player = players[current_idx]
    max_roll = 5 if state["consecutiveSixes"] >= 2 else 6
    if forced_roll is not None and 1 <= forced_roll <= max_roll:
        dice_value = forced_roll
    else:
        dice_value = random.randint(1, max_roll)
    roll_details = {"color": current_player["color"], "diceValue": dice_value, "maxRoll": max_roll}
    valid_moves = get_valid_token_indices(current_player, dice_value)

    if not valid_moves:
        next_idx = _next_turn_index(players, current_idx)
        return {
            **state,
            "players": players,
            "diceValue": dice_value,
            "validMoves": [],
            "consecutiveSixes": 0,
            "currentTurnIndex": next_idx,
            "phase": "ROLL",
            "turnId": state["turnId"] + 1,
            "statusMessage": (
                f"{current_player['name']} rolled {dice_value} (no valid moves). "
                f"{players[next_idx]['name']}'s turn"
            ),
            "lastEvent": {"type": "NO_MOVES", **roll_details},
        }

    rolled = {
        **state,
        "players": players,
        "diceValue": dice_value,
        "validMoves": valid_moves,
        "phase": "MOVE",
        "turnId": state["turnId"] + 1,
        "statusMessage": f"{current_player['name']} rolled {dice_value}! Pick a glowing token",
        "lastEvent": {"type": "ROLL", **roll_details, "validMoves": valid_moves},
    }

    # Tokens on the same square (including the yard) are interchangeable.
    if len({current_player["tokens"][i] for i in valid_moves}) == 1:
        moved = move_token(rolled, valid_moves[0])
        moved["lastEvent"]["autoMove"] = True
        moved["lastEvent"]["maxRoll"] = max_roll
        return moved
    return rolled


def move_token(state: dict, token_index: int) -> dict:
    if state["phase"] != "MOVE" or token_index not in state["validMoves"]:
        return state

    players = deepcopy(state["players"])
    current_idx = state["currentTurnIndex"]
    current_player = players[current_idx]
    dice_value = state["diceValue"]
    from_progress = current_player["tokens"][token_index]
    to_progress = 0 if from_progress == YARD_PROGRESS else from_progress + dice_value

    current_player["tokens"][token_index] = to_progress
    if to_progress == FINISH_PROGRESS:
        current_player["finishedCount"] = sum(
            1 for t in current_player["tokens"] if t == FINISH_PROGRESS
        )

    captured_tokens = []
    if 0 <= to_progress <= LAST_MAIN_TRACK_PROGRESS:
        landed_track = get_track_index(current_player["color"], to_progress)
        if landed_track not in SAFE_TRACK_INDICES:
            for p_idx, opp in enumerate(players):
                if p_idx == current_idx:
                    continue
                for t_idx, opp_prog in enumerate(opp["tokens"]):
                    if 0 <= opp_prog <= LAST_MAIN_TRACK_PROGRESS:
                        opp_track = get_track_index(opp["color"], opp_prog)
                        if opp_track == landed_track:
                            captured_tokens.append({
                                "color": opp["color"],
                                "playerId": opp["id"],
                                "tokenIndex": t_idx,
                                "fromProgress": opp_prog,
                                "trackIndex": opp_track,
                            })
                            opp["tokens"][t_idx] = YARD_PROGRESS

    if current_player["finishedCount"] == TOKENS_PER_PLAYER:
        current_player["rank"] = len(state["rankings"]) + 1
        game_over = sum(_still_playing(p) for p in players) <= 1
        rankings = compute_rankings(players, final=game_over)
        next_idx = _next_turn_index(players, current_idx)
        return {
            **state,
            "players": players,
            "phase": "GAME_OVER" if game_over else "ROLL",
            "currentTurnIndex": next_idx,
            "validMoves": [],
            "consecutiveSixes": 0,
            "winnerColor": rankings[0]["color"],
            "rankings": rankings,
            "turnId": state["turnId"] + 1,
            "statusMessage": (
                f"{rankings[0]['name']} wins the game!" if game_over
                else f"{current_player['name']} finished! {players[next_idx]['name']}'s turn to roll"
            ),
            "lastEvent": {
                "type": "WIN" if game_over else "FINISH",
                "color": current_player["color"],
                "rank": current_player["rank"],
                "tokenIndex": token_index,
                "fromProgress": from_progress,
                "toProgress": to_progress,
                "diceValue": dice_value,
                "capturedTokens": captured_tokens,
            },
        }

    entered_goal = to_progress == FINISH_PROGRESS
    bonus_turn = dice_value == 6 or len(captured_tokens) > 0 or entered_goal

    if bonus_turn:
        next_idx = current_idx
        next_sixes = state["consecutiveSixes"] + 1 if dice_value == 6 else 0
        reason = (
            "Capture bonus!"
            if captured_tokens
            else ("Home goal bonus!" if entered_goal else "Rolled a 6!")
        )
        status_message = f"{reason} {current_player['name']} rolls again"
    else:
        next_idx = _next_turn_index(players, current_idx)
        next_sixes = 0
        status_message = f"{players[next_idx]['name']}'s turn to roll"

    return {
        **state,
        "players": players,
        "currentTurnIndex": next_idx,
        "phase": "ROLL",
        "validMoves": [],
        "consecutiveSixes": next_sixes,
        "turnId": state["turnId"] + 1,
        "statusMessage": status_message,
        "lastEvent": {
            "type": "CAPTURE" if captured_tokens else "MOVE",
            "color": current_player["color"],
            "tokenIndex": token_index,
            "fromProgress": from_progress,
            "toProgress": to_progress,
            "diceValue": dice_value,
            "capturedTokens": captured_tokens,
            "bonusTurn": bonus_turn,
        },
    }


def mark_player_disconnected(state: dict, player_id: str) -> dict:
    players = deepcopy(state["players"])
    idx = next((i for i, p in enumerate(players) if p["id"] == player_id), -1)
    if idx == -1:
        return state

    players[idx]["disconnected"] = True
    if state["phase"] == "GAME_OVER" or players[idx]["rank"] is not None:
        return {
            **state,
            "players": players,
            "rankings": [
                {**entry, "disconnected": True} if entry["id"] == player_id else entry
                for entry in state["rankings"]
            ],
        }

    remaining = [i for i, p in enumerate(players) if _still_playing(p)]
    if len(remaining) == 1:
        rankings = compute_rankings(players, final=True)
        return {
            **state,
            "players": players,
            "phase": "GAME_OVER",
            "currentTurnIndex": remaining[0],
            "validMoves": [],
            "consecutiveSixes": 0,
            "winnerColor": rankings[0]["color"],
            "rankings": rankings,
            "turnId": state["turnId"] + 1,
            "statusMessage": f"{players[idx]['name']} left. {rankings[0]['name']} wins!",
            "lastEvent": {
                "type": "WIN_BY_DISCONNECT",
                "color": rankings[0]["color"],
            },
        }

    if idx == state["currentTurnIndex"]:
        next_idx = _next_turn_index(players, idx)
        return {
            **state,
            "players": players,
            "currentTurnIndex": next_idx,
            "phase": "ROLL",
            "validMoves": [],
            "consecutiveSixes": 0,
            "turnId": state["turnId"] + 1,
            "statusMessage": f"{players[idx]['name']} disconnected. {players[next_idx]['name']}'s turn",
            "lastEvent": {
                "type": "PLAYER_DISCONNECTED",
                "disconnectedId": player_id,
                "color": players[idx]["color"],
            },
        }

    return {
        **state,
        "players": players,
        "statusMessage": f"{players[idx]['name']} disconnected",
    }
