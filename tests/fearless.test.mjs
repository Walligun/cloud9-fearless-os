import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHAMPIONS,
  PRO_SYNERGIES,
  TEAMS,
  SAMPLE_GRID_PRIOR_GAMES,
  EXTENDED_GAME_3_SAMPLE,
  SAMPLE_SCRIM_PAYLOADS,
} from '../src/grid-data.mjs';
import {
  computeFearlessLockouts,
  recommendDraftActions,
  analyzePoolDepletion,
  evaluateCompProfile,
  simulateBo5MonteCarlo,
} from '../src/fearless-engine.mjs';
import {
  solveAdversarialLookahead,
  lookupSynergyPair,
} from '../src/minimax-solver.mjs';
import { planFearlessBans } from '../src/ban-planner.mjs';
import { generateCoachDossier, escapeHtml } from '../src/dossier-exporter.mjs';
import { importScrimPayload, resolveChampionId } from '../src/scrim-importer.mjs';
import { fetchGridScoutingSnapshot, buildGridRequestPayload } from '../src/grid-client.mjs';
import { createFearlessServer } from '../src/server.mjs';
import {
  CHAMPION_TIMING_CURVES,
  computeObjectiveTempoMatrix,
  computeRolePoolDepletionAlerts,
  createSeriesStateManager,
} from '../src/series-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('1. Pro Meta dataset contains 55+ authentic champions, 25+ synergy pairs & 100% valid ID references', () => {
  assert.ok(CHAMPIONS.length >= 55, `Expected >=55 champions, got ${CHAMPIONS.length}`);
  assert.ok(PRO_SYNERGIES.length >= 25, `Expected >=25 synergy pairs, got ${PRO_SYNERGIES.length}`);
  const validIds = new Set(CHAMPIONS.map((c) => c.id));
  assert.equal(validIds.size, CHAMPIONS.length, 'Duplicate champion IDs found');

  for (const c of CHAMPIONS) {
    for (const ref of [...c.counters, ...c.counteredBy]) {
      assert.ok(validIds.has(ref), `Dangling counter reference ${ref} on ${c.id}`);
    }
  }
  for (const syn of PRO_SYNERGIES) {
    assert.ok(validIds.has(syn.pair[0]) && validIds.has(syn.pair[1]), `Invalid synergy pair: ${syn.pair}`);
  }
  for (const key of ['C9', 'OPP', 'LPL_SKIRMISH', 'LTA_RIVAL']) {
    assert.ok(TEAMS[key], `Missing team profile ${key}`);
    for (const role of ['TOP', 'JGL', 'MID', 'BOT', 'SUP']) {
      const pool = TEAMS[key].roster[role].pool;
      assert.ok(pool.length >= 4, `${key} ${role} pool too small`);
      for (const cid of pool) assert.ok(validIds.has(cid), `Invalid roster champ ${cid} in ${key}.${role}`);
    }
  }
});

test('2. GRID GraphQL adapter builds valid Central Data query and gracefully handles offline snapshot', async () => {
  const req = buildGridRequestPayload({ teamId: 'grid-team-c9-lol', limit: 3 });
  assert.match(req.query, /allSeries/);
  assert.equal(req.variables.first, 3);
  const snap = await fetchGridScoutingSnapshot({ teamKey: 'C9', apiKey: '' });
  assert.equal(snap.source, 'GRID_COMPATIBLE_OFFLINE_SNAPSHOT');
  assert.equal(snap.priorGamesLoaded, 2);
});

test('3. Hard Fearless lockout invariant permanently removes 20 champions (G1-2) and 30 champions (G1-3)', () => {
  const locked20 = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  assert.equal(locked20.size, 20);

  const locked30 = computeFearlessLockouts([...SAMPLE_GRID_PRIOR_GAMES, EXTENDED_GAME_3_SAMPLE]);
  assert.equal(locked30.size, 30);

  const res = recommendDraftActions({
    priorGames: [...SAMPLE_GRID_PRIOR_GAMES, EXTENDED_GAME_3_SAMPLE],
    currentBans: ['Yone', 'Poppy'],
    ourPicks: ['Jax'],
    oppPicks: ['Gragas'],
    mode: 'PICK',
  });
  for (const r of res.recommendations) {
    assert.equal(locked30.has(r.championId), false, `Illegal repeat Fearless champion: ${r.championId}`);
    assert.notEqual(r.championId, 'Yone');
    assert.notEqual(r.championId, 'Jax');
  }
});

