# Ludo Arena — Python FastAPI + React.js

A cross-platform 2D animated Ludo web & mobile-browser game built with **Python FastAPI** (REST + WebSockets) for real-time multiplayer rooms and **React.js (Vite)** with SVG + CSS 2D animations for gameplay.

---

## Features

- **Unified 15×15 2D Board & Dynamic Corner Scaling**:
  - Supports **2, 3, or 4 players** on a single board.
  - **2 Players** automatically activate opposite diagonal corners (**Red** top-left & **Yellow** bottom-right).
  - **3 Players** activate **Red, Green, Yellow**; **4 Players** activate all 4 corners.
- **Two Modes**:
  - **Play with Computer**: Local AI opponents (`Bot 1`, `Bot 2`, `Bot 3`) with heuristic capture/safety scoring.
  - **Play with Friends**: Live room codes via FastAPI WebSockets, **Join with Code + Submit**, automatic `Player 1`–`Player 4` naming, Host-only **Start Game** (enabled at `> 1` player), and disconnect/host-promotion handling.
- **Standard Ludo Rules & 2D Animations**:
  - Roll `6` to unlock tokens, 3 consecutive `6`s turn pass, star safe squares, capture opponent tokens (with 2D knockback animation back to yard), bonus turn on `6` / capture / finishing a token, tile-by-tile hopping animation, and exact roll into the home triangle.
  - Animated 2D confetti win celebration, final rankings, and **Host-only "Restart Game"** inside the **exact same room/session** without disconnecting anyone or changing the room code.

---

## Project Structure

```text
ludo/
├── README.md
├── .gitignore
├── backend/
│   ├── venv/                     # Python virtual environment (pre-created locally)
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py               # FastAPI app + WS /ws/{client_id} + /health
│   │   ├── room_manager.py       # Room codes, host guards, disconnects
│   │   ├── game_logic.py         # Ludo rules, captures, rankings, restart
│   │   ├── board_coords.py       # 52-tile track & safe indices
│   │   └── constants.py          # Dynamic 2/3/4 corner color mapping
│   └── tests/
│       └── test_ludo_backend.py  # FastAPI + WebSocket + engine pytest suite
└── frontend/
    ├── package.json
    ├── vite.config.js            # Vite dev server (port 5173, host: true)
    ├── index.html
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── styles.css            # 2D hop, knockback, dice & confetti animations
    │   ├── context/GameContext.jsx
    │   ├── services/wsClient.js  # Auto-detects localhost or PC LAN IP for WS
    │   ├── engine/               # Local computer mode rules, coords & AI
    │   └── components/
    │       ├── HomeScreen.jsx    # Play with Computer + Create/Join with Code
    │       ├── LobbyScreen.jsx   # Room code, live players, Host Start
    │       ├── GameScreen.jsx    # HUD, board, dice, win overlay
    │       ├── LudoBoard.jsx     # 15x15 SVG board + animated tokens
    │       ├── AnimatedDice.jsx
    │       └── WinCelebrationOverlay.jsx
    └── tests/
        └── engine.test.js
```

---

## 1. Software You Need to Install

Before running on a new PC, install the following tools:

| Software | Minimum Version | Purpose | Download / Install |
| --- | --- | --- | --- |
| **Python** | 3.10+ (tested on 3.15) | Runs FastAPI backend & `venv` | https://www.python.org/downloads/ |
| **Node.js & npm** | Node 18+ (tested on Node 24) | Runs React.js / Vite frontend | https://nodejs.org/ |
| **Git** | Any recent version | Clone / manage repository | https://git-scm.com/downloads |
| **Modern Browser** | Chrome / Safari / Edge / Firefox | Run the React UI on PC & phones | Pre-installed on OS |

### Quick Install Commands by OS

- **macOS (Homebrew)**:
  ```bash
  brew install python node git
  ```
- **Windows (winget in PowerShell)**:
  ```powershell
  winget install Python.Python.3.12
  winget install OpenJS.NodeJS.LTS
  winget install Git.Git
  ```
  *(During Windows Python installation, check **"Add Python to PATH"**.)*
- **Ubuntu / Debian Linux**:
  ```bash
  sudo apt update
  sudo apt install -y python3 python3-venv python3-pip nodejs npm git
  ```

---

## 2. Running Locally on PC (macOS, Linux, Windows)

> **Note:** On this machine, `backend/venv` and `frontend/node_modules` are **already created and installed**. If you copy this project to a brand-new PC, run the setup commands first; otherwise jump straight to activating and starting the servers.

### Step A — Start the Python FastAPI Backend (`Port 8000`)

#### macOS / Linux (zsh / bash)
```bash
cd backend

# (Only needed on a fresh PC) Create & install into virtual environment:
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# If backend/venv already exists, just activate and start:
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Windows (PowerShell)
```powershell
cd backend

# (Only needed on a fresh PC) Create & install into virtual environment:
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Start the FastAPI server:
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
*(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use Command Prompt: `venv\Scripts\activate.bat`.)*

Verify the backend is running by opening `http://localhost:8000/health` in your browser — you should see:
```json
{"ok":true,"service":"ludo-fastapi-backend"}
```

