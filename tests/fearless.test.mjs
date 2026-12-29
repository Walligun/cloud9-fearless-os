import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFearlessLockouts, recommendDraftActions, analyzePoolDepletion, simulateBo5MonteCarlo } from '../src/fearless-engine.mjs';
import { SAMPLE_GRID_PRIOR_GAMES } from '../src/grid-data.mjs';
import { fetchGridScoutingSnapshot, buildGridRequestPayload } from '../src/grid-client.mjs';
import { createFearlessServer } from '../src/server.mjs';

test('GRID GraphQL adapter builds valid Central Data query and gracefully handles offline snapshot', async () => {
  const req = buildGridRequestPayload({ teamId: 'grid-team-c9-lol', limit: 3 });
  assert.match(req.query, /allSeries/);
  assert.equal(req.variables.first, 3);
  const snap = await fetchGridScoutingSnapshot({ teamKey: 'C9', apiKey: '' });
  assert.equal(snap.source, 'GRID_COMPATIBLE_OFFLINE_SNAPSHOT');
  assert.equal(snap.priorGamesLoaded, 2);
});

test('500-run Monte Carlo Bo5 cascade projects series win rate and pool collapses', () => {
  const mc = simulateBo5MonteCarlo({ priorGames: SAMPLE_GRID_PRIOR_GAMES, currentOurScore: 1, currentOppScore: 1, runs: 500 });
  assert.equal(mc.runs, 500);
  assert.ok(mc.seriesWinProbability > 50, 'Deeper C9 comfort pool should outperform in Games 3-5');
  assert.ok(mc.avgOppRoleCollapsesPerSeries > 0);
});

test('Hard Fearless lockout invariant removes all 20 picked champions from Games 1–2', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  assert.equal(locked.size, 20);
  const res = recommendDraftActions({ priorGames: SAMPLE_GRID_PRIOR_GAMES, mode: 'PICK' });
  for (const r of res.recommendations) {
    assert.equal(locked.has(r.championId), false, `Illegal repeat champion recommended: ${r.championId}`);
  }
});

test('Opponent pool depletion detector flags CRITICAL collapse after Game 2 lockouts', () => {
  const locked = computeFearlessLockouts(SAMPLE_GRID_PRIOR_GAMES);
  const dep = analyzePoolDepletion('OPP', locked, ['Renata'], ['Ornn']);
  assert.equal(dep.byRole.TOP.risk, 'CRITICAL');
  assert.equal(dep.byRole.SUP.risk, 'CRITICAL');
  assert.ok(dep.criticalRoles >= 2);
});

test('Pinch Ban mode prioritizes opponent last remaining comfort champions', () => {
  const res = recommendDraftActions({
    priorGames: SAMPLE_GRID_PRIOR_GAMES,
    currentBans: [],
    ourPicks: ['Taliyah'],
    oppPicks: ['Ornn'],
    mode: 'BAN',
  });
  assert.ok(res.recommendations.length > 0);
  assert.ok(res.recommendations[0].score >= 45);
});

test('Live HTTP API /api/bootstrap and /api/recommend respond cleanly', async () => {
  const server = createFearlessServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const b = await (await fetch(`http://127.0.0.1:${port}/api/bootstrap`)).json();
    assert.ok(b.champions.length >= 30);

    const rec = await (await fetch(`http://127.0.0.1:${port}/api/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priorGames: SAMPLE_GRID_PRIOR_GAMES, ourPicks: ['Taliyah'], oppPicks: ['Ornn', 'Zyra'], mode: 'PICK' }),
    })).json();
    assert.equal(rec.fearlessLockedCount, 20);
    assert.ok(rec.recommendations.length >= 3);
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});