test('4. Pro Synergy Matrix unlocks authentic pairs (Vi+Ahri, Orianna+Rell, Kalista+Renata, Rumble+JarvanIV)', () => {
  assert.ok(lookupSynergyPair('Vi', 'Ahri')?.bonus >= 6);
  assert.ok(lookupSynergyPair('Orianna', 'Rell')?.bonus >= 6);
  assert.ok(lookupSynergyPair('Kalista', 'Renata')?.bonus >= 7);
  assert.ok(lookupSynergyPair('Rumble', 'JarvanIV')?.bonus >= 7);

  const rec = recommendDraftActions({
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    ourPicks: ['Kalista'],
    oppPicks: ['Ornn'],
    targetRole: 'SUP',
    mode: 'PICK',
  });
  const renata = rec.recommendations.find((r) => r.championId === 'Renata');
  assert.ok(renata, 'Renata should be recommended alongside Kalista');
  assert.ok(renata.synergyPairs.some((p) => p.pair.includes('Kalista') && p.pair.includes('Renata')));
});

test('5. Multi-Opponent Scouting Profiles produce distinct Fearless pool-collapse states', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const lckDep = analyzePoolDepletion('OPP', locked, ['Renata'], ['Ornn']);
  assert.equal(lckDep.byRole.TOP.risk, 'CRITICAL');
  assert.equal(lckDep.byRole.SUP.risk, 'CRITICAL');
  assert.ok(lckDep.criticalRoles >= 2);

  const lplDep = analyzePoolDepletion('LPL_SKIRMISH', locked, [], []);
  assert.equal(lplDep.byRole.SUP.risk, 'CRITICAL', 'LPL support pool has only Alistar left after G1-2');
  assert.deepEqual(lplDep.byRole.SUP.remaining, ['Alistar']);
});

test('6. Pinch Ban mode prioritizes opponent last remaining comfort picks and wombo threats', () => {
  const res = recommendDraftActions({
    opponentKey: 'OPP',
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentBans: [],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn'],
    mode: 'BAN',
  });
  assert.ok(res.recommendations.length > 0);
  assert.ok(res.recommendations[0].score >= 45);
});

test('7. Alpha-Beta 3-Ply & 4-Ply Minimax Solver executes deterministically in <40 ms warm with valid Ply 1-4 PV', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const run4Cold = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
    maxDepth: 4,
  });
  const run4Warm = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
    maxDepth: 4,
  });
  const run3Warm = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
    maxDepth: 3,
  });

  assert.equal(run4Warm.plyDepth, 4);
  assert.equal(run3Warm.plyDepth, 3);
  assert.ok(run4Cold.solveTimeMs < 120, `Cold 4-ply solver took ${run4Cold.solveTimeMs} ms`);
  assert.ok(run4Warm.solveTimeMs < 40, `Warm 4-ply solver took ${run4Warm.solveTimeMs} ms (budget <40 ms)`);
  assert.ok(run3Warm.solveTimeMs < 25, `Warm 3-ply solver took ${run3Warm.solveTimeMs} ms (budget <25 ms)`);

  // Determinism & full 4-ply PV legality
  assert.equal(run4Cold.bestLine.championId, run4Warm.bestLine.championId);
  assert.equal(run4Cold.bestLine.minimaxScore, run4Warm.bestLine.minimaxScore);
  assert.ok(run4Warm.bestLine.enemyBestReply?.championId, 'Expected Ply-2 enemy counter');
  assert.ok(run4Warm.bestLine.ourFollowUpPunish?.championId, 'Expected Ply-3 C9 follow-up punish');
  assert.ok(run4Warm.bestLine.enemyFinalMitigation?.championId, 'Expected Ply-4 enemy final mitigation');
  assert.equal(run3Warm.bestLine.enemyFinalMitigation, null, '3-ply mode must not emit Ply-4 mitigation');

  for (const id of [
    run4Warm.bestLine.championId,
    run4Warm.bestLine.enemyBestReply.championId,
    run4Warm.bestLine.ourFollowUpPunish.championId,
    run4Warm.bestLine.enemyFinalMitigation.championId,
  ]) {
    assert.equal(locked.has(id), false, `Illegal Fearless repeat in 4-ply PV: ${id}`);
  }
});

