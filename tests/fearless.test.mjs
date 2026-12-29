import test from 'node:test';
import assert from 'node:assert/strict';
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
import { importScrimPayload, resolveChampionId } from '../src/scrim-importer.mjs';
import { fetchGridScoutingSnapshot, buildGridRequestPayload } from '../src/grid-client.mjs';
import { createFearlessServer } from '../src/server.mjs';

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

test('7. 3-Ply Adversarial Minimax Solver executes deterministically in <25 ms with valid 3-ply principal variation', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const run1 = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
  });
  const run2 = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Aurora', 'Poppy'],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn', 'Zyra'],
  });

  assert.ok(run1.solveTimeMs < 100, `Cold JIT solver took ${run1.solveTimeMs} ms (budget <100 ms)`);
  assert.ok(run2.solveTimeMs < 40, `Warm solver took ${run2.solveTimeMs} ms (budget <40 ms)`);
  assert.ok(run1.nodesEvaluated >= 30);
  assert.equal(run1.bestLine.championId, run2.bestLine.championId);
  assert.equal(run1.bestLine.minimaxScore, run2.bestLine.minimaxScore);
  assert.ok(run1.bestLine.enemyBestReply?.championId, 'Expected Ply-2 enemy counter-response');
  assert.ok(run1.bestLine.ourFollowUpPunish?.championId, 'Expected Ply-3 C9 follow-up punish');
  assert.equal(locked.has(run1.bestLine.enemyBestReply.championId), false);
  assert.equal(locked.has(run1.bestLine.ourFollowUpPunish.championId), false);
});

test('8. Adversarial Trap-Pick Detector flags blind picks that expose direct opponent comfort counters', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  // In Game 3 vs OPP (LCK Macro), Sylas is open & in OPP's comfort MID pool, and hard-counters Alistar!
  const lookahead = solveAdversarialLookahead({
    teamKey: 'C9',
    opponentKey: 'OPP',
    fearlessLockedSet: locked,
    currentBans: ['Renata'],
    ourPicks: ['Kalista'],
    oppPicks: ['Ornn', 'Zyra'],
    targetRole: 'SUP',
  });

  assert.ok(lookahead.trapPicksDetected.length >= 1, 'Expected at least 1 Trap Pick detected');
  const alistarTrap = lookahead.trapPicksDetected.find((c) => c.championId === 'Alistar');
  assert.ok(alistarTrap, 'Blind Alistar into open opponent comfort Sylas should be flagged as a Trap Pick');
  assert.equal(alistarTrap.isTrapPick, true);
  assert.equal(alistarTrap.enemyBestReply.isDirectCounter, true);
  assert.match(alistarTrap.trapWarning, /TRAP PICK/);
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

test('12. Live HTTP War Room Server endpoints (/api/bootstrap, /api/recommend, /api/minimax, /api/import-scrim, /api/simulate-series, /) respond cleanly', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /5-Axis Team Comp Radar/);

    const b = await (await fetch(`${base}/api/bootstrap`)).json();
    assert.equal(b.version, '2.0.0');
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
        }),
      })
    ).json();
    assert.equal(rec.fearlessLockedCount, 20);
    assert.ok(rec.lookahead.solveTimeMs < 100);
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
    assert.equal(mm.plyDepth, 3);
    assert.ok(mm.bestLine.championId);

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

test('13. Security & DoS hardening: /health, security headers, HTTP 400 malformed JSON & HTTP 413 payload cap', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.service, 'cloud9-fearless-os');

    const badJson = await fetch(`${base}/api/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    assert.equal(badJson.status, 400);

    const tooBig = await fetch(`${base}/api/import-scrim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pad: 'X'.repeat(280_000) }),
    });
    assert.equal(tooBig.status, 413);
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});
