# Ludo Arena — Play Ludo Online or vs Computer

A modern, 2D animated Ludo game you can play on your **PC, Android phone, or iPhone** right in the browser.  
It uses **React 19 + Vite 6** for smooth 2D board animations and **Python + FastAPI + WebSockets** for instant multiplayer rooms.

---

## Tech Stack Used

| Part | Technology | What It Does |
| --- | --- | --- |
| **Frontend** | React 19 + Vite 6 | Fast UI, Home/Lobby/Game screens, Computer AI mode |
| **2D Graphics** | SVG + CSS Keyframe Animations | Crisp 15×15 board, tile-by-tile token hopping, dice spin, capture knockback, confetti win screen |
| **Backend** | Python 3 + FastAPI (`0.168`) + Uvicorn (`0.57`) | Room creation, room codes, turn checks, and live WebSocket sync (`websockets`) |
| **Testing** | Pytest (`9.2`) + Node Test Runner | Automated tests for Ludo rules, board coordinates, AI, and WebSocket rooms |

---

## What This Game Can Do

- **Play with Computer**: Pick **2, 3, or 4 players** and play immediately against smart AI bots (`Bot 1`, `Bot 2`, `Bot 3`).
- **Play with Friends (Live Rooms)**:
  - Host clicks **Create Friend Room** and gets a 6-character code.
  - Friends type the code into **Join with Code** and click **Submit**.
  - Players are named automatically (`Player 1`, `Player 2`, `Player 3`, `Player 4`) — no sign-up needed.
  - Host clicks **Start Game** as soon as 2 or more players join.
- **Smart Single Board**:
  - **2 Players** automatically sit on opposite diagonal corners (**Red** and **Yellow**).
  - **3 Players** activate **Red, Green, Yellow**; **4 Players** activate all 4 corners.
- **Classic Ludo Rules**:
  - Roll a **6** to bring a token out of home.
  - Star tiles are **safe** (no captures).
  - Land on an opponent's token to knock it back to their home yard and earn a **bonus roll**.
  - Roll **6** or reach the center triangle for a **bonus roll** (rolling three **6**s in a row passes the turn).
- **Win Celebration & Same-Room Restart**:
  - Confetti, trophy banner, and final rankings (`#1`–`#4`).
  - Only the **Host** sees **Restart Game**, which resets the board for the **exact same players in the same room** without changing the room code.

---

## Folder Guide

```text
ludo/
├── README.md
├── backend/                  # Python FastAPI multiplayer server
│   ├── venv/                 # Python virtual environment (ready to use)
│   ├── requirements.txt      # FastAPI, Uvicorn, WebSockets, Pytest, HTTPX
│   ├── app/
│   │   ├── main.py           # FastAPI server + WebSocket endpoint (/ws/{client_id})
│   │   ├── room_manager.py   # Room codes, host controls, disconnect handling
│   │   ├── game_logic.py     # Official Ludo rules, captures, win & restart
│   │   ├── board_coords.py   # 52-tile board path & safe squares
│   │   └── constants.py      # 2/3/4 player corner mapping
│   └── tests/
│       └── test_ludo_backend.py
└── frontend/                 # React.js + Vite web app
    ├── package.json
    ├── vite.config.js        # Runs on port 5173 and allows Wi-Fi phone access
    ├── src/
    │   ├── context/GameContext.jsx
    │   ├── services/wsClient.js
    │   ├── engine/           # Local Computer AI & game rules
    │   └── components/       # HomeScreen, LobbyScreen, GameScreen, LudoBoard, Dice, WinOverlay
    └── tests/
        └── engine.test.js
```

---

## 1. Software You Need to Install (One-Time Setup)

If you are setting this up on a new computer, install these free tools:

1. **Python (3.10 or newer)** — https://www.python.org/downloads/
2. **Node.js LTS (18 or newer, includes `npm`)** — https://nodejs.org/
3. **Git** *(optional, for cloning)* — https://git-scm.com/downloads
4. **A Web Browser** (Chrome, Safari, Edge, or Firefox)

### Quick Install Commands

- **macOS (using Homebrew)**:
  ```bash
  brew install python node git
  ```
- **Windows (PowerShell)**:
  ```powershell
  winget install Python.Python.3.12
  winget install OpenJS.NodeJS.LTS
  winget install Git.Git
  ```
  *(Important on Windows: tick **"Add Python to PATH"** if using the Python installer.)*