test('8. Adversarial Trap-Pick Detector flags blind picks exposing opponent comfort counters at both 3-ply and 4-ply', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  for (const maxDepth of [3, 4]) {
    // In Game 3 vs OPP (LCK Macro), Sylas is open & in OPP's comfort MID pool, and hard-counters Alistar!
    const lookahead = solveAdversarialLookahead({
      teamKey: 'C9',
      opponentKey: 'OPP',
      fearlessLockedSet: locked,
      currentBans: ['Renata'],
      ourPicks: ['Kalista'],
      oppPicks: ['Ornn', 'Zyra'],
      targetRole: 'SUP',
      maxDepth,
    });

    assert.ok(lookahead.trapPicksDetected.length >= 1, `Expected Trap Pick at depth ${maxDepth}`);
    const alistarTrap = lookahead.trapPicksDetected.find((c) => c.championId === 'Alistar');
    assert.ok(alistarTrap, `Blind Alistar into open opponent comfort Sylas should be flagged at depth ${maxDepth}`);
    assert.equal(alistarTrap.isTrapPick, true);
    assert.ok(
      alistarTrap.enemyBestReply.isDirectCounter || alistarTrap.enemyFinalMitigation?.countersPickX,
      `Expected direct counter to Alistar at Ply 2 or Ply 4 (depth ${maxDepth})`
    );
    assert.match(alistarTrap.trapWarning, /TRAP PICK/);
  }
});

test('9. 5-Axis Team Comp Radar profile computes bounded metrics and active synergies', () => {
  const comp = evaluateCompProfile(['Rumble', 'JarvanIV', 'Orianna', 'Kalista', 'Renata']);
  assert.equal(comp.count, 5);
  assert.equal(comp.damageBalanceScore, 100);
  assert.ok(comp.engageScore >= 80 && comp.engageScore <= 100);
  assert.ok(comp.scalingScore >= 50 && comp.scalingScore <= 100);
  assert.ok(comp.earlyScore >= 60 && comp.earlyScore <= 100);
  assert.ok(comp.peelScore >= 30 && comp.peelScore <= 100);
  assert.ok(comp.activeSynergies.length >= 3);
});

test('10. Coach Scrim & GRID seriesState JSON Importer normalizes champion names, pools, and lockouts', () => {
  assert.equal(resolveChampionId("K'Sante"), 'KSante');
  assert.equal(resolveChampionId('Jarvan IV'), 'JarvanIV');
  assert.equal(resolveChampionId('Renata Glasc'), 'Renata');

  const localTeams = { ...TEAMS };
  const coachRes = importScrimPayload(SAMPLE_SCRIM_PAYLOADS.coachBlock, localTeams);
  assert.equal(coachRes.ok, true);
  assert.equal(coachRes.fearlessLockedCount, 20);
  assert.ok(localTeams.CUSTOM_SCRIM.roster.TOP.pool.includes('Jayce'));

  const gridRes = importScrimPayload(SAMPLE_SCRIM_PAYLOADS.gridSeriesState, localTeams);
  assert.equal(gridRes.ok, true);
  assert.equal(gridRes.fearlessLockedCount, 10);
  assert.ok(localTeams.CUSTOM_SCRIM.roster.SUP.pool.includes('Renata'));

  assert.throws(() => importScrimPayload({}, localTeams), /requires at least/);
});

test('11. 500-run Monte Carlo Bo5 cascade is deterministic and projects Game 3-5 pool collapses', () => {
  const mc1 = simulateBo5MonteCarlo({
    opponentKey: 'OPP',
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentOurScore: 1,
    currentOppScore: 1,
    runs: 500,
  });
  const mc2 = simulateBo5MonteCarlo({
    opponentKey: 'OPP',
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentOurScore: 1,
    currentOppScore: 1,
    runs: 500,
  });
  assert.equal(mc1.runs, 500);
  assert.equal(mc1.seriesWinProbability, mc2.seriesWinProbability);
  assert.ok(mc1.seriesWinProbability > 50, 'Deeper C9 comfort pool should outperform in Games 3-5');
  assert.ok(mc1.avgOppRoleCollapsesPerSeries > 0);
});

