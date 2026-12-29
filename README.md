# Cloud9 FearlessOS v2.0 — Bo5 Hard Fearless Draft War Room & 3-Ply Minimax AI Coach

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 Cash + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Deadline**: **`2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)**
> **Category**: **Category 2 — League of Legends (Hard Fearless Draft, Adversarial Minimax Solver & GRID Scouting Platform)**

## Quick Start (Zero External Dependencies — Pure Node.js 20+ ESM)
```bash
npm test    # Runs 12 automated invariant tests (Fearless lockouts, 3-ply minimax, trap-picks, scrim import & HTTP API)
npm start   # Launches Cloud9 FearlessOS v2.0 War Room on http://localhost:3388
```

## What's New in Cloud9 FearlessOS v2.0
1. **58-Champion Pro Meta & 28-Pair Synergy Matrix (`src/grid-data.mjs`)**: Authentic 2026/2027 LoL Pro Meta dataset across `TOP / JGL / MID / BOT / SUP` with canonical pro combos (`Vi+Ahri`, `Orianna+Rell`, `Kalista+Renata`, `Ashe+Braum`, `Rumble+JarvanIV`, `Xayah+Rakan`) plus **3 Switchable Pro Opponent Archetypes** (*LCK Macro Titan*, *LPL Dive & Skirmish*, *LTA Domestic Rival*).
2. **True 3-Ply Adversarial Minimax Draft Solver (`src/minimax-solver.mjs`)**: Deterministic `<10 ms` game-tree search (`Ply 1: C9 Lock X → Ply 2: Enemy Strongest Fearless Counter Y → Ply 3: C9 Optimal Punish Z`) with automatic **⚠️ TRAP-PICK Detection** (e.g., flagging blind `Alistar` into open opponent comfort `Sylas`) and **Expected Win-Rate Swing (`+Δ%`)**.
3. **Coach Scrim Replay & GRID `seriesState` JSON Importer (`src/scrim-importer.mjs`, `POST /api/import-scrim`)**: Paste custom scrim blocks or official GRID Esports `seriesState` JSON to extract opponent comfort pools and prior Hard Fearless lockouts in milliseconds—saving 2+ hours of manual analyst prep.
4. **Broadcast-Grade War Room UI (`public/index.html`)**: Live **SVG 5-Axis Team Comp Radar Chart** (`Engage`, `Scaling`, `Early`, `Peel`, `Damage Balance`), **Interactive 3-Ply Counter-Response Tree**, **500-Run Bo5 Monte Carlo Cascade**, **Summoner's Rift Objective Priority Map**, and **1-Click Coach Scouting Brief Export**.

## 3-Step Submission Checklist (`2027-01-05` – `2027-01-11`)
1. **Open in JetBrains WebStorm** (free JetBrains Student License) to satisfy the mandatory JetBrains IDE / Junie hackathon requirement.
2. **Run 1 JetBrains Junie Verification Loop** executing `npm test` (`12/12 PASS`) and capture screenshots for the **$1,000 "Best AI-Powered Workflow Story" bonus**.
3. **Record <3 Min YouTube Demo**:
   - `0:00–0:30` Why Hard Fearless Bo5 erases 20–40 meta champions and breaks static scouting sheets.
   - `0:30–1:50` Live `v2.0` War Room walkthrough: Switch Opponent Archetypes → Import a confidential Scrim / GRID JSON → Inspect the **3-Ply Adversarial Minimax Tree & Trap-Pick Warning** → Watch the **5-Axis Comp Radar**, **500-Run Monte Carlo Cascade**, and **Rift Priority Map** update live!
   - `1:50–2:35` Show **JetBrains WebStorm + Junie** running `npm test` (`12/12 green` in `<150 ms`) + zero-dependency GRID GraphQL architecture.
