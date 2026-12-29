/**
 * Cloud9 FearlessOS v3.0 — Hard Fearless Bo5 Draft Engine, Pro Synergy Matrix & Alpha-Beta Minimax Coach
 * Zero LLM math hallucinations: transparent, auditable scoring & 4-ply Alpha-Beta lookahead for Cloud9 esports coaches.
 */
import { CHAMPIONS, TEAMS } from './grid-data.mjs';
import { solveAdversarialLookahead, findTeamSynergies, lookupSynergyPair } from './minimax-solver.mjs';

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
 * Game 3–5 Pool Depletion Collapse Risks!
 */
export function analyzePoolDepletion(teamKey, lockedSet, currentBans = [], currentPicks = [], teamsMap = TEAMS) {
  const team = teamsMap[teamKey] || TEAMS[teamKey];
  if (!team) throw new Error(`Unknown team: ${teamKey}`);
  const unavailable = new Set([...lockedSet, ...currentBans, ...currentPicks]);

  const byRole = {};
  let criticalRoles = 0;
  let warningRoles = 0;
  for (const role of ROLES) {
    const fullPool = team.roster[role].pool;
    const remaining = fullPool.filter((id) => !unavailable.has(id));
    const ratio = remaining.length / Math.max(1, fullPool.length);
    const risk = remaining.length <= 1 ? 'CRITICAL' : remaining.length === 2 ? 'WARNING' : 'HEALTHY';
    if (risk === 'CRITICAL') criticalRoles++;
    if (risk === 'WARNING') warningRoles++;
    byRole[role] = {
      player: team.roster[role].player,
      total: fullPool.length,
      remaining,
      depletedCount: fullPool.length - remaining.length,
      remainingPct: Math.round(ratio * 100),
      risk,
    };
  }
  return { team: team.name, teamKey, criticalRoles, warningRoles, byRole };
}

/**
 * Evaluates 5-Axis Team Composition Radar Profile:
 * (Engage, Scaling, Early Tempo, Peel/Frontline, Damage Balance) + Active Pro Synergies.
 */
export function evaluateCompProfile(pickIds = []) {
  const picks = pickIds.map((id) => CHAMP_MAP.get(id)).filter(Boolean);
  let ad = 0, ap = 0, engage = 0, scaling = 0, early = 0, peel = 0;
  for (const c of picks) {
    if (c.dmg === 'AD') ad++;
    else if (c.dmg === 'AP') ap++;
    else { ad += 0.5; ap += 0.5; }
    if (c.tags.includes('engage') || c.tags.includes('dive') || c.tags.includes('pick')) engage += 1;
    else if (c.tags.includes('teamfight')) engage += 0.45;
    if (c.tags.includes('scaling') || c.tags.includes('teamfight')) scaling++;
    if (c.tags.includes('early') || c.tags.includes('skirmish') || c.tags.includes('objective')) early++;
    if (c.tags.includes('peel') || c.tags.includes('anti-dive') || c.tags.includes('frontline')) peel++;
  }

  const { active: activeSynergies, totalBonus: synergyBonus } = findTeamSynergies(pickIds);

  let dmgBalance = 55;
  if (picks.length === 1) dmgBalance = 74;
  else if (picks.length >= 2) {
    if (ad > 0 && ap > 0) {
      const idealMinor = Math.floor(picks.length / 2);
      const balanceRatio = Math.min(1, Math.min(ad, ap) / Math.max(0.5, idealMinor));
      dmgBalance = Math.min(100, Math.round(70 + balanceRatio * 30));
    } else {
      dmgBalance = 38;
    }
  }

  const synBoost = Math.min(22, Math.round(synergyBonus));
  return {
    count: picks.length,
    adCount: ad,
    apCount: ap,
    damageBalanceScore: dmgBalance,
    engageScore: Math.min(100, Math.round(engage * 28) + synBoost),
    scalingScore: Math.min(100, scaling * 28 + Math.round(synBoost * 0.5)),
    earlyScore: Math.min(100, early * 28 + Math.round(synBoost * 0.5)),
    peelScore: Math.min(100, peel * 30),
    synergyBonus,
    activeSynergies: activeSynergies.map((s) => ({ pair: s.pair, bonus: s.bonus, label: s.label })),
  };
}