test('12. Live HTTP War Room Server v3.0 endpoints (/api/bootstrap, /api/recommend, /api/minimax, /api/ban-plan, /api/export-dossier, /api/import-scrim, /api/simulate-series, /) respond cleanly', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /v4\.5 WAR ROOM/);
    assert.match(html, /5-Axis Team Comp Radar/);

    const b = await (await fetch(`${base}/api/bootstrap`)).json();
    assert.equal(b.version, '4.5.0');
    assert.ok(b.champions.length >= 55);
    assert.ok(b.synergies.length >= 25);

    const rec = await (
      await fetch(`${base}/api/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opponentKey: 'LPL_SKIRMISH',
          priorGames: SAMPLE_GRID_PRIOR_GAMES,
          ourPicks: ['Taliyah'],
          oppPicks: ['Jax', 'Wukong'],
          mode: 'PICK',
          maxDepth: 4,
        }),
      })
    ).json();
    assert.equal(rec.fearlessLockedCount, 20);
    assert.equal(rec.lookahead.plyDepth, 4);
    assert.ok(rec.lookahead.prunedNodes > 0);
    assert.ok(rec.lookahead.solveTimeMs < 120);
    assert.ok(rec.recommendations.length >= 4);

    const mm = await (
      await fetch(`${base}/api/minimax`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priorGames: SAMPLE_GRID_PRIOR_GAMES,
          ourPicks: ['Taliyah'],
          oppPicks: ['Ornn'],
        }),
      })
    ).json();
    assert.equal(mm.plyDepth, 4);
    assert.ok(mm.bestLine.championId);
    assert.ok(mm.bestLine.enemyFinalMitigation?.championId);

    const bp = await (
      await fetch(`${base}/api/ban-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opponentKey: 'OPP',
          priorGames: SAMPLE_GRID_PRIOR_GAMES,
          ourPicks: ['Taliyah'],
          oppPicks: ['Ornn'],
        }),
      })
    ).json();
    assert.equal(bp.phase1Bans.length, 3);
    assert.equal(bp.phase2Bans.length, 2);

    const dosRes = await fetch(`${base}/api/export-dossier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        opponentKey: 'OPP',
        priorGames: SAMPLE_GRID_PRIOR_GAMES,
        ourPicks: ['Taliyah'],
        oppPicks: ['Ornn'],
      }),
    });
    assert.equal(dosRes.status, 200);
    assert.match(dosRes.headers.get('content-type') || '', /text\/html/);
    assert.equal(dosRes.headers.get('x-content-type-options'), 'nosniff');
    const dosHtml = await dosRes.text();
    assert.match(dosHtml, /Cloud9 FearlessOS v3\.0/);

    const imp = await (
      await fetch(`${base}/api/import-scrim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(SAMPLE_SCRIM_PAYLOADS.gridSeriesState),
      })
    ).json();
    assert.equal(imp.ok, true);
    assert.equal(imp.fearlessLockedCount, 10);

    const badImp = await fetch(`${base}/api/import-scrim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badImp.status, 400);
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});

test('13. Security & DoS hardening: /health, security headers, HTTP 400 malformed JSON & HTTP 413 payload cap across v3.0 routes', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(healthRes.headers.get('referrer-policy'), 'no-referrer');
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.version, '4.5.0');
    assert.equal(health.service, 'cloud9-fearless-os');

    for (const endpoint of ['/api/recommend', '/api/ban-plan', '/api/export-dossier']) {
      const badJson = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{bad json',
      });
      assert.equal(badJson.status, 400, `${endpoint} must reject malformed JSON with 400`);
      assert.equal(badJson.headers.get('x-frame-options'), 'DENY');
    }

    for (const endpoint of ['/api/import-scrim', '/api/ban-plan', '/api/export-dossier']) {
      const tooBig = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pad: 'X'.repeat(280_000) }),
      });
      assert.equal(tooBig.status, 413, `${endpoint} must reject >256KB payload with 413`);
    }
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});

test('14. 4-Ply Alpha-Beta Pruning Equivalence & Efficiency: lossless optimality match with >=30% tree pruning in <40 ms warm', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const common = {
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
    maxDepth: 4,
  };

  // Warmup + compare Alpha-Beta vs Unpruned 4-ply Minimax
  const unpruned = solveAdversarialLookahead({ ...common, useAlphaBeta: false });
  const alphaBeta = solveAdversarialLookahead({ ...common, useAlphaBeta: true });

  assert.equal(unpruned.prunedNodes, 0);
  assert.ok(alphaBeta.prunedNodes > 0, 'Alpha-Beta must prune dominated subtrees');
  assert.ok(
    alphaBeta.pruningEfficiencyPct >= 30,
    `Expected >=30% Alpha-Beta pruning efficiency, got ${alphaBeta.pruningEfficiencyPct}%`
  );
  assert.ok(
    alphaBeta.nodesEvaluated < unpruned.nodesEvaluated,
    `Alpha-Beta evaluated ${alphaBeta.nodesEvaluated} vs unpruned ${unpruned.nodesEvaluated}`
  );
  assert.ok(alphaBeta.solveTimeMs < 40, `Warm Alpha-Beta 4-ply took ${alphaBeta.solveTimeMs} ms (budget <40 ms)`);

  // Lossless optimality: exact same PV across all 4 plies and exact same candidate rankings
  assert.equal(alphaBeta.bestLine.championId, unpruned.bestLine.championId);
  assert.equal(alphaBeta.bestLine.minimaxScore, unpruned.bestLine.minimaxScore);
  assert.equal(alphaBeta.bestLine.enemyBestReply.championId, unpruned.bestLine.enemyBestReply.championId);
  assert.equal(alphaBeta.bestLine.ourFollowUpPunish.championId, unpruned.bestLine.ourFollowUpPunish.championId);
  assert.equal(
    alphaBeta.bestLine.enemyFinalMitigation.championId,
    unpruned.bestLine.enemyFinalMitigation.championId
  );
  assert.equal(alphaBeta.evaluatedCandidates.length, unpruned.evaluatedCandidates.length);
  for (let i = 0; i < alphaBeta.evaluatedCandidates.length; i++) {
    assert.equal(alphaBeta.evaluatedCandidates[i].championId, unpruned.evaluatedCandidates[i].championId);
    assert.equal(alphaBeta.evaluatedCandidates[i].minimaxScore, unpruned.evaluatedCandidates[i].minimaxScore);
  }
});

test('15. Dynamic Fearless Phase-1 (3 Bans) & Phase-2 (2 Bans) Pinch-Ban Planner maximizes role-pool collapse legality', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const plan = planFearlessBans({
    teamKey: 'C9',
    opponentKey: 'OPP',
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentBans: ['Aurora'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn'],
  });

  assert.equal(plan.phase1Bans.length, 3, 'Phase 1 must output 3 opening bans');
  assert.equal(plan.phase2Bans.length, 2, 'Phase 2 must output 2 adaptive bans');
  assert.equal(plan.allPlannedBans.length, 5);
  assert.equal(new Set(plan.allPlannedBans).size, 5, 'All 5 planned bans must be distinct');

  for (const cid of plan.allPlannedBans) {
    assert.equal(locked.has(cid), false, `Ban planner selected Fearless-locked champ: ${cid}`);
    assert.notEqual(cid, 'Aurora');
    assert.notEqual(cid, 'Taliyah');
    assert.notEqual(cid, 'Ornn');
  }

  // Opponent TOP is already picked (Ornn); Phase 2 should target opponent's open roles
  for (const b2 of plan.phase2Bans) {
    assert.notEqual(b2.targetRole, 'TOP', 'Phase 2 should not waste bans on opponent already-filled TOP role');
  }

  const cp = plan.collapseProjection;
  assert.ok(cp.afterPhase2CollapseProbPct > cp.baselineCollapseProbPct, '5-ban plan must increase opp collapse prob');
  assert.ok(cp.collapseGainPct > 0);
  assert.ok(cp.afterPhase2CriticalRoles >= cp.baselineCriticalRoles);
  assert.ok(cp.collapsedRolesCount >= 1, 'Pinch-Ban sequence should collapse at least 1 opponent role to 0 comfort picks');
});

test('16. Pinch-Ban Planner actively denies canonical Pro Synergy pairs (Kalista+Renata, Orianna+Rell, Vi+Ahri)', () => {
  // Scenario A: Opponent already locked Kalista on Game 1 -> planner must deny Renata (Kalista+Renata wombo)
  const planKalista = planFearlessBans({
    teamKey: 'C9',
    opponentKey: 'OPP',
    priorGames: [],
    ourPicks: ['Taliyah'],
    oppPicks: ['Kalista'],
  });
  assert.ok(
    planKalista.allPlannedBans.includes('Renata'),
    `Expected Renata ban to break Kalista+Renata wombo, got ${planKalista.allPlannedBans.join(', ')}`
  );
  assert.ok(
    planKalista.synergiesDenied.some((s) => s.pair.includes('Kalista') && s.pair.includes('Renata')),
    'synergiesDenied must explicitly record Kalista+Renata'
  );

  // Scenario B: Fresh Game 1 vs LPL Skirmish (Vi+Ahri & Kaisa+Rakan/Rell/Nautilus pools)
  const planLpl = planFearlessBans({
    teamKey: 'C9',
    opponentKey: 'LPL_SKIRMISH',
    priorGames: [],
    ourPicks: [],
    oppPicks: ['Vi'],
  });
  assert.ok(
    planLpl.allPlannedBans.includes('Ahri'),
    `Expected Ahri ban to break Vi+Ahri pick combo, got ${planLpl.allPlannedBans.join(', ')}`
  );
  assert.ok(planLpl.synergiesDenied.some((s) => s.pair.includes('Vi') && s.pair.includes('Ahri')));
});

test('17. 1-Click Printable Coach War-Room Dossier exports all 5 sections with strict XSS sanitization', async () => {
  assert.equal(escapeHtml(`<script>alert("x")</script>`), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');

  const xssTeams = { ...TEAMS };
  const maliciousPayload = {
    opponentKey: 'XSS_TEST_OPP',
    opponentName: `<script>alert('opp')</script>Evil`,
    region: `"><img src=x onerror=alert(1)>`,
    roster: {
      TOP: { player: `<svg onload=alert(2)>Top`, pool: ['Rumble', 'KSante', 'Gwen', 'Ornn'] },
      JGL: { player: `Jgl'"><script>x()</script>`, pool: ['Skarner', 'Maokai', 'Sejuani', 'Zyra'] },
      MID: { player: 'MidSafe', pool: ['Orianna', 'Azir', 'Ahri', 'Sylas'] },
      BOT: { player: 'BotSafe', pool: ['Ashe', 'Varus', 'Jhin', 'Kaisa'] },
      SUP: { player: 'SupSafe', pool: ['Rell', 'Leona', 'Nautilus', 'Renata'] },
    },
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
  };
  importScrimPayload(maliciousPayload, xssTeams);

  const dossier = generateCoachDossier({
    teamKey: 'C9',
    opponentKey: 'XSS_TEST_OPP',
    teamsMap: xssTeams,
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentBans: ['Renata'],
    ourPicks: ['Kalista'],
    oppPicks: ['Ornn', 'Zyra'],
    targetRole: 'SUP',
    maxDepth: 4,
    matchTitle: `Finals "><script>stealCookies()</script>`,
    coachNotes: `Watch <img src=x onerror=alert(9)> & ban Sylas!`,
  });

  assert.equal(dossier.ok, true);
  const html = dossier.html;

  // All 5 required War-Room sections present
  assert.match(html, /Hard Fearless Lockout Vault/);
  assert.match(html, /Phase-1 \(3 Bans\) &amp; Phase-2 \(2 Bans\) Pinch-Ban Sequence/);
  assert.match(html, /4-Ply Alpha-Beta Adversarial Minimax Principal Variation/);
  assert.match(html, /TRAP-PICK WARNINGS DETECTED/);
  assert.match(html, /5-Axis Team Comp Radar Metrics/);
  assert.match(html, /500-Run Bo5 Hard Fearless Monte Carlo Cascade/);

  // Zero unescaped XSS vectors anywhere in rendered HTML tags or attributes
  assert.equal(/<script\b/i.test(html), false, 'Dossier HTML must never contain raw <script> tags');
  assert.equal(/<img\b/i.test(html), false, 'Dossier HTML must never contain raw <img> tags');
  assert.equal(/<svg\b[^>]*onload/i.test(html), false, 'Dossier HTML must never contain raw <svg onload> tags');
  assert.equal(/<[^>]*\bon(error|load)\s*=/i.test(html), false, 'Dossier HTML must never contain raw onerror/onload attributes');
  assert.ok(html.includes('&lt;script&gt;alert(&#39;opp&#39;)&lt;/script&gt;'), 'Opponent name must be escaped');
  assert.ok(html.includes('&lt;img src=x onerror=alert(9)&gt;'), 'Coach notes must be escaped');
});

