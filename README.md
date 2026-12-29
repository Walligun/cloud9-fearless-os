# Cloud9 FearlessOS v2.0 — Bo5 Hard Fearless Draft War Room & 3-Ply Minimax AI Coach

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 Cash + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Deadline**: **`2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)**
> **Category**: **Category 2 — League of Legends (Hard Fearless Draft, Adversarial Minimax Solver & GRID Scouting Platform)**

## Quick Start (Zero External Dependencies — Pure Node.js 20+ ESM)
```bash
npm test    # Runs 13 automated invariant & security tests (Fearless lockouts, 3-ply minimax, trap-picks, scrim import, DoS/header hardening)
npm start   # Launches Cloud9 FearlessOS v2.0 War Room on http://localhost:3388
```

## System Architecture

```mermaid
flowchart LR
    A["GRID Esports GraphQL API / Coach Scrim JSON"] --> B["Scrim Importer & Hard Fearless Lockout Engine"]
    B --> C["58-Champ Pro Meta + 28 Synergy Matrix"]
    C --> D["3-Ply Adversarial Minimax Solver (<10ms)"]
    C --> E["500-Run Bo5 Monte Carlo Cascade"]
    D --> F["Trap-Pick Detector & 5-Axis Comp Radar"]
    E --> F
    F --> G["Zero-Dep Hardened HTTP Server (413/400/Sec Headers)"]
    G --> H["Broadcast War Room UI & 1-Click Coach Brief"]
```

## What's New in Cloud9 FearlessOS v2.0
1. **58-Champion Pro Meta & 28-Pair Synergy Matrix (`src/grid-data.mjs`)**: Authentic 2026/2027 LoL Pro Meta dataset across `TOP / JGL / MID / BOT / SUP` with canonical pro combos (`Vi+Ahri`, `Orianna+Rell`, `Kalista+Renata`, `Ashe+Braum`, `Rumble+JarvanIV`, `Xayah+Rakan`) plus **3 Switchable Pro Opponent Archetypes** (*LCK Macro Titan*, *LPL Dive & Skirmish*, *LTA Domestic Rival*).
2. **True 3-Ply Adversarial Minimax Draft Solver (`src/minimax-solver.mjs`)**: Deterministic `<10 ms` game-tree search (`Ply 1: C9 Lock X → Ply 2: Enemy Strongest Fearless Counter Y → Ply 3: C9 Optimal Punish Z`) with automatic **⚠️ TRAP-PICK Detection** (e.g., flagging blind `Alistar` into open opponent comfort `Sylas`) and **Expected Win-Rate Swing (`+Δ%`)**.
3. **Coach Scrim Replay & GRID `seriesState` JSON Importer (`src/scrim-importer.mjs`, `POST /api/import-scrim`)**: Paste custom scrim blocks or official GRID Esports `seriesState` JSON to extract opponent comfort pools and prior Hard Fearless lockouts in milliseconds—saving 2+ hours of manual analyst prep.
4. **Broadcast-Grade War Room UI & Hardened Server (`public/index.html`, `src/server.mjs`)**: Live **SVG 5-Axis Team Comp Radar Chart** (`Engage`, `Scaling`, `Early`, `Peel`, `Damage Balance`), **Interactive 3-Ply Counter-Response Tree**, **500-Run Bo5 Monte Carlo Cascade**, **Summoner's Rift Objective Priority Map**, **1-Click Coach Scouting Brief Export**, plus `256 KB` payload DoS guards (`HTTP 413`), malformed JSON validation (`HTTP 400`), `GET /health`, and `nosniff`/`DENY` security headers.

## 3-Step Submission Checklist (`2027-01-05` – `2027-01-11`)
1. **Open in JetBrains WebStorm** (free JetBrains Student License) to satisfy the mandatory JetBrains IDE / Junie hackathon requirement.
2. **Run 1 JetBrains Junie Verification Loop** executing `npm test` (`13/13 PASS`) and capture screenshots for the **$1,000 "Best AI-Powered Workflow Story" bonus**.
3. **Record <3 Min YouTube Demo**:
   - `0:00–0:30` Why Hard Fearless Bo5 erases 20–40 meta champions and breaks static scouting sheets.
   - `0:30–1:50` Live `v2.0` War Room walkthrough: Switch Opponent Archetypes → Import a confidential Scrim / GRID JSON → Inspect the **3-Ply Adversarial Minimax Tree & Trap-Pick Warning** → Watch the **5-Axis Comp Radar**, **500-Run Monte Carlo Cascade**, and **Rift Priority Map** update live!
   - `1:50–2:35` Show **JetBrains WebStorm + Junie** running `npm test` (`13/13 green` in `<150 ms`) + zero-dependency GRID GraphQL architecture.
