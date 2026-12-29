# Best AI-Powered Workflow Story ($1,000 Bonus Entry) — How We Built Cloud9 FearlessOS with JetBrains + Junie

> **Competition**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — **Bonus Award ($1,000 USD Cash)**
> **Author**: Pak Wai Cheung (Year 3, The Hong Kong Polytechnic University)
> **Repository**: `https://github.com/Walligun/cloud9-fearless-os`

## 1. The Coaching Bottleneck We Attacked
Under **Hard Fearless Bo5 Draft** rules, every champion picked by either side in Games 1–4 is permanently erased from the remaining games. As a solo university builder with a tight deadline, I needed a tool that *real* Cloud9 analysts would trust on stage—meaning **zero LLM math hallucinations**, strict Hard Fearless lockout invariants, a **500-run Monte Carlo Bo5 cascade simulator**, and a live **Summoner's Rift tactical priority map** backed by a clean GRID GraphQL adapter.

## 2. Our JetBrains + AI-Agent Engineering Loop (Spec → Deterministic Core → Invariant Verification)
Instead of "vibe-coding" fragile monolithic scripts, I treated **JetBrains WebStorm + Junie** as an automated verification partner in a 4-stage loop:

1. **Architecture & GRID Schema Modeling**: Separated pure domain logic (`src/fearless-engine.mjs`, `src/grid-client.mjs`) from HTTP transport (`src/server.mjs`) and the broadcast UI (`public/index.html`) with **zero external npm dependencies** so any coach or judge can run `npm test && npm start` in under 2 seconds on Node 20+.
2. **Test-First Hard Fearless Invariants**: Inside JetBrains WebStorm's integrated test runner, we wrote explicit `node:test` assertions proving:
   - *Invariant 1*: Zero repeat champions from Games 1–2 (`20 locked`) can ever leak into Game 3 recommendations.
   - *Invariant 2*: Pool-depletion risk automatically escalates to `CRITICAL` once an opponent role drops to ≤1 comfort pick.
   - *Invariant 3*: Seeded 500-run Monte Carlo Bo5 cascades remain deterministic, fast (<5 ms), and surface Game 4–5 pool collapse rates.
3. **Rapid Iteration on Differentiating Visuals**: With core invariants locked green in WebStorm (`6/6 PASS`), I iterated rapidly on the interactive **Summoner's Rift Canvas Tactical Priority Map** and **1-Click Coach Scouting Brief Exporter** without breaking API contracts.
4. **Key Takeaway**: Combining JetBrains IDE refactoring & test inspection with AI coding agents lets a solo student ship production-grade esports analytics with zero flaky mocks and auditable math!