test('18. Broadcast War Room UI (public/index.html) includes all v4.5 interactive controls & esc() XSS guard', async () => {
  const html = await fs.readFile(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /v4\.5 WAR ROOM/);
  assert.match(html, /btnDepth3/);
  assert.match(html, /btnDepth4/);
  assert.match(html, /abTelemetryBadge/);
  assert.match(html, /banPlannerWrap/);
  assert.match(html, /exportCoachDossier/);
  assert.match(html, /\/api\/ban-plan/);
  assert.match(html, /\/api\/export-dossier/);
  assert.match(html, /\/api\/series\/lock-game/);
  assert.match(html, /\/api\/series\/export/);
  assert.match(html, /\/api\/series\/import/);
  assert.match(html, /btnComfortMode/);
  assert.match(html, /matrixDrawer/);
  assert.match(html, /function esc\(str\)/);
  assert.match(html, /PLY 4 · ENEMY MITIGATION/);
});

test('19. v4.5 Stateful Bo5 Hard Fearless Series Engine tracks Game 1->5 exhaustion, rejects repeats & triggers Role Pool Depletion Alerts', () => {
  const mgr = createSeriesStateManager();
  assert.equal(mgr.getState().currentGame, 1);
  assert.equal(mgr.getState().exhaustedCount, 0);

  const g1 = {
    bluePicks: ['Rumble', 'Skarner', 'Azir', 'Varus', 'Rell'],
    redPicks: ['KSante', 'Maokai', 'Orianna', 'Ashe', 'Leona'],
    winner: 'C9',
  };
  const g2 = {
    bluePicks: ['Gwen', 'Sejuani', 'Ahri', 'Jhin', 'Nautilus'],
    redPicks: ['Ambessa', 'Vi', 'Aurora', 'Kaisa', 'Rakan'],
    winner: 'OPP',
  };
  const g3 = {
    bluePicks: ['Gnar', 'JarvanIV', 'Taliyah', 'Kalista', 'Renata'],
    redPicks: ['Ornn', 'Zyra', 'Sylas', 'Xayah', 'Braum'],
    winner: 'C9',
  };
  const g4 = {
    bluePicks: ['Renekton', 'Gragas', 'Galio', 'Ezreal', 'Alistar'],
    redPicks: ['Aatrox', 'Wukong', 'Yone', 'Jinx', 'Lulu'],
    winner: 'OPP',
  };

  assert.equal(mgr.lockGame(g1).series.exhaustedCount, 10);
  // Repeating a G1 champion in G2 MUST throw Hard Fearless violation!
  assert.throws(
    () => mgr.lockGame({ bluePicks: ['Rumble', 'LeeSin', 'Corki', 'Zeri', 'Bard'], redPicks: ['Jax', 'Viego', 'Viktor', 'Caitlyn', 'Poppy'] }),
    /Hard Fearless violation/
  );
  assert.equal(mgr.lockGame(g2).series.exhaustedCount, 20);
  assert.equal(mgr.lockGame(g3).series.exhaustedCount, 30);
  const afterG4 = mgr.lockGame(g4).series;
  assert.equal(afterG4.currentGame, 5);
  assert.equal(afterG4.exhaustedCount, 40);
  assert.equal(afterG4.score.blue, 2);
  assert.equal(afterG4.score.red, 2);
  assert.equal(afterG4.winProbTrajectory.length, 5);

  // All 5 pure Engage Supports (Rell, Leona, Nautilus, Rakan, Alistar) & all 5 AP Junglers (Maokai, Sejuani, Zyra, Taliyah, Gragas) are exhausted by Game 5!
  const dep = computeRolePoolDepletionAlerts({
    exhaustedChampions: afterG4.exhaustedChampions,
    gameNumber: 5,
  });
  const engSup = dep.archetypes.find((a) => a.id === 'ENGAGE_SUP');
  const apJgl = dep.archetypes.find((a) => a.id === 'AP_JGL');
  assert.equal(engSup.remainingCount, 0);
  assert.equal(engSup.severity, 'COLLAPSED');
  assert.equal(apJgl.remainingCount, 0);
  assert.equal(apJgl.severity, 'COLLAPSED');
  assert.ok(dep.alerts.some((a) => a.id === 'ENGAGE_SUP' && a.severity === 'COLLAPSED'));
  assert.ok(dep.alerts.some((a) => a.id === 'AP_JGL' && a.severity === 'COLLAPSED'));

  // Game 5 finishes Bo5 (3-2 C9)
  const afterG5 = mgr.lockGame({
    bluePicks: ['Camille', 'LeeSin', 'Akali', 'Zeri', 'TahmKench'],
    redPicks: ['Jayce', 'Nocturne', 'Hwei', 'Caitlyn', 'Bard'],
    winner: 'C9',
  }).series;
  assert.equal(afterG5.status, 'COMPLETED');
  assert.equal(afterG5.exhaustedCount, 50);
  assert.equal(afterG5.score.blue, 3);
  assert.throws(() => mgr.lockGame(g1), /COMPLETED/);
});

