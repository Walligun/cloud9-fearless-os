# Cloud9 FearlessOS v4.5 — Stateful Bo5 Hard Fearless Draft War Room & 4-Ply Alpha-Beta AI Coach

![Cloud9 FearlessOS Esports War Room](assets/fearless_nb3_2k_hero.jpg)

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 Cash + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Deadline**: **`2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)**
> **Category**: **Category 2 — League of Legends (Hard Fearless Bo5 Engine, Objective Tempo Matrix, 4-Ply Alpha-Beta Minimax Solver & GRID Scouting Platform)**

## Quick Start (Zero External Dependencies — Pure Node.js 20+ ESM)
```bash
npm test    # Runs 21 automated Hard Fearless Bo5, Objective Tempo, Alpha-Beta pruning, ban-plan & XSS/DoS tests
npm start   # Launches Cloud9 FearlessOS v4.5 War Room on http://localhost:3388
```

## System Architecture

```mermaid
flowchart LR
    A["GRID Esports GraphQL / Scrim & Draft JSON"] --> B["Stateful Bo5 Series Engine (G1→G5)"]
    B --> C["58-Champ Pro Meta + Timing Curves + 28 Synergies"]
    C --> D["4-Ply Alpha-Beta Minimax Solver (<40ms warm)"]
    C --> E["Phase-1/2 Pinch-Ban Planner"]
    C --> F["Objective Tempo & Jungle Synergy Matrix"]
    B --> G["Role/Archetype Pool Depletion Alerts"]
    D --> H["LCK/Worlds Matte Obsidian Stage & Tactical Matrix Drawer"]
    E --> H
    F --> H
    G --> H
    H --> I["XSS-Safe Coach Dossier & Draft JSON Import/Export"]
```

## What's New in Cloud9 FearlessOS v4.5
1. **Stateful Bo5 Hard Fearless Series Progression Engine (`src/series-engine.mjs`, `/api/series/*`)**:
   - Persistent **Game 1 → Game 5** series tracking: `POST /api/series/lock-game` validates 5v5 legality, permanently exhausts all 10 played champions, updates series score, and rejects Hard Fearless repeats (`HTTP 400`).
   - **Role & Archetype Pool Depletion Alerts**: flags when **Engage Supports**, **AP Junglers**, **Frontline Tops**, **Scaling Hypercarries**, **Control Mages**, or roster comfort pools drop below 2 available champions in Games 3–5.
   - **Series Win-Probability Trajectory**: live Game 1 → Game 5 SVG sparkline reflecting locked outcomes, objective edges, and pool collapse pressure.
2. **Objective Tempo & Jungle Synergy Matrix (`POST /api/series/objective-matrix`)**:
   - Computes real **Voidgrubs (5:00)**, **Rift Herald (14:00)**, **Dragon Soul (20–30m)**, and **Baron Nashor (25m+)** tempo scores plus **Jungle Synergy Scores** directly from 58-champion `{ early, mid, late, objectiveControl, engage, poke }` timing curves.
3. **C9 Scrim Roster Comfort Mode + 1-Click Import/Export Draft JSON (`POST /api/series/export`, `POST /api/series/import`)**:
   - Toggle `🌟 舒適圈 / Comfort` to highlight and float Cloud9's comfort pool picks on the draft stage.
   - Export/import coach scrim archive JSON (`schemaVersion: "fearless-os-draft/v4.5"`) atomically restoring full Bo5 completed games, exhausted pool, and current draft.
4. **Core v3.0 Engines Retained**:
   - Lossless 3-Ply / 4-Ply Alpha-Beta Minimax Solver (`<40 ms` warm), Trap-Pick Radar, Phase-1/2 Pinch-Ban Planner (`POST /api/ban-plan`), 500-run Bo5 Monte Carlo, XSS-safe Printable Coach Dossier (`POST /api/export-dossier`), GRID `seriesState` Scrim Importer (`POST /api/import-scrim`), and hardened HTTP 400/413 security headers.
