# Devpost Ready-to-Paste Submission Pack — Cloud9 FearlessOS v3.0
> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Category**: Category 2 — League of Legends
> **Deadline**: `2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)

## Project Tagline (<= 140 chars)
Hard Fearless Bo5 Draft War Room: 4-ply Alpha-Beta minimax solver, Phase-1/2 pinch-ban planner, GRID scrim importer & printable Coach Dossier.

## Inspiration
Under 2025–2027 **Hard Fearless Draft** rules, every champion picked by *either* team in Games 1–4 is permanently erased for the rest of a Bo5 series. By Game 3, **20 meta champions are gone**; by Game 4, **30 are gone**. Traditional single-game scouting spreadsheets fail three ways: they miss surgical **Phase-1 & Phase-2 Pinch-Ban sequences** that collapse a rival carry's last comfort champion across Games 3–5, they fall for **1-Ply Trap Picks** that hand the opponent an unbanned comfort hard-counter (like blind `Alistar` into open `Sylas`), and they never simulate the opponent's **Ply-4 final mitigation** after Cloud9's counter-punish.

## What It Does
**Cloud9 FearlessOS v3.0** equips Cloud9 Kia coaches and analysts with an instant, zero-hallucination Bo5 Stage War Room:
1. **Alpha-Beta Pruned 4-Ply Adversarial Minimax Solver (`src/minimax-solver.mjs`)**: Switchable `3-Ply` / `4-Ply` search (`Ply 1 C9 Lock → Ply 2 Enemy Best Counter → Ply 3 C9 Punish → Ply 4 Enemy Final Mitigation`) with lossless Alpha-Beta pruning and move ordering (`45–75%` tree pruned, `<40 ms` warm), live `Nodes / Pruned % / ms` telemetry, automatic **⚠️ TRAP-PICK Detection**, and **Expected Win-Rate Swing (`+Δ%`)**.
2. **Dynamic Fearless Phase-1 & Phase-2 Pinch-Ban Planner (`src/ban-planner.mjs`, `POST /api/ban-plan`)**: Sequentially computes optimal **Phase-1 (B1–B3)** and **Phase-2 (B4–B5)** ban sequences maximizing opponent Games 3–5 role-pool collapse probability while disrupting top enemy Pro Synergy combos (`Vi+Ahri`, `Kalista+Renata`, `Orianna+Rell`, `Rumble+JarvanIV`).
3. **1-Click Printable XSS-Safe Coach War-Room Dossier (`src/dossier-exporter.mjs`, `POST /api/export-dossier`)**: Generates a print/PDF-ready HTML Coach Prep Packet (strictly HTML-escaped against untrusted scrim JSON & coach notes!) bundling Hard Fearless Lockouts, Phase-1/2 Pinch-Bans, 4-Ply Minimax PV + Trap-Pick Warnings, 5-Axis Comp Radar metrics, and 500-run Monte Carlo cascade.
4. **58-Champion Pro Meta, 28 Synergy Pairs & GRID `seriesState` Scrim Importer (`POST /api/import-scrim`)**: Switch live between *LCK Macro Titan*, *LPL Dive & Skirmish*, and *LTA Domestic Rival* profiles or paste official GRID Esports `seriesState` JSON to rebuild opponent pools and Hard Fearless lockouts in seconds.
5. **SVG 5-Axis Team Comp Radar + 500-Run Monte Carlo Cascade + Summoner's Rift Priority Map**: Real-time blue-vs-red polygon overlay (`Engage`, `Scaling`, `Early`, `Peel`, `Damage Balance`), Voidgrubs/Dragon Soul/Mid priority canvas, and deterministic Game 3–5 collapse simulation.

## How We Built It (JetBrains + Junie Workflow — For $1,000 Bonus Award!)
- Engineered as a portable, zero-external-dependency Node.js 20+ ES module platform (`src/grid-data.mjs`, `src/minimax-solver.mjs`, `src/ban-planner.mjs`, `src/dossier-exporter.mjs`, `src/scrim-importer.mjs`, `src/fearless-engine.mjs`, `src/grid-client.mjs`, `src/server.mjs`, `public/index.html`) mirroring **GRID Esports Central Data & Series State schemas**.
- Developed and verified inside **JetBrains WebStorm + Junie**, backed by an automated **18-test `node --test` verification suite (`18/18 PASS`)** proving Hard Fearless lockout invariants, lossless 4-ply Alpha-Beta pruning equivalence, Phase-1/2 pinch-ban synergy denial, XSS fuzz-safe Coach Dossier export, and HTTP `413`/`400`/security-header hardening.

## <3-Minute YouTube Demo Script (Record in JetBrains WebStorm + Browser!)
- **0:00–0:30 (Hook)**: Why Hard Fearless Bo5 destroys static spreadsheets once 20–30 meta champions vanish—and why 1-ply heuristics fall for stage Trap Picks.
- **0:30–1:50 (Live v3.0 Stage War Room)**: Toggle **3-Ply vs 4-Ply Alpha-Beta** (showing live `Nodes / Pruned % / ms` badge) → inspect the **4-Ply Counter-Response Tree** catching a **⚠️ TRAP PICK** and Enemy Ply-4 Mitigation → apply the **Phase-1 & Phase-2 Pinch-Ban Planner** watching opponent G3–G5 collapse risk spike while breaking `Kalista+Renata` / `Vi+Ahri` → click **Export War-Room Dossier** to open the printable PDF Coach Prep Packet!
- **1:50–2:30 (JetBrains + Junie Story)**: Show `fearless-os` inside JetBrains WebStorm running `npm test` (`18/18 PASS` in `<200 ms`), highlighting the lossless Alpha-Beta equivalence proof and XSS sanitization tests.
- **2:30–2:55 (Close)**: Zero-dependency `npm start` reliability, native `GRID_API_KEY` GraphQL readiness, and immediate coaching ROI for Cloud9 Kia!