test('20. v4.5 Objective Tempo & Jungle Synergy Matrix computes accurate Voidgrubs/Herald/Dragon/Baron curves', () => {
  assert.equal(Object.keys(CHAMPION_TIMING_CURVES).length, CHAMPIONS.length);
  const earlyObj = computeObjectiveTempoMatrix({
    bluePicks: ['Renekton', 'LeeSin', 'Taliyah', 'Kalista', 'Nautilus'],
    redPicks: ['Ornn', 'Viego', 'Azir', 'Jinx', 'Lulu'],
  });
  const grubs = earlyObj.objectives.find((o) => o.key === 'voidgrubs');
  const herald = earlyObj.objectives.find((o) => o.key === 'riftHerald');
  const baron = earlyObj.objectives.find((o) => o.key === 'baron');
  assert.ok(grubs.blue > grubs.red + 10, `Expected early comp to crush Voidgrubs (${grubs.blue} vs ${grubs.red})`);
  assert.ok(herald.blue > herald.red, `Expected early/mid comp to lead Herald (${herald.blue} vs ${herald.red})`);
  assert.ok(baron.red > baron.blue - 5 || baron.red > 70, `Expected scaling comp high Baron score (${baron.red})`);
  assert.ok(earlyObj.jungleSynergy.blue.score >= 60);
});

