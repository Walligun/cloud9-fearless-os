# Cloud9 FearlessOS v3.0 — Bo5 Hard Fearless Draft War Room & 4-Ply Alpha-Beta AI Coach

![Cloud9 FearlessOS v3.0 Esports War Room](assets/fearless_nb3_2k_hero.jpg)

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 Cash + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Deadline**: **`2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)**
> **Category**: **Category 2 — League of Legends (Hard Fearless Draft, 4-Ply Alpha-Beta Minimax Solver, Pinch-Ban Planner & GRID Scouting Platform)**

## Quick Start (Zero External Dependencies — Pure Node.js 20+ ESM)
```bash
npm test    # Runs 18 automated invariant, Alpha-Beta pruning, ban-plan & XSS/DoS security tests (18/18 PASS)
npm start   # Launches Cloud9 FearlessOS v3.0 War Room on http://localhost:3388
```

## System Architecture

```mermaid
flowchart LR
    A["GRID Esports GraphQL API / Coach Scrim JSON"] --> B["Scrim Importer & Hard Fearless Lockout Engine"]
    B --> C["58-Champ Pro Meta + 28 Synergy Matrix"]
    C --> D["4-Ply Alpha-Beta Minimax Solver (<40ms warm)"]
    C --> E["Phase-1 (3) & Phase-2 (2) Pinch-Ban Planner"]
    C --> F["500-Run Bo5 Monte Carlo Cascade"]
    D --> G["Trap-Pick Radar & 5-Axis Comp Radar"]
    E --> H["XSS-Safe Printable Coach War-Room Dossier"]
    F --> H
    G --> H
    H --> I["Zero-Dep Hardened HTTP Server (413/400/Sec Headers)"]
    I --> J["Broadcast v3.0 War Room UI"]
```

## What's New in Cloud9 FearlessOS v3.0
1. **Alpha-Beta Pruned 4-Ply Adversarial Minimax Solver (`src/minimax-solver.mjs`)**:
   - Switchable `3-Ply` / `4-Ply` lookahead (`Ply 1: C9 Lock X → Ply 2: Enemy Best Counter Y → Ply 3: C9 Optimal Punish Z → Ply 4: Enemy Final Mitigation W`) with **lossless Alpha-Beta Pruning** and move-ordering heuristic (`45–75%` tree pruned, `<40 ms` warm, mathematically identical PV to unpruned 4-ply minimax!).
   - Live telemetry (`plyDepth`, `nodesEvaluated`, `prunedNodes`, `pruningEfficiencyPct`, `solveTimeMs`) + automatic **⚠️ TRAP-PICK Detection** (catching blind picks like `Alistar` into open opponent comfort `Sylas`) and **Expected Win-Rate Swing (`+Δ%`)**.
2. **Dynamic Fearless Phase-1 & Phase-2 Pinch-Ban Planner (`src/ban-planner.mjs`, `POST /api/ban-plan`)**:
   - Sequential rollout computing optimal **Phase-1 (B1–B3)** and **Phase-2 (B4–B5)** ban sequences maximizing opponent Games 3–5 role-pool collapse probability while actively denying enemy Pro Synergy combos (`Vi+Ahri`, `Kalista+Renata`, `Orianna+Rell`, `Rumble+JarvanIV`, `Ashe+Braum`).
   - Phase-2 dynamically skips roles the opponent has already filled and targets active wombo completers & hard counters to Cloud9's locked picks.
3. **1-Click Printable XSS-Safe Coach War-Room Dossier (`src/dossier-exporter.mjs`, `POST /api/export-dossier`)**:
   - Generates a print-ready HTML/PDF Coach Prep Packet (strictly HTML-escaped against untrusted scrim JSON & coach note XSS payloads!) consolidating Hard Fearless Lockouts, Phase-1/2 Pinch-Ban Sequence, 4-Ply Alpha-Beta PV + Trap-Pick Warnings, 5-Axis Comp Radar metrics, and 500-Run Monte Carlo cascade.
4. **58-Champion Pro Meta, GRID `seriesState` Scrim Importer & Broadcast v3.0 War Room (`public/index.html`, `src/server.mjs`)**:
   - 58 authentic 2026/2027 pro champions, 28 synergy pairs, 3 switchable pro opponent archetypes (*LCK Macro Titan*, *LPL Dive & Skirmish*, *LTA Domestic Rival*), plus live `POST /api/import-scrim` GRID `seriesState` ingestion.
   - Interactive **3-Ply / 4-Ply Alpha-Beta Depth Switcher** with live `Nodes / Pruned % / ms` badge, **Phase-1 & Phase-2 Pinch-Ban Planner Card** with 1-click ban application, **SVG 5-Axis Team Comp Radar**, **Summoner's Rift Priority Map**, **1-Click Coach War-Room Dossier Export**, and hardened HTTP `413` (`256 KB` DoS cap) / `400` / `nosniff` / `DENY` / `no-referrer` security headers.

## 3-Step Submission Checklist (`2027-01-05` – `2027-01-11`)
1. **Open in JetBrains WebStorm** (free JetBrains Student License) to satisfy the mandatory JetBrains IDE / Junie hackathon requirement.
2. **Run 1 JetBrains Junie Verification Loop** executing `npm test` (`18/18 PASS`) and capture screenshots for the **$1,000 "Best AI-Powered Workflow Story" bonus**.
3. **Record <3 Min YouTube Demo**:
   - `0:00–0:30` Why Hard Fearless Bo5 erases 20–40 meta champions and breaks static scouting sheets.
   - `0:30–1:55` Live `v3.0` War Room walkthrough: Toggle **3-Ply vs 4-Ply Alpha-Beta** (highlighting live `Pruned %` & `<15 ms` speed) → Inspect the **4-Ply Counter-Response Tree & Trap-Pick Warning** → Apply the **Phase-1 & Phase-2 Pinch-Ban Planner** (`Vi+Ahri` / `Kalista+Renata` denial + G3–G5 collapse jump) → Click **Export War-Room Dossier** to open the printable PDF-ready Coach Prep Packet!
   - `1:55–2:40` Show **JetBrains WebStorm + Junie** running `npm test` (`18/18 green` in `<200 ms`) covering lossless Alpha-Beta pruning equivalence, XSS dossier sanitization, and zero-dependency GRID GraphQL readiness.