---

### Step B — Start the React.js Frontend (`Port 5173`)

Open a **second terminal** in the project root:

```bash
cd frontend

# (Only needed on a fresh PC) Install npm dependencies:
npm install

# Start Vite dev server (listens on localhost AND your local Wi-Fi network):
npm run dev
```

Open **`http://localhost:5173`** in your PC browser:
- Click **Start Computer Match** to play offline immediately against AI bots.
- Open **two browser tabs** at `http://localhost:5173` to test **Play with Friends**:
  1. Tab 1 → **Create Friend Room** (becomes `Player 1` / Host, shows 6-character code).
  2. Tab 2 → Type the code into **Join with Code** → click **Submit** (becomes `Player 2`).
  3. Tab 1 (Host) → click **Start Game** (activates opposite diagonal corners for 2 players).

---

## 3. Running & Playing on Both Mobile OS (Android & iOS Phones)

Because the React frontend runs with `host: true` (`vite.config.js`) and the WebSocket client automatically uses the page's hostname (`ws://<HOST>:8000`), **any Android phone, iPhone/iPad, and PC on the same Wi-Fi network can play together in real time** with no extra app store install required.

### Step 1 — Find Your PC's Local Wi-Fi IP Address
- **macOS**:
  ```bash
  ipconfig getifaddr en0
  ```
  *(Example output: `192.168.1.25`)*
- **Windows**:
  ```powershell
  ipconfig
  ```
  Look for **IPv4 Address** under your Wi-Fi adapter (e.g., `192.168.1.25`).
- **Linux**:
  ```bash
  hostname -I
  ```

### Step 2 — Ensure Both Servers Listen on `0.0.0.0`
1. **Backend** (already uses `--host 0.0.0.0`):
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```
2. **Frontend** (`frontend/vite.config.js` already sets `host: true`):
   ```bash
   npm run dev
   ```

### Step 3 — Allow Ports `5173` and `8000` in Your Firewall (If Prompted)
- **macOS**: If macOS asks *"Do you want the application Python / node to accept incoming network connections?"*, click **Allow** (or check *System Settings → Network → Firewall*).
- **Windows**: Allow Python and Node.js on **Private networks** when Windows Defender Firewall prompts, or allow TCP ports `5173` and `8000`.

### Step 4 — Open on Android & iPhone
Make sure your **PC, Android phone, and iPhone** are connected to the **same Wi-Fi network**:

- **Android Phone (Chrome / Edge / Firefox)**:
  1. Open Chrome and navigate to:
     ```text
     http://<YOUR_PC_IP>:5173
     ```
     *(e.g., `http://192.168.1.25:5173`)*
  2. *(Optional)* Tap Chrome menu (`⋮`) → **Add to Home screen** to launch it full-screen like a native app.

- **iOS Phone / iPad (Safari)**:
  1. Open Safari and navigate to:
     ```text
     http://<YOUR_PC_IP>:5173
     ```
     *(e.g., `http://192.168.1.25:5173`)*
  2. *(Optional)* Tap the **Share** button → **Add to Home Screen** to launch it like an app.

- **Cross-Device Multiplayer Test**:
  - Create a room on your **PC** (or iPhone), then enter the room code in **Join with Code → Submit** on your **Android phone** and **iPhone**!
  - If your phone connects over a custom domain/tunnel or different backend host, tap **FastAPI Backend Settings** at the bottom of the Home Screen to enter `http://<YOUR_BACKEND_HOST>:8000`.

### Optional: Native `.apk` / `.ipa` Packaging (Android Studio / Xcode)
If you later want to bundle `frontend/dist` as standalone installable Android/iOS store binaries:
- Install **Android Studio** (for Android SDK) on Windows/macOS/Linux, and **Xcode** (for iOS SDK) on macOS.
- Build the static bundle (`cd frontend && npm run build`) and wrap `frontend/dist` with [Capacitor](https://capacitorjs.com/) (`npx cap init`, `npx cap add android`, `npx cap add ios`, `npx cap sync`), pointing **FastAPI Backend Settings** (or `VITE_BACKEND_URL`) to your deployed FastAPI server URL.

---

## 4. Running Automated Tests & Production Build

### Backend Tests (`pytest`)
```bash
cd backend
source venv/bin/activate     # Windows: .\venv\Scripts\Activate.ps1
pytest -v
```

### Frontend Tests & Production Build
```bash
cd frontend
npm test
npm run build
```

---

## 5. Troubleshooting

- **Phone cannot open `http://<YOUR_PC_IP>:5173`**:
  - Confirm PC and phone are on the exact same Wi-Fi (not Guest Wi-Fi with client isolation).
  - Confirm firewall allows incoming connections on ports `5173` and `8000`.
- **"Cannot connect to FastAPI server" in Friends mode**:
  - Make sure Terminal 1 (`uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`) is running and `http://localhost:8000/health` responds with `{"ok":true}`.
- **Port `8000` or `5173` already in use**:
  - Stop any existing process on that port, or start uvicorn on another port (e.g., `--port 8001`) and update **FastAPI Backend Settings** in the app UI to `http://localhost:8001`.

