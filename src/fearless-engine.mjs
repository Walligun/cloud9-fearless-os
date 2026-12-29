/**
 * Hard Fearless Bo5 Draft Engine + Deterministic Multi-Factor Coaching Recommender
 * Zero LLM math hallucinations: transparent, auditable scoring for Cloud9 esports coaches.
 */
import { CHAMPIONS, TEAMS } from './grid-data.mjs';

const CHAMP_MAP = new Map(CHAMPIONS.map((c) => [c.id, c]));
const ROLES = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

export function getChampion(id) {
  return CHAMP_MAP.get(id) || null;
}

/**
 * Returns Set of all champion IDs permanently locked out by Hard Fearless Draft
 * across all completed games in the Bo5 series.
 */
export function computeFearlessLockouts(priorGames = []) {
  const locked = new Set();
  for (const g of priorGames) {
    for (const id of [...(g.bluePicks || []), ...(g.redPicks || [])]) {
      if (CHAMP_MAP.has(id)) locked.add(id);
    }
  }
  return locked;
}

/**
 * Computes remaining playable comfort pool per role for a team, flagging
 * Game 4–5 Pool Depletion Collapse Risks!
 */
export function analyzePoolDepletion(teamKey, lockedSet, currentBans = [], currentPicks = []) {
  const team = TEAMS[teamKey];
  if (!team) throw new Error(`Unknown team: ${teamKey}`);
  const unavailable = new Set([...lockedSet, ...currentBans, ...currentPicks]);

  const byRole = {};
  let criticalRoles = 0;
  for (const role of ROLES) {
    const fullPool = team.roster[role].pool;
    const remaining = fullPool.filter((id) => !unavailable.has(id));
    const ratio = remaining.length / Math.max(1, fullPool.length);
    const risk = remaining.length <= 1 ? 'CRITICAL' : remaining.length === 2 ? 'WARNING' : 'HEALTHY';
    if (risk === 'CRITICAL') criticalRoles++;
    byRole[role] = {
      player: team.roster[role].player,
      total: fullPool.length,
      remaining,
      depletedCount: fullPool.length - remaining.length,
      remainingPct: Math.round(ratio * 100),
      risk,
    };
  }
  return { team: team.name, criticalRoles, byRole };
}

export function evaluateCompProfile(pickIds = []) {
  const picks = pickIds.map((id) => CHAMP_MAP.get(id)).filter(Boolean);
  let ad = 0, ap = 0, engage = 0, scaling = 0, early = 0, peel = 0;
  for (const c of picks) {
    if (c.dmg === 'AD') ad++;
    else if (c.dmg === 'AP') ap++;
    else { ad += 0.5; ap += 0.5; }
    if (c.tags.includes('engage') || c.tags.includes('dive')) engage++;
    if (c.tags.includes('scaling') || c.tags.includes('teamfight')) scaling++;
    if (c.tags.includes('early') || c.tags.includes('skirmish')) early++;
    if (c.tags.includes('peel') || c.tags.includes('anti-dive') || c.tags.includes('frontline')) peel++;
  }
  const dmgBalance = picks.length >= 2 ? (ad > 0 && ap > 0 ? 100 : 48) : 80;
  return {
    count: picks.length,
    adCount: ad,
    apCount: ap,
    damageBalanceScore: dmgBalance,
    engageScore: Math.min(100, engage * 32),
    scalingScore: Math.min(100, scaling * 32),
    earlyScore: Math.min(100, early * 32),
    peelScore: Math.min(100, peel * 32),
  };
}

/**
 * Recommends Top-5 Picks (or Pinch Bans!) for the active coach under Hard Fearless Draft rules.
 */