/**
 * Recommends Top Picks (with Alpha-Beta Pruned 3-Ply / 4-Ply Adversarial Minimax Lookahead & Trap-Pick Detection)
 * or Top Pinch Bans under Hard Fearless Draft rules.
 */
export function recommendDraftActions({
  teamKey = 'C9',
  opponentKey = 'OPP',
  teamsMap = TEAMS,
  priorGames = [],
  currentBans = [],
  ourPicks = [],
  oppPicks = [],
  mode = 'PICK',
  targetRole = null,
  maxDepth = 4,
}) {
  const ourTeam = teamsMap[teamKey] || TEAMS[teamKey];
  const oppTeam = teamsMap[opponentKey] || TEAMS[opponentKey];
  if (!ourTeam) throw new Error(`Unknown teamKey: ${teamKey}`);
  if (!oppTeam) throw new Error(`Unknown opponentKey: ${opponentKey}`);

  const fearlessLocked = computeFearlessLockouts(priorGames);
  const usedNow = new Set([...fearlessLocked, ...currentBans, ...ourPicks, ...oppPicks]);

  const ourProfile = evaluateCompProfile(ourPicks);
  const oppProfile = evaluateCompProfile(oppPicks);
  const ourDepletion = analyzePoolDepletion(teamKey, fearlessLocked, currentBans, [...ourPicks, ...oppPicks], teamsMap);
  const oppDepletion = analyzePoolDepletion(opponentKey, fearlessLocked, currentBans, [...ourPicks, ...oppPicks], teamsMap);

  const filledRoles = new Set();
  for (const pid of ourPicks) {
    const ch = CHAMP_MAP.get(pid);
    if (!ch) continue;
    const r = ch.roles.find((role) => !filledRoles.has(role)) || ch.roles[0];
    filledRoles.add(r);
  }

  let lookahead = null;
  const minimaxMap = new Map();

  if (mode === 'PICK') {
    lookahead = solveAdversarialLookahead({
      teamKey,
      opponentKey,
      teamsMap,
      fearlessLockedSet: fearlessLocked,
      currentBans,
      ourPicks,
      oppPicks,
      targetRole,
      maxDepth: Number(maxDepth) === 3 ? 3 : 4,
    });
    for (const c of lookahead.evaluatedCandidates) {
      minimaxMap.set(c.championId, c);
    }
  }

  const scored = [];
  for (const ch of CHAMPIONS) {
    if (usedNow.has(ch.id)) continue;
    if (targetRole && !ch.roles.includes(targetRole)) continue;

    if (mode === 'PICK') {
      const openRole = targetRole
        ? (filledRoles.has(targetRole) ? null : targetRole)
        : ch.roles.find((r) => !filledRoles.has(r));
      if (!openRole) continue;
      const role = openRole;

      // 1. Player Comfort (0..25)
      const inOurPool = ourTeam.roster[role]?.pool.includes(ch.id);
      const comfort = inOurPool ? 24 : 10.5;

      // 2. Counter Delta vs Opponent Picks (0..25)
      let counter = 12;
      for (const opp of oppPicks) {
        const oppCh = CHAMP_MAP.get(opp);
        if (ch.counters.includes(opp) || oppCh?.counteredBy.includes(ch.id)) counter += 6.5;
        if (ch.counteredBy.includes(opp) || oppCh?.counters.includes(ch.id)) counter -= 5.5;
      }
      counter = Math.max(0, Math.min(25, counter));

      // 3. Composition Synergy, Pro Synergy Pairs & Damage Balance (0..24)
      let synergy = 9.5;
      const matchedPairs = [];
      for (const ally of ourPicks) {
        const syn = lookupSynergyPair(ch.id, ally);
        if (syn) {
          synergy += syn.bonus;
          matchedPairs.push(syn);
        }
      }
      if (ourPicks.length >= 1 && ourProfile.apCount === 0 && ch.dmg === 'AP') synergy += 5.5;
      if (ourPicks.length >= 1 && ourProfile.adCount === 0 && ch.dmg === 'AD') synergy += 5.5;
      if (ourProfile.engageScore < 50 && (ch.tags.includes('engage') || ch.tags.includes('dive'))) synergy += 3.5;
      if (ch.flex && ourPicks.length <= 2) synergy += 2.5;
      synergy = Math.min(24, Number(synergy.toFixed(1)));

      // 4. Fearless Depletion Pinch Value (0..20)
      let pinch = 5.5;
      for (const r of ch.roles) {
        const oppRoleState = oppDepletion.byRole[r];
        if (oppRoleState && oppRoleState.remaining.includes(ch.id)) {
          pinch += oppRoleState.remaining.length <= 1 ? 14.5 : oppRoleState.remaining.length === 2 ? 12 : 6.5;
        }
      }
      pinch = Math.min(20, Number(pinch.toFixed(1)));

      // 5. Meta Winrate Baseline (0..10)
      const meta = Math.max(0, Math.min(10, Number(((ch.wr - 48) * 1.55).toFixed(1))));

      const naiveScore = Number((comfort + counter + synergy + pinch + meta).toFixed(1));
      const mmNode = minimaxMap.get(ch.id) || null;
      const finalScore = mmNode ? mmNode.minimaxScore : naiveScore;

      const reasons = [];
      if (mmNode?.isTrapPick && mmNode.trapWarning) {
        reasons.push(`⚠️ ${mmNode.trapWarning}`);
      }
      if (matchedPairs.length > 0) {
        reasons.push(`⚡ Synergy: ${matchedPairs.map((p) => `${p.pair.join('+')} (${p.label})`).join(', ')}`);
      }
      if (inOurPool) reasons.push(`Comfort S-tier for ${ourTeam.roster[role].player}`);
      if (counter >= 18) reasons.push('Strong matchup counter into opponent draft');
      if (pinch >= 17.5) reasons.push('PINCH! Collapses enemy remaining Fearless pool');
      if (ch.flex && ourPicks.length <= 2) reasons.push(`Flex threat (${ch.roles.join('/')})`);
      if (ourPicks.length >= 1 && ourProfile.apCount === 0 && ch.dmg === 'AP') reasons.push('Fixes team AP/AD damage split');
      if (mmNode?.ourFollowUpPunish?.synergyUnlocked && !mmNode.isTrapPick) {
        reasons.push(`Sets up Ply-3 ${mmNode.ourFollowUpPunish.name} (${mmNode.ourFollowUpPunish.synergyUnlocked})`);
      }

      scored.push({
        championId: ch.id,
        name: ch.name,
        role,
        dmg: ch.dmg,
        flex: ch.flex,
        score: finalScore,
        naiveScore,
        minimaxScore: mmNode ? mmNode.minimaxScore : null,
        winRateSwingPct: mmNode ? mmNode.winRateSwingPct : 0,
        isTrapPick: Boolean(mmNode?.isTrapPick),
        trapWarning: mmNode?.trapWarning || null,
        enemyBestReply: mmNode?.enemyBestReply || null,
        ourFollowUpPunish: mmNode?.ourFollowUpPunish || null,
        enemyFinalMitigation: mmNode?.enemyFinalMitigation || null,
        synergyPairs: matchedPairs.map((p) => ({ pair: p.pair, bonus: p.bonus, label: p.label })),
        breakdown: {
          comfort,
          counter: Number(counter.toFixed(1)),
          synergy,
          pinch,
          meta,
        },
        reasons,
      });
    } else {
      // BAN mode: Target enemy remaining comfort picks in roles with smallest pools, enemy synergy completers, or hard counters!
      let pinchVal = 5;
      let threatRole = ch.roles[0];
      for (const r of ch.roles) {
        const oppRoleState = oppDepletion.byRole[r];
        if (oppRoleState && oppRoleState.remaining.includes(ch.id)) {
          threatRole = r;
          pinchVal += oppRoleState.remaining.length <= 1 ? 42 : oppRoleState.remaining.length === 2 ? 34 : 18;
        }
      }
      let counterThreat = 8;
      for (const ours of ourPicks) {
        const ourCh = CHAMP_MAP.get(ours);
        if (ch.counters.includes(ours) || ourCh?.counteredBy.includes(ch.id)) counterThreat += 14;
      }
      let enemySynergyThreat = 0;
      const deniedSynergies = [];
      for (const oppId of oppPicks) {
        const syn = lookupSynergyPair(ch.id, oppId);
        if (syn) {
          enemySynergyThreat += syn.bonus * 1.8;
          deniedSynergies.push(syn);
        }
      }
      const metaThreat = (ch.wr - 49) * 3.8;
      const totalScore = Number(Math.min(99.5, pinchVal + counterThreat + enemySynergyThreat + metaThreat).toFixed(1));
      const reasons = [];
      if (pinchVal >= 35) reasons.push(`CRITICAL PINCH BAN: leaves ${oppTeam.roster[threatRole].player} with ≤1 comfort pick!`);
      if (deniedSynergies.length > 0) reasons.push(`Breaks enemy ${deniedSynergies[0].pair.join('+')} wombo (${deniedSynergies[0].label})`);
      if (counterThreat >= 22) reasons.push('Denies direct counter to Cloud9 locked champions');
      if (ch.flex) reasons.push(`Removes ${ch.roles.join('/')} flex ambiguity`);

      scored.push({
        championId: ch.id,
        name: ch.name,
        role: threatRole,
        dmg: ch.dmg,
        flex: ch.flex,
        score: totalScore,
        isTrapPick: false,
        reasons: reasons.length ? reasons : ['High meta priority denial'],
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Surface top 6 recommendations; if a Trap Pick was detected in the 3-ply search
  // and fell just outside top 6 due to its minimax penalty, include top 5 safe picks + top Trap Pick warning!
  let topRecommendations = scored.slice(0, 6);
  if (mode === 'PICK' && lookahead?.trapPicksDetected.length > 0) {
    const hasTrapInTop = topRecommendations.some((r) => r.isTrapPick);
    if (!hasTrapInTop) {
      const highestNaiveTrap = [...scored]
        .filter((r) => r.isTrapPick)
        .sort((a, b) => b.naiveScore - a.naiveScore)[0];
      if (highestNaiveTrap && topRecommendations.length === 6) {
        topRecommendations = [...topRecommendations.slice(0, 5), highestNaiveTrap];
      }
    }
  }

  const winProb = lookahead
    ? lookahead.baselineWinProbability
    : Number(
        Math.max(
          24,
          Math.min(
            82,
            51 +
              ((ourProfile.damageBalanceScore + ourProfile.engageScore + ourProfile.scalingScore + ourProfile.synergyBonus * 2) -
                (oppProfile.damageBalanceScore + oppProfile.engageScore + oppProfile.scalingScore + oppProfile.synergyBonus * 2)) *
                0.08 +
              (oppDepletion.criticalRoles - ourDepletion.criticalRoles) * 3.2
          )
        ).toFixed(1)
      );

  return {
    mode,
    teamKey,
    opponentKey,
    opponentProfile: {
      id: oppTeam.id,
      name: oppTeam.name,
      region: oppTeam.region,
      archetype: oppTeam.archetype || 'Pro Bo5 Opponent',
      scoutingSummary: oppTeam.scoutingSummary || '',
    },
    fearlessLockedCount: fearlessLocked.size,
    fearlessLocked: [...fearlessLocked],
    estimatedWinProbability: winProb,
    ourComp: ourProfile,
    oppComp: oppProfile,
    ourDepletion,
    oppDepletion,
    lookahead: lookahead
      ? {
          plyDepth: lookahead.plyDepth,
          alphaBetaEnabled: lookahead.alphaBetaEnabled,
          solveTimeMs: lookahead.solveTimeMs,
          nodesEvaluated: lookahead.nodesEvaluated,
          prunedNodes: lookahead.prunedNodes,
          totalTreeNodes: lookahead.totalTreeNodes,
          pruningEfficiencyPct: lookahead.pruningEfficiencyPct,
          baselineWinProbability: lookahead.baselineWinProbability,
          bestLine: lookahead.bestLine,
          trapPicksDetected: lookahead.trapPicksDetected,
        }
      : null,
    recommendations: topRecommendations,
  };
}

/**
 * Deterministic-seeded 500-run Monte Carlo Bo5 Hard Fearless Series Simulator.
 * Projects how current Game lockouts cascade into Game 4 & Game 5 comfort-pool collapse!
 */
export function simulateBo5MonteCarlo({
  teamKey = 'C9',
  opponentKey = 'OPP',
  teamsMap = TEAMS,
  priorGames = [],
  currentOurScore = 1,
  currentOppScore = 1,
  runs = 500,
}) {
  const ourTeam = teamsMap[teamKey] || TEAMS[teamKey];
  const oppTeam = teamsMap[opponentKey] || TEAMS[opponentKey];
  if (!ourTeam) throw new Error(`Unknown teamKey: ${teamKey}`);
  if (!oppTeam) throw new Error(`Unknown opponentKey: ${opponentKey}`);

  let seed = 20270112;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  const baseLocked = computeFearlessLockouts(priorGames);
  let seriesWins = 0;
  let reachedGame5 = 0;
  let oppCollapseEvents = 0;
  let ourCollapseEvents = 0;
  const gameWinAccumulator = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], 5: [0, 0] };

  for (let r = 0; r < runs; r++) {
    let wOur = currentOurScore;
    let wOpp = currentOppScore;
    const locked = new Set(baseLocked);
    let gameNum = priorGames.length + 1;

    while (wOur < 3 && wOpp < 3 && gameNum <= 5) {
      let ourComfort = 0;
      let oppComfort = 0;
      const ourPickedThisGame = [];
      const oppPickedThisGame = [];
      const pickedThisGame = [];

      for (const role of ROLES) {
        const ourRem = ourTeam.roster[role].pool.filter((id) => !locked.has(id) && !pickedThisGame.includes(id));
        if (ourRem.length > 0) {
          ourComfort++;
          const pick = ourRem[Math.floor(rand() * ourRem.length)];
          ourPickedThisGame.push(pick);
          pickedThisGame.push(pick);
        } else {
          ourCollapseEvents++;
        }

        const oppRem = oppTeam.roster[role].pool.filter((id) => !locked.has(id) && !pickedThisGame.includes(id));
        if (oppRem.length > 0) {
          oppComfort++;
          const pick = oppRem[Math.floor(rand() * oppRem.length)];
          oppPickedThisGame.push(pick);
          pickedThisGame.push(pick);
        } else {
          oppCollapseEvents++;
        }
      }

      for (const id of pickedThisGame) locked.add(id);

      const ourSyn = findTeamSynergies(ourPickedThisGame).totalBonus;
      const oppSyn = findTeamSynergies(oppPickedThisGame).totalBonus;
      const pWin = Math.max(
        0.20,
        Math.min(
          0.86,
          0.50 +
            (ourComfort - oppComfort) * 0.085 +
            (ourSyn - oppSyn) * 0.012 +
            (rand() - 0.5) * 0.10
        )
      );
      const won = rand() < pWin;
      if (gameWinAccumulator[gameNum]) {
        gameWinAccumulator[gameNum][0] += won ? 1 : 0;
        gameWinAccumulator[gameNum][1] += 1;
      }
      if (won) wOur++;
      else wOpp++;
      gameNum++;
    }
    if (gameNum > 5) reachedGame5++;
    if (wOur >= 3) seriesWins++;
  }

  const byGame = {};
  for (const [g, [w, n]] of Object.entries(gameWinAccumulator)) {
    if (Number(g) >= 3) {
      byGame[`game${g}`] = n > 0 ? Number(((w / n) * 100).toFixed(1)) : null;
    }
  }

  return {
    runs,
    opponentKey,
    opponentName: oppTeam.name,
    seriesWinProbability: Number(((seriesWins / runs) * 100).toFixed(1)),
    silverScrapesRatePct: Number(((reachedGame5 / runs) * 100).toFixed(1)),
    avgOppRoleCollapsesPerSeries: Number((oppCollapseEvents / runs).toFixed(2)),
    avgOurRoleCollapsesPerSeries: Number((ourCollapseEvents / runs).toFixed(2)),
    projectedGameWinRates: byGame,
  };
}
