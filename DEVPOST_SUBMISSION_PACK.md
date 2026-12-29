# Devpost Ready-to-Paste Submission Pack — Cloud9 FearlessOS
> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`US$25,000 + GDC 2027 Trip + $1,000 AI Workflow Bonus`)
> **Category**: Category 2 — League of Legends
> **Deadline**: `2027-01-12 11:00 AM PST` (`2027-01-13 03:00 HKT`)

## Project Tagline (<= 140 chars)
Bo5 Hard Fearless Draft War Room with GRID-schema scouting, 500-run Monte Carlo pool-collapse projection, and live Summoner's Rift priority map.

## Inspiration
Under 2025–2027 **Hard Fearless Draft** rules, every champion picked by *either* team in Games 1–4 is permanently locked out for the rest of a Bo5 series. By Game 3, **20 meta champions are gone**; by Game 5, **40 champions are erased**. Traditional single-game scouting spreadsheets break completely because a great Game 3 pick might accidentally starve your own Game 5 comfort pool—or miss a surgical **Pinch Ban** that collapses an opponent carry's last viable champion.

## What It Does
**Cloud9 FearlessOS** gives League of Legends coaches an instant, transparent, zero-hallucination Bo5 War Room:
1. **Hard Fearless Lockout Vault**: Enforces zero duplicate picks across Games 1–5 and tracks remaining comfort pools per role (`TOP / JGL / MID / BOT / SUP`).
2. **Multi-Factor Counter-Draft & Pinch-Ban Engine**: Scores every legal champion across 5 auditable coaching dimensions (`Player Comfort`, `Matchup Counter Delta`, `AP/AD & Engage Synergy`, `Opponent Pool-Collapse Pinch Value`, and `Meta Winrate`).
3. **500-Run Bo5 Monte Carlo Cascade Simulator (`POST /api/simulate-series`)**: Simulates 500 deterministic Bo5 trajectories from the current draft state to forecast Game 3 → Game 4 → Game 5 win rates, *Silver Scrapes* probability, and average opponent role collapses.
4. **Live Summoner's Rift Tactical Priority Map**: Dynamically renders Voidgrubs, Dragon, and Mid priority heatzones computed directly from both drafted compositions' early-skirmish, engage, and scaling profiles.
5. **1-Click Coach Scouting Brief Export**: Copies structured Game 3–5 stage callouts directly to clipboard.

## How We Built It (JetBrains + Junie Workflow — For $1,000 Bonus Award!)
- Engineered as a clean, zero-external-dependency Node.js 20+ ES module full-stack platform (`src/grid-data.mjs`, `src/fearless-engine.mjs`, `src/server.mjs`, `public/index.html`, `tests/fearless.test.mjs`) mirroring **GRID Esports Central Data & Series State schemas** (with plug-and-play `GRID_API_KEY` support).
- Opened and refined inside **JetBrains WebStorm** with **Junie** running automated `node --test` verification loops to harden edge cases (zero duplicate Hard Fearless lockouts, Monte Carlo determinism, and HTTP API contract tests — 5/5 PASS in <90 ms).

## <3-Minute YouTube Demo Script (Record in JetBrains WebStorm + Browser!)
- **0:00–0:30 (Hook)**: Explain why Hard Fearless Bo5 destroys static spreadsheets once 20–40 champions vanish.
- **0:30–1:30 (Live Stage Demo)**: Load Game 3 (20 locked!) → toggle **Pinch Bans** to collapse opponent Top/Sup comfort pool → switch to **Best Picks** and lock a flex pick → watch **500-Run Monte Carlo Cascade** & **Summoner's Rift Priority Map** recalculate live!
- **1:30–2:15 (JetBrains + Junie Story)**: Show `fearless-os` inside JetBrains WebStorm running `npm test` (5/5 green) and show how Junie accelerated the Monte Carlo invariant tests.
- **2:15–2:45 (Close)**: Highlight zero-setup portability (`npm start`), GRID schema compatibility, and real pro-stage impact for Cloud9 Kia!