test('21. v4.5 Live HTTP /api/series/* lifecycle: lock-game, objective-matrix, Draft JSON export/import & reset', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const r0 = await (await fetch(`${base}/api/series/state`)).json();
    assert.equal(r0.currentGame, 1);

    const l1 = await (
      await fetch(`${base}/api/series/lock-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bluePicks: ['Rumble', 'Skarner', 'Azir', 'Varus', 'Rell'],
          redPicks: ['KSante', 'Maokai', 'Orianna', 'Ashe', 'Leona'],
          bans: ['Aurora', 'Poppy'],
          winner: 'C9',
        }),
      })
    ).json();
    assert.equal(l1.ok, true);
    assert.equal(l1.series.exhaustedCount, 10);
    assert.equal(l1.series.currentGame, 2);

    // Export Draft JSON
    const exported = await (
      await fetch(`${base}/api/series/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bluePicks: ['Jax'], redPicks: ['Gnar'], currentBans: ['Yone'] }),
      })
    ).json();
    assert.equal(exported.schemaVersion, 'fearless-os-draft/v4.5');
    assert.equal(exported.completedGames.length, 1);
    assert.deepEqual(exported.currentDraft.bluePicks, ['Jax']);

    // Reset to empty G1, then re-import exported Draft JSON
    await fetch(`${base}/api/series/reset`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const reimp = await (
      await fetch(`${base}/api/series/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exported),
      })
    ).json();
    assert.equal(reimp.ok, true);
    assert.equal(reimp.series.exhaustedCount, 10);
    assert.equal(reimp.series.currentGame, 2);
    assert.deepEqual(reimp.currentDraft.bluePicks, ['Jax']);

    // Objective Matrix endpoint
    const om = await (
      await fetch(`${base}/api/series/objective-matrix`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bluePicks: ['Rumble', 'JarvanIV', 'Orianna', 'Kalista', 'Renata'],
          redPicks: ['Ornn', 'Sejuani', 'Azir', 'Jinx', 'Lulu'],
        }),
      })
    ).json();
    assert.equal(om.objectives.length, 4);
    assert.ok(om.jungleSynergy.blue.score > 50);

    // Reject illegal repeat pick on lock-game -> HTTP 400
    const badLock = await fetch(`${base}/api/series/lock-game`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bluePicks: ['Rumble', 'LeeSin', 'Corki', 'Zeri', 'Bard'],
        redPicks: ['Jax', 'Viego', 'Viktor', 'Caitlyn', 'Poppy'],
      }),
    });
    assert.equal(badLock.status, 400);
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});