export function recommendDraftActions({
  teamKey = 'C9',
  opponentKey = 'OPP',
  priorGames = [],
  currentBans = [],
  ourPicks = [],
  oppPicks = [],
  mode = 'PICK', // 'PICK' or 'BAN'
  targetRole = null,
}) {
  const fearlessLocked = computeFearlessLockouts(priorGames);
  const usedNow = new Set([...fearlessLocked, ...currentBans, ...ourPicks, ...oppPicks]);
  const ourTeam = TEAMS[teamKey];
  const oppTeam = TEAMS[opponentKey];

  const ourProfile = evaluateCompProfile(ourPicks);
  const oppDepletion = analyzePoolDepletion(opponentKey, fearlessLocked, currentBans, [...ourPicks, ...oppPicks]);

  const filledRoles = new Set();
  for (const pid of ourPicks) {
    const ch = CHAMP_MAP.get(pid);
    if (ch) filledRoles.add(ch.roles[0]);
  }

  const scored = [];
  for (const ch of CHAMPIONS) {
    if (usedNow.has(ch.id)) continue;
    if (targetRole && !ch.roles.includes(targetRole)) continue;

    if (mode === 'PICK') {
      const openRole = ch.roles.find((r) => !filledRoles.has(r));
      if (!targetRole && !openRole) continue;
      const role = targetRole || openRole;

      // 1. Player Comfort (0..25)
      const inOurPool = ourTeam.roster[role]?.pool.includes(ch.id);
      const comfort = inOurPool ? 24 : 11;

      // 2. Counter Delta vs Opponent Picks (0..25)
      let counter = 12;
      for (const opp of oppPicks) {
        if (ch.counters.includes(opp)) counter += 6.5;
        if (ch.counteredBy.includes(opp)) counter -= 5.5;
      }
      counter = Math.max(0, Math.min(25, counter));

      // 3. Composition Synergy & Damage Balance (0..20)
      let synergy = 11;
      if (ourProfile.apCount === 0 && ch.dmg === 'AP') synergy += 6;
      if (ourProfile.adCount === 0 && ch.dmg === 'AD') synergy += 6;
      if (ourProfile.engageScore < 50 && ch.tags.includes('engage')) synergy += 4;
      if (ch.flex && ourPicks.length <= 2) synergy += 3;
      synergy = Math.min(20, synergy);

      // 4. Fearless Depletion Pinch Value (denying enemy's dwindling pool! 0..20)
      let pinch = 6;
      for (const r of ch.roles) {
        const oppRoleState = oppDepletion.byRole[r];
        if (oppRoleState && oppRoleState.remaining.includes(ch.id)) {
          pinch += oppRoleState.remaining.length <= 2 ? 14 : 7;
        }
      }
      pinch = Math.min(20, pinch);

      // 5. Meta Winrate Baseline (0..10)
      const meta = Math.max(0, Math.min(10, (ch.wr - 48) * 1.5));

      const totalScore = Number((comfort + counter + synergy + pinch + meta).toFixed(1));
      const reasons = [];
      if (inOurPool) reasons.push(`Comfort S-tier for ${ourTeam.roster[role].player}`);
      if (counter >= 18) reasons.push('Strong matchup counter into opponent draft');
      if (pinch >= 18) reasons.push('PINCH! Collapses enemy remaining Fearless pool');
      if (ch.flex && ourPicks.length <= 2) reasons.push(`Flex threat (${ch.roles.join('/')})`);
      if (ourProfile.apCount === 0 && ch.dmg === 'AP') reasons.push('Fixes team AP/AD damage split');

      scored.push({
        championId: ch.id,
        name: ch.name,
        role,
        dmg: ch.dmg,
        flex: ch.flex,
        score: totalScore,
        breakdown: { comfort, counter: Number(counter.toFixed(1)), synergy, pinch, meta: Number(meta.toFixed(1)) },
        reasons,
      });
    } else {
      // BAN mode: Target enemy remaining comfort picks in roles with smallest pools or counters to our picks!
      let pinchVal = 5;
      let threatRole = ch.roles[0];
      for (const r of ch.roles) {
        const oppRoleState = oppDepletion.byRole[r];
        if (oppRoleState && oppRoleState.remaining.includes(ch.id)) {
          threatRole = r;
          pinchVal += oppRoleState.remaining.length <= 2 ? 36 : 20;
        }
      }
      let counterThreat = 10;
      for (const ours of ourPicks) {
        if (ch.counters.includes(ours)) counterThreat += 14;
      }
      const metaThreat = (ch.wr - 49) * 4;
      const totalScore = Number(Math.min(99, pinchVal + counterThreat + metaThreat).toFixed(1));
      const reasons = [];
      if (pinchVal >= 35) reasons.push(`CRITICAL PINCH BAN: leaves ${oppTeam.roster[threatRole].player} with ≤1 comfort pick!`);
      if (counterThreat >= 24) reasons.push('Directly counters our locked champions');
      if (ch.flex) reasons.push(`Removes ${ch.roles.join('/')} flex ambiguity`);

      scored.push({
        championId: ch.id,
        name: ch.name,
        role: threatRole,
        dmg: ch.dmg,
        flex: ch.flex,
        score: totalScore,
        reasons: reasons.length ? reasons : ['High meta priority denial'],
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const ourComp = evaluateCompProfile(ourPicks);
  const oppComp = evaluateCompProfile(oppPicks);
  const delta = (ourComp.damageBalanceScore + ourComp.engageScore + ourComp.scalingScore) -
                (oppComp.damageBalanceScore + oppComp.engageScore + oppComp.scalingScore);
  const winProb = Number(Math.max(25, Math.min(78, 51 + delta * 0.09 + (oppDepletion.criticalRoles - 0) * 3.5)).toFixed(1));

  return {
    mode,
    fearlessLockedCount: fearlessLocked.size,
    fearlessLocked: [...fearlessLocked],
    estimatedWinProbability: winProb,
    ourComp,
    oppComp,
    ourDepletion: analyzePoolDepletion(teamKey, fearlessLocked, currentBans, [...ourPicks, ...oppPicks]),
    oppDepletion,
    recommendations: scored.slice(0, 6),
  };
}

/**
 * Deterministic-seeded 500-run Monte Carlo Bo5 Hard Fearless Series Simulator.
 * Projects how current Game lockouts cascade into Game 4 & Game 5 comfort-pool collapse!
 */
export function simulateBo5MonteCarlo({
  teamKey = 'C9',
  opponentKey = 'OPP',
  priorGames = [],
  currentOurScore = 1,
  currentOppScore = 1,
  runs = 500,
}) {
  let seed = 20270112;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  const baseLocked = computeFearlessLockouts(priorGames);
  const ourTeam = TEAMS[teamKey];
  const oppTeam = TEAMS[opponentKey];
  let seriesWins = 0;
  let reachedGame5 = 0;
  let oppCollapseEvents = 0;
  const gameWinAccumulator = { 3: [0, 0], 4: [0, 0], 5: [0, 0] };

  for (let r = 0; r < runs; r++) {
    let wOur = currentOurScore;
    let wOpp = currentOppScore;
    const locked = new Set(baseLocked);
    let gameNum = priorGames.length + 1;

    while (wOur < 3 && wOpp < 3 && gameNum <= 5) {
      let ourComfort = 0;
      let oppComfort = 0;
      const pickedThisGame = [];

      for (const role of ROLES) {
        const ourRem = ourTeam.roster[role].pool.filter((id) => !locked.has(id));
        const oppRem = oppTeam.roster[role].pool.filter((id) => !locked.has(id));
        if (ourRem.length > 0) {
          ourComfort++;
          pickedThisGame.push(ourRem[Math.floor(rand() * ourRem.length)]);
        }
        if (oppRem.length > 0) {
          oppComfort++;
          const oppAvail = oppRem.filter((id) => !pickedThisGame.includes(id));
          if (oppAvail.length > 0) pickedThisGame.push(oppAvail[Math.floor(rand() * oppAvail.length)]);
        } else {
          oppCollapseEvents++;
        }
      }

      for (const id of pickedThisGame) locked.add(id);
      const pWin = Math.max(0.22, Math.min(0.84, 0.50 + (ourComfort - oppComfort) * 0.085 + (rand() - 0.5) * 0.10));
      const won = rand() < pWin;
      if (gameWinAccumulator[gameNum]) {
        gameWinAccumulator[gameNum][0] += won ? 1 : 0;
        gameWinAccumulator[gameNum][1] += 1;
      }
      if (won) wOur++; else wOpp++;
      gameNum++;
    }
    if (gameNum > 5) reachedGame5++;
    if (wOur >= 3) seriesWins++;
  }

  const byGame = {};
  for (const [g, [w, n]] of Object.entries(gameWinAccumulator)) {
    byGame[`game${g}`] = n > 0 ? Number(((w / n) * 100).toFixed(1)) : null;
  }

  return {
    runs,
    seriesWinProbability: Number(((seriesWins / runs) * 100).toFixed(1)),
    silverScrapesRatePct: Number(((reachedGame5 / runs) * 100).toFixed(1)),
    avgOppRoleCollapsesPerSeries: Number((oppCollapseEvents / runs).toFixed(2)),
    projectedGameWinRates: byGame,
  };
}