- **Ubuntu / Debian Linux**:
  ```bash
  sudo apt update
  sudo apt install -y python3 python3-venv python3-pip nodejs npm git
  ```

---

## 2. How to Run Locally on Your PC

> **Good to know:** On this machine, `backend/venv` and `frontend/node_modules` are **already set up**. If you move this folder to another PC, run the "First time only" commands below first.

### Step 1: Start the Python FastAPI Backend (`Port 8000`)

#### On macOS / Linux
```bash
cd backend

# First time only on a new PC:
# python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt

# Activate the virtual environment and start FastAPI:
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### On Windows (PowerShell)
```powershell
cd backend

# First time only on a new PC:
# python -m venv venv
# .\venv\Scripts\Activate.ps1
# pip install -r requirements.txt

# Activate the virtual environment and start FastAPI:
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
*(If PowerShell blocks activation, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use Command Prompt: `venv\Scripts\activate.bat`.)*

Check it works by opening `http://localhost:8000/health` — you should see `{"ok":true,"service":"ludo-fastapi-backend"}`.

---

### Step 2: Start the React.js Frontend (`Port 5173`)

Open a **second terminal** in the `ludo` folder:

```bash
cd frontend

# First time only on a new PC:
# npm install

# Start the React app:
npm run dev
```

Now open **`http://localhost:5173`** in your browser!

- **To play vs Bots**: Pick `2`, `3`, or `4` players and click **Start Computer Match**.
- **To test multiplayer on one PC**: Open `http://localhost:5173` in **two browser tabs**. Click **Create Friend Room** in Tab 1, copy the code into **Join with Code → Submit** in Tab 2, and click **Start Game** in Tab 1.

---

## 3. How to Play on Android & iPhone (Same Wi‑Fi)

You don't need to install anything from the Play Store or App Store. Any **Android phone**, **iPhone/iPad**, and **PC** on the same Wi‑Fi can play together in the same room!

### Step 1: Find Your PC's Wi‑Fi IP Address
- **macOS**: run `ipconfig getifaddr en0` *(example: `192.168.1.25`)*
- **Windows**: run `ipconfig` and copy the **IPv4 Address** under Wi‑Fi
- **Linux**: run `hostname -I`

### Step 2: Allow Incoming Connections (If Asked)
If your Mac or Windows Firewall asks to allow `python` or `node` network access, click **Allow** (ports `8000` and `5173`).

### Step 3: Open on Your Phones
Make sure your **PC, Android phone, and iPhone** are on the **same Wi‑Fi**:

- **Android (Chrome)**: Open `http://<YOUR_PC_IP>:5173` *(example: `http://192.168.1.25:5173`)*
  - *Tip*: Tap `⋮` → **Add to Home screen** to use it like an app.
- **iPhone / iPad (Safari)**: Open `http://<YOUR_PC_IP>:5173`
  - *Tip*: Tap **Share** → **Add to Home Screen** to launch it full-screen.

The frontend automatically connects to `ws://<YOUR_PC_IP>:8000`. If you ever use a custom backend address, tap **FastAPI Backend Settings** at the bottom of the Home Screen and type it in (even `192.168.1.25:8000` works automatically).

---

## 4. Run Automated Tests & Build

```bash
# Backend tests (FastAPI, WebSockets, Ludo rules)
cd backend
source venv/bin/activate     # Windows: .\venv\Scripts\Activate.ps1
pytest -v

# Frontend tests & production build
cd frontend
npm test
npm run build
```

---

## 5. Common Fixes

- **Phone says "Site can't be reached"**:
  - Make sure both terminals are running (`uvicorn ... --host 0.0.0.0 --port 8000` and `npm run dev`).
  - Make sure the PC and phone are on the same regular Wi‑Fi (not a Guest Wi‑Fi that blocks device-to-device traffic).
  - Allow ports `5173` and `8000` through your PC firewall.
- **"Cannot connect to FastAPI server" when joining/creating a room**:
  - Check that `http://localhost:8000/health` works in your browser.
- **Port already in use**:
  - Start FastAPI on a free port like `--port 8001`, then open **FastAPI Backend Settings** on the Home Screen and set `http://localhost:8001`.
