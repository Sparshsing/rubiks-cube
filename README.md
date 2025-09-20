# Rubik's Cube Simulator and Solver — from scratch

- Python simulator and solver — command line
- JavaScript simulator and solver — Web UI


A from‑scratch Rubik's Cube simulator and step‑by‑step solver. Some UI help was taken from an LLM. The solving method follows the official solution guide on the Rubik's website: `https://www.rubiks.com/solution-guides`. Included in repo ```Rubiks_SolutionGuide_3x3-Original.pdf```

The solver completes the cube in three layers, step by step.

The solver is first implemented in Python (with clear explanations), then ported to JavaScript for the Web UI. The UI is built using React and Three.js.

## Features

- 3D cube rendering with Three.js and intuitive camera controls
- Rotate faces via mouse, touch, or on‑screen buttons
  - Mouse: left‑click = clockwise, right‑click = anti‑clockwise
  - Touch: tap = clockwise, double‑tap = anti‑clockwise
  - Buttons: `F F' R R' L L' U U' D D' B B'` mapped to the current camera orientation
- Shuffle with a sequence of random moves
- One‑click solve with guided playback
  - Play/Pause, Next, Previous, First, Last
  - Status messages explain each solving phase
- Reset cube and camera to the initial state

## Getting started (Web UI)

Prerequisites:
- Node.js 18+ and npm

Install dependencies:

```powershell
npm install
```

Start the dev server (Vite):

```powershell
npm run dev
```

## Python CLI (optional)

There are two Python implementations in this repo:

- `cube.py` + `solver.py`: Uses Dictionary based model. Includes colorful visualization.
- `cube_matrix.py`: Alternative matrix based representation (Partially complete as of now)

Run the reference solver and demo:

```powershell
python solver.py
```

## Data model (Cube state representation)

Both the Python and JavaScript implementations use a compact, face‑centric representation:

- `state[face][neighbor] = color` for edges
- `state[face][cornerKey] = color` for corners, where `cornerKey` is a two‑letter string of adjacent faces ordered clockwise around the center face

The initial state for the Web UI lives in `src/cube.json`. The Python version can serialize/deserialize a compatible JSON format.

In the Web UI (`src/App.jsx`), clicking "Solve" builds the current cube state from the 3D pieces, runs the solver with the top face set to Yellow, and then animates the returned moves with messages describing each phase.



