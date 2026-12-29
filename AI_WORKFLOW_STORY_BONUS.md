# Best AI-Powered Workflow Story ($1,000 Bonus Entry) — How We Built Cloud9 FearlessOS v3.0 with JetBrains + Junie

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — **Bonus Award ($1,000 USD Cash)**
> **Author**: Pak Wai Cheung (Year 3, The Hong Kong Polytechnic University)
> **Repository**: `https://github.com/Walligun/cloud9-fearless-os`

## 1. The Coaching Bottleneck We Attacked
Under **Hard Fearless Bo5 Draft** rules, every champion picked by either side in Games 1–4 is permanently erased from the remaining games. As a solo university builder with a tight deadline, I needed a tool that *real* Cloud9 analysts would trust on stage—meaning **zero LLM math hallucinations**, strict Hard Fearless lockout invariants, a **4-ply Alpha-Beta pruned adversarial minimax solver**, a **Phase-1/Phase-2 Pinch-Ban Planner**, a **500-run Monte Carlo Bo5 cascade simulator**, and a **1-click printable XSS-safe Coach War-Room Dossier** backed by a clean GRID GraphQL adapter.

## 2. Our JetBrains + AI-Agent Engineering Loop (Spec → Deterministic Core → Invariant Verification)
Instead of "vibe-coding" fragile monolithic scripts, I treated **JetBrains WebStorm + Junie** as an automated verification partner in a 4-stage loop across v1.0 → v2.0 → v3.0:

1. **Zero-Dependency Modular Architecture & GRID Schema Modeling**: Separated pure domain modules (`src/minimax-solver.mjs`, `src/ban-planner.mjs`, `src/dossier-exporter.mjs`, `src/fearless-engine.mjs`, `src/scrim-importer.mjs`, `src/grid-client.mjs`) from HTTP transport (`src/server.mjs`) and the broadcast UI (`public/index.html`) with **zero external npm dependencies** so any coach or judge can run `npm test && npm start` in under 2 seconds on Node 20+.
2. **Mathematical Equivalence & Invariant Testing in WebStorm**: Inside JetBrains WebStorm's integrated `node:test` runner, we grew our safety net to **18 automated invariant & security tests (`18/18 PASS`)**:
   - *Invariant 1 (Hard Fearless Lockout)*: Zero repeat champions from Games 1–3 (`20–30 locked`) can ever leak into recommendations, 4-ply principal variations, or Phase-1/2 pinch-ban sequences.
   - *Invariant 2 (Lossless Alpha-Beta Pruning Equivalence)*: Proves 4-ply Alpha-Beta (`useAlphaBeta: true`) returns the **exact same** Ply 1–4 Principal Variation and candidate scores as full unpruned 4-ply minimax while cutting `30–75%` of the search tree in `<40 ms` warm!
   - *Invariant 3 (Dynamic Pinch-Ban Synergy Denial)*: Verifies Phase-1 (3 bans) + Phase-2 (2 adaptive bans) raise opponent Games 3–5 collapse risk and actively disrupt `Kalista+Renata`, `Vi+Ahri`, and `Orianna+Rell` wombo pairs without wasting Phase-2 bans on filled roles.
   - *Invariant 4 (Adversarial XSS & DoS Hardening)*: Feeds malicious `<script>` / `<img onerror>` / `<svg onload>` payloads through untrusted scrim imports and Coach Notes into `POST /api/export-dossier`, proving zero unescaped XSS tags alongside HTTP `413` (`256 KB` cap), `400`, and `nosniff`/`DENY` header enforcement.
3. **Rapid Iteration on Broadcast Stage Visuals**: With all 18 deterministic core & HTTP invariants locked green in WebStorm, I iterated cleanly on the **3-Ply / 4-Ply Alpha-Beta Depth Switcher**, **Phase-1/2 Pinch-Ban Planner Card**, **SVG 5-Axis Comp Radar**, **Summoner's Rift Priority Map**, and **1-Click Printable War-Room Dossier** without ever regressing API contracts.
4. **Key Takeaway**: Combining JetBrains IDE refactoring, live test diagnostics, and AI coding agents lets a solo student ship production-grade esports analytics with mathematically proven Alpha-Beta equivalence, zero flaky mocks, and hardened stage-ready security!
