# Ludo Arena

Play Ludo in your browser with 2 to 4 players. You can pass one phone around, play against the computer, or invite friends to join from their own devices.

**Keep the Python server running while you play.** It runs all three modes, including games on one device. Matches are kept in memory, so restarting the server ends any games in progress.

## Run the game

You'll need [Python 3.10 or newer](https://www.python.org/downloads/) and [Node.js LTS](https://nodejs.org/) with npm.

### 1. Build the game

Open a terminal in the project folder and run these commands.

```sh
cd frontend
npm ci
npm run build
cd ../backend
```

This puts the browser files in `frontend/dist` and leaves your terminal in `backend`.

### 2. Install the Python packages

Use the commands for your system in the same terminal.

**macOS or Linux**

```sh
python3 -m venv venv
venv/bin/python -m pip install -r requirements.txt
```

**Windows PowerShell**

```powershell
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 3. Start the game

Run the command for your system in `backend`. Next time you want to play, skip the setup and start here. If your terminal opens in the project folder, run `cd backend` first.

**macOS or Linux**

```sh
venv/bin/python -m uvicorn app.main:app
```

**Windows PowerShell**

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app
```

Open [localhost:8000](http://localhost:8000) to play. Press `Ctrl+C` to stop the server. If you're editing the code, follow [See changes as you work](#see-changes-as-you-work).

## Choose a game mode

Choose **Pass & Play** to take turns on one device or **vs Computer** to play against bots. Pick the total number of players, including yourself, and press **Start Game**.

### Play with friends on separate devices

Connect everyone to the same Wi-Fi network before you start.

1. Stop the server with `Ctrl+C` and start it again with `--host 0.0.0.0` at the end of the command.
2. Find the computer's local IP address in its Wi-Fi settings. If it's `192.168.1.25`, open `http://192.168.1.25:8000` on the host device.
3. Choose **Play with Friends** and tap **Share Invite Link**. You can also give friends the six-character room code. They can open the same address and choose **Join with Code**.
4. Once everyone has joined, the host can press **Start Game**.

Use the computer's Wi-Fi address when creating the room. An invite that starts with `localhost` points to the device that opens it.

## How to play

- Tap the glowing die to roll. If all four pieces are in the yard, a six brings one out automatically.
- If only one piece can move, it moves automatically. If all the pieces you can move are on the same square, one moves for you.
- When you have a choice, tap a glowing piece. For example, on a six you can bring out a new piece or move one already on the board.
- Land on another player's piece to send it back to the yard. Pieces on stars and starting squares are safe.
- Roll again after a six, a capture, or getting a piece home. If you roll two sixes in a row, your next roll can only be 1 to 5.
- You need an exact roll to reach the center. The first player to get all four pieces home wins.
- In games with three or four players, your place appears in your corner when you finish. The others keep playing until only one player is left, then everyone sees the final standings.

## Working on the game

Python handles the rules in [game_logic.py](backend/app/game_logic.py), chooses bot moves in [ai_logic.py](backend/app/ai_logic.py), and manages rooms and turns in [room_manager.py](backend/app/room_manager.py). It also calculates [board positions](backend/app/board_coords.py) and generates [sound effects](backend/app/sounds.py).

React draws the board, animates moves, and plays sounds. FastAPI gives each browser tab a player ID when it connects to `/ws`. The browser sends the player's actions over that connection, and the server sends back the updated board.

### See changes as you work

After the first setup, open two terminals in the project folder. If the server is already running on port 8000, stop it with `Ctrl+C` first.

**Terminal 1 — Python backend**

**macOS or Linux**

```sh
cd backend
venv/bin/python -m uvicorn app.main:app --reload
```

**Windows PowerShell**

```powershell
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

**Terminal 2 — React frontend**

```sh
cd frontend
npm run dev
```

Keep both terminals running and open [localhost:5173](http://localhost:5173). Vite shows your frontend changes as you save. Saving a Python file restarts the backend and ends any games in progress.

To see your frontend changes on [localhost:8000](http://localhost:8000), run `npm run build` again in `frontend`.

### Run the tests

| What to test | Folder | Command |
| --- | --- | --- |
| Game rules, bots, and rooms on macOS or Linux | `backend` | `venv/bin/python -m pytest` |
| Game rules, bots, and rooms on Windows | `backend` | `.\venv\Scripts\python.exe -m pytest` |
| Board animations and browser services | `frontend` | `npm test` |

### If the game won't open

Check [localhost:8000/health](http://localhost:8000/health) on the computer running the server. If it shows `"ok":true` but the home page is missing, build the frontend and restart FastAPI. If you're using a different server, enter its address under **Settings → Game server**.
