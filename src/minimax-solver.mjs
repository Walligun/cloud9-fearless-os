/**
 * Cloud9 FearlessOS v2.0 — 3-Ply Adversarial Minimax Draft Lookahead Solver
 *
 * Deterministic, <25 ms game-tree search (`Ply 1: C9 Lock X -> Ply 2: Enemy Best Reply Y -> Ply 3: C9 Optimal Punish Z`).
 * - Evaluates legal Hard Fearless transitions with beam pruning.
 * - Flags "TRAP PICKS" where a superficially high-scoring 1-ply pick exposes a devastating legal enemy counter-response.
 * - Computes Expected Win-Rate Swing (`+Δ%`) for every candidate pick.
 */
import { performance } from 'node:perf_hooks';
import { CHAMPIONS, PRO_SYNERGIES, TEAMS } from './grid-data.mjs';

const CHAMP_MAP = new Map(CHAMPIONS.map((c) => [c.id, c]));
const ROLES = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

const SYNERGY_INDEX = new Map();
for (const syn of PRO_SYNERGIES) {
  const [a, b] = syn.pair;
  const key1 = `${a}|${b}`;
  const key2 = `${b}|${a}`;
  SYNERGY_INDEX.set(key1, syn);
  SYNERGY_INDEX.set(key2, syn);
}

export function lookupSynergyPair(idA, idB) {
  return SYNERGY_INDEX.get(`${idA}|${idB}`) || null;
}

export function findTeamSynergies(pickIds = []) {
  const active = [];
  let totalBonus = 0;
  for (let i = 0; i < pickIds.length; i++) {
    for (let j = i + 1; j < pickIds.length; j++) {
      const syn = lookupSynergyPair(pickIds[i], pickIds[j]);
      if (syn) {
        active.push(syn);
        totalBonus += syn.bonus;
      }
    }
  }
  return { active, totalBonus: Number(totalBonus.toFixed(1)) };
}

function assignFilledRoles(pickIds = []) {
  const filled = new Set();
  for (const pid of pickIds) {
    const ch = CHAMP_MAP.get(pid);
    if (!ch) continue;
    const availRole = ch.roles.find((r) => !filled.has(r)) || ch.roles[0];
    filled.add(availRole);
  }
  return filled;
}

function quickCompMetrics(pickIds = []) {
  let ad = 0, ap = 0, engage = 0, scaling = 0, early = 0, peel = 0;
  for (const id of pickIds) {
    const c = CHAMP_MAP.get(id);
    if (!c) continue;
    if (c.dmg === 'AD') ad++;
    else if (c.dmg === 'AP') ap++;
    else { ad += 0.5; ap += 0.5; }
    if (c.tags.includes('engage') || c.tags.includes('dive')) engage++;
    if (c.tags.includes('scaling') || c.tags.includes('teamfight')) scaling++;
    if (c.tags.includes('early') || c.tags.includes('skirmish')) early++;
    if (c.tags.includes('peel') || c.tags.includes('anti-dive') || c.tags.includes('frontline')) peel++;
  }
  const dmgBalance = pickIds.length >= 2 ? (ad > 0 && ap > 0 ? 100 : 48) : 80;
  const { totalBonus } = findTeamSynergies(pickIds);
  return {
    count: pickIds.length,
    ad,
    ap,
    dmgBalance,
    engage: Math.min(100, engage * 32),
    scaling: Math.min(100, scaling * 32),
    early: Math.min(100, early * 32),
    peel: Math.min(100, peel * 32),
    synergyBonus: totalBonus,
  };
}

function countRemainingComfort(team, unavailableSet) {
  const byRole = {};
  let criticalRoles = 0;
  for (const role of ROLES) {
    const pool = team.roster[role]?.pool || [];
    const rem = pool.filter((id) => !unavailableSet.has(id));
    byRole[role] = rem;
    if (rem.length <= 1) criticalRoles++;
  }
  return { byRole, criticalRoles };
}

/**
 * Evaluates full board win probability for `ourPicks` vs `oppPicks` accounting for:
 * - 5-axis comp structure + damage balance
 * - Pairwise matchup counters across all locked champions
 * - Active Pro Synergy combos (`PRO_SYNERGIES`)
 * - Comfort pool adherence & opponent Fearless pool collapses
 */
export function evaluateBoardWinProbability({
  ourTeam,
  oppTeam,
  ourPicks,
  oppPicks,
  unavailableSet,
}) {
  const ourComp = quickCompMetrics(ourPicks);
  const oppComp = quickCompMetrics(oppPicks);

  let matchupNet = 0;
  for (const oId of ourPicks) {
    const oc = CHAMP_MAP.get(oId);
    if (!oc) continue;
    for (const eId of oppPicks) {
      if (oc.counters.includes(eId)) matchupNet += 3.2;
      if (oc.counteredBy.includes(eId)) matchupNet -= 3.2;
    }
  }

  let ourComfortHits = 0;
  for (const oId of ourPicks) {
    const inAnyRole = ROLES.some((r) => ourTeam.roster[r]?.pool.includes(oId));
    if (inAnyRole) ourComfortHits++;
  }
  let oppComfortHits = 0;
  for (const eId of oppPicks) {
    const inAnyRole = ROLES.some((r) => oppTeam.roster[r]?.pool.includes(eId));
    if (inAnyRole) oppComfortHits++;
  }

  const ourDep = countRemainingComfort(ourTeam, unavailableSet);
  const oppDep = countRemainingComfort(oppTeam, unavailableSet);

  const compStructDelta =
    ((ourComp.dmgBalance + ourComp.engage * 0.75 + ourComp.scaling * 0.7 + ourComp.peel * 0.6) -
     (oppComp.dmgBalance + oppComp.engage * 0.75 + oppComp.scaling * 0.7 + oppComp.peel * 0.6)) * 0.045;

  const synergyDelta = (ourComp.synergyBonus - oppComp.synergyBonus) * 0.42;
  const comfortDelta = (ourComfortHits - oppComfortHits) * 1.35;
  const collapseDelta = (oppDep.criticalRoles - ourDep.criticalRoles) * 2.4;

  const rawWinProb = 51.0 + compStructDelta + matchupNet + synergyDelta + comfortDelta + collapseDelta;
  return Number(Math.max(22.0, Math.min(84.0, rawWinProb)).toFixed(1));
}

/**
 * Scores a 1-ply action for `actingTeam` against `defendingTeam`.
 */
function scoreSingleAction({
  ch,
  role,
  actingTeam,
  defendingTeam,
  actingPicks,
  defendingPicks,
  defendingRemainingByRole,
  focalEnemyPickId = null,
}) {
  const inPool = actingTeam.roster[role]?.pool.includes(ch.id);
  const comfort = inPool ? 24 : 10.5;

  let counter = 12;
  let countersFocal = false;
  for (const enemyId of defendingPicks) {
    const enemyCh = CHAMP_MAP.get(enemyId);
    const hitsEnemy = ch.counters.includes(enemyId) || Boolean(enemyCh?.counteredBy.includes(ch.id));
    const hurtByEnemy = ch.counteredBy.includes(enemyId) || Boolean(enemyCh?.counters.includes(ch.id));
    if (hitsEnemy) {
      counter += enemyId === focalEnemyPickId ? 10.5 : 6.5;
      if (enemyId === focalEnemyPickId) countersFocal = true;
    }
    if (hurtByEnemy) counter -= 6.0;
  }
  counter = Math.max(0, Math.min(28, counter));

  const comp = quickCompMetrics(actingPicks);
  let synergy = 9.5;
  const unlockedSynergies = [];
  for (const allyId of actingPicks) {
    const syn = lookupSynergyPair(ch.id, allyId);
    if (syn) {
      synergy += syn.bonus;
      unlockedSynergies.push(syn);
    }
  }
  if (actingPicks.length >= 1 && comp.ap === 0 && ch.dmg === 'AP') synergy += 5.5;
  if (actingPicks.length >= 1 && comp.ad === 0 && ch.dmg === 'AD') synergy += 5.5;
  if (comp.engage < 45 && (ch.tags.includes('engage') || ch.tags.includes('dive'))) synergy += 3.5;
  if (comp.peel < 35 && (ch.tags.includes('peel') || ch.tags.includes('frontline'))) synergy += 2.5;
  if (ch.flex && actingPicks.length <= 2) synergy += 2.5;
  synergy = Math.min(24, Number(synergy.toFixed(1)));

  let pinch = 5.5;
  for (const r of ch.roles) {
    const rem = defendingRemainingByRole[r] || [];
    if (rem.includes(ch.id)) {
      pinch += rem.length <= 1 ? 14.5 : rem.length === 2 ? 11.5 : 6.0;
    }
  }
  pinch = Math.min(20, Number(pinch.toFixed(1)));

  const meta = Math.max(0, Math.min(10, Number(((ch.wr - 48) * 1.55).toFixed(1))));
  const score = Number((comfort + counter + synergy + pinch + meta).toFixed(1));

  return {
    score,
    inPool,
    countersFocal,
    unlockedSynergies,
    breakdown: { comfort, counter: Number(counter.toFixed(1)), synergy, pinch, meta },
  };
}

/**
 * Runs 3-Ply Adversarial Minimax Draft Lookahead (`C9 Pick X -> Enemy Best Reply Y -> C9 Follow-up Punish Z`).
 */
export function solveAdversarialLookahead({
  teamKey = 'C9',
  opponentKey = 'OPP',
  teamsMap = TEAMS,
  fearlessLockedSet = new Set(),
  currentBans = [],
  ourPicks = [],
  oppPicks = [],
  targetRole = null,
  ply1Beam = 14,
  ply2Beam = 8,
  ply3Beam = 6,
}) {
  const t0 = performance.now();
  const ourTeam = teamsMap[teamKey] || TEAMS.C9;
  const oppTeam = teamsMap[opponentKey] || TEAMS.OPP;

  const baseUnavailable = new Set([...fearlessLockedSet, ...currentBans, ...ourPicks, ...oppPicks]);
  const baselineWinProbability = evaluateBoardWinProbability({
    ourTeam,
    oppTeam,
    ourPicks,
    oppPicks,
    unavailableSet: baseUnavailable,
  });

  const ourFilled = assignFilledRoles(ourPicks);
  const oppFilledBase = assignFilledRoles(oppPicks);
  const oppRemBase = countRemainingComfort(oppTeam, baseUnavailable).byRole;

  let nodesEvaluated = 0;

  // Gather Ply-1 legal candidates for Cloud9
  const ply1Raw = [];
  for (const ch of CHAMPIONS) {
    if (baseUnavailable.has(ch.id)) continue;
    if (targetRole && !ch.roles.includes(targetRole)) continue;
    const openRole = targetRole
      ? (ourFilled.has(targetRole) ? null : targetRole)
      : ch.roles.find((r) => !ourFilled.has(r));
    if (!openRole) continue;

    nodesEvaluated++;
    const eval1 = scoreSingleAction({
      ch,
      role: openRole,
      actingTeam: ourTeam,
      defendingTeam: oppTeam,
      actingPicks: ourPicks,
      defendingPicks: oppPicks,
      defendingRemainingByRole: oppRemBase,
    });
    ply1Raw.push({ ch, role: openRole, eval1 });
  }

  ply1Raw.sort((a, b) => b.eval1.score - a.eval1.score);
  const ply1Candidates = ply1Raw.slice(0, ply1Beam);

  const evaluatedCandidates = [];

  for (const candX of ply1Candidates) {
    const xId = candX.ch.id;
    const ourPicksAfterX = [...ourPicks, xId];
    const unavailAfterX = new Set([...baseUnavailable, xId]);

    // PLY 2 (MIN): Opponent searches for their strongest legal counter-response Y
    let bestEnemyReply = null;
    if (oppPicks.length < 5) {
      const ourRemAfterX = countRemainingComfort(ourTeam, unavailAfterX).byRole;
      const ply2Raw = [];
      for (const oppCh of CHAMPIONS) {
        if (unavailAfterX.has(oppCh.id)) continue;
        const oppRole = oppCh.roles.find((r) => !oppFilledBase.has(r));
        if (!oppRole) continue;
        nodesEvaluated++;
        const eval2 = scoreSingleAction({
          ch: oppCh,
          role: oppRole,
          actingTeam: oppTeam,
          defendingTeam: ourTeam,
          actingPicks: oppPicks,
          defendingPicks: ourPicksAfterX,
          defendingRemainingByRole: ourRemAfterX,
          focalEnemyPickId: xId,
        });
        ply2Raw.push({ ch: oppCh, role: oppRole, eval2 });
      }
      ply2Raw.sort((a, b) => b.eval2.score - a.eval2.score);
      const topEnemyReplies = ply2Raw.slice(0, ply2Beam);

      // Opponent picks Y that minimizes Cloud9's post-Ply-3 minimax value (combined with high realistic opponent priority)
      let worstForC9Objective = Infinity;

      for (const candY of topEnemyReplies) {
        const yId = candY.ch.id;
        const oppPicksAfterY = [...oppPicks, yId];
        const unavailAfterXY = new Set([...unavailAfterX, yId]);

        // PLY 3 (MAX): Cloud9 finds optimal legal follow-up punish Z
        let bestFollowUp = null;
        const ourFilledAfterX = assignFilledRoles(ourPicksAfterX);

        if (ourPicksAfterX.length < 5) {
          const oppRemAfterXY = countRemainingComfort(oppTeam, unavailAfterXY).byRole;
          const ply3Raw = [];
          for (const zCh of CHAMPIONS) {
            if (unavailAfterXY.has(zCh.id)) continue;
            const zRole = zCh.roles.find((r) => !ourFilledAfterX.has(r));
            if (!zRole) continue;
            nodesEvaluated++;
            const eval3 = scoreSingleAction({
              ch: zCh,
              role: zRole,
              actingTeam: ourTeam,
              defendingTeam: oppTeam,
              actingPicks: ourPicksAfterX,
              defendingPicks: oppPicksAfterY,
              defendingRemainingByRole: oppRemAfterXY,
              focalEnemyPickId: yId,
            });
            ply3Raw.push({ ch: zCh, role: zRole, eval3 });
          }
          ply3Raw.sort((a, b) => b.eval3.score - a.eval3.score);
          const topPunishes = ply3Raw.slice(0, ply3Beam);

          let bestLeafWinProb = -Infinity;
          for (const candZ of topPunishes) {
            const ourPicksAfterXZ = [...ourPicksAfterX, candZ.ch.id];
            const unavailAfterXYZ = new Set([...unavailAfterXY, candZ.ch.id]);
            const leafWinProb = evaluateBoardWinProbability({
              ourTeam,
              oppTeam,
              ourPicks: ourPicksAfterXZ,
              oppPicks: oppPicksAfterY,
              unavailableSet: unavailAfterXYZ,
            });
            const combinedLeafUtility = leafWinProb + candZ.eval3.score * 0.18;
            if (combinedLeafUtility > bestLeafWinProb) {
              bestLeafWinProb = combinedLeafUtility;
              const synLabel = candZ.eval3.unlockedSynergies[0]?.label || null;
              bestFollowUp = {
                championId: candZ.ch.id,
                name: candZ.ch.name,
                role: candZ.role,
                score: candZ.eval3.score,
                leafWinProb,
                countersEnemyReply: candZ.eval3.countersFocal,
                synergyUnlocked: synLabel,
                reason: candZ.eval3.countersFocal
                  ? `Punishes ${candY.ch.name}${synLabel ? ` + ${synLabel}` : ''}`
                  : synLabel
                    ? `Unlocks ${synLabel}`
                    : `High-value ${candZ.role} follow-up (${candZ.eval3.inPool ? 'C9 Comfort' : 'Meta Flex'})`,
              };
            }
          }
        }

        const branchWinProb = bestFollowUp
          ? bestFollowUp.leafWinProb
          : evaluateBoardWinProbability({
              ourTeam,
              oppTeam,
              ourPicks: ourPicksAfterX,
              oppPicks: oppPicksAfterY,
              unavailableSet: unavailAfterXY,
            });

        // Opponent balances realistic draft priority (eval2.score) with minimizing C9 win probability
        const c9BranchObjective = branchWinProb - candY.eval2.score * 0.22;
        if (c9BranchObjective < worstForC9Objective) {
          worstForC9Objective = c9BranchObjective;
          const oppSyn = candY.eval2.unlockedSynergies[0]?.label || null;
          const player = oppTeam.roster[candY.role]?.player || `Opp ${candY.role}`;
          bestEnemyReply = {
            championId: yId,
            name: candY.ch.name,
            role: candY.role,
            player,
            score: candY.eval2.score,
            isDirectCounter: candY.eval2.countersFocal,
            inOppComfort: candY.eval2.inPool,
            branchWinProb,
            followUp: bestFollowUp,
            reason: candY.eval2.countersFocal
              ? `Direct hard-counter to ${candX.ch.name}${candY.eval2.inPool ? ` (${player} comfort!)` : ''}`
              : oppSyn
                ? `Unlocks enemy ${oppSyn}`
                : candY.eval2.inPool
                  ? `Secures ${player}'s highest-priority comfort ${candY.role}`
                  : `Highest-threat meta ${candY.role} answer`,
          };
        }
      }
    }

    const terminalWinProb = bestEnemyReply
      ? bestEnemyReply.branchWinProb
      : evaluateBoardWinProbability({
          ourTeam,
          oppTeam,
          ourPicks: ourPicksAfterX,
          oppPicks,
          unavailableSet: unavailAfterX,
        });

    const naiveScore = candX.eval1.score;
    const enemyScore = bestEnemyReply ? bestEnemyReply.score : 50;
    const followScore = bestEnemyReply?.followUp ? bestEnemyReply.followUp.score : naiveScore * 0.85;

    // Trap-Pick Detection:
    // A superficially appealing pick (`naiveScore >= 52`) that allows a legal direct hard-counter Y
    // where Y is either an opponent comfort pick or high-severity counter punish (>= 63) not fully neutralized by Z.
    const directCounterExposed = Boolean(bestEnemyReply?.isDirectCounter);
    const severeEnemyPunish =
      directCounterExposed &&
      (bestEnemyReply.inOppComfort || enemyScore >= 63.5) &&
      candX.eval1.breakdown.pinch < 17;
    const isTrapPick = naiveScore >= 52 && severeEnemyPunish;

    const trapPenalty = isTrapPick ? 10.5 : 0;
    const minimaxScore = Number(
      Math.max(
        18,
        Math.min(
          99.5,
          naiveScore + (followScore - enemyScore) * 0.28 + (terminalWinProb - baselineWinProbability) * 0.75 - trapPenalty
        )
      ).toFixed(1)
    );

    const adjustedWinProb = isTrapPick
      ? Number(Math.max(22, terminalWinProb - 3.2).toFixed(1))
      : terminalWinProb;
    const winRateSwingPct = Number((adjustedWinProb - baselineWinProbability).toFixed(1));

    const trapWarning = isTrapPick
      ? `TRAP PICK: Blind ${candX.ch.name} exposes ${bestEnemyReply.player}'s ${bestEnemyReply.name} counter-pick (${winRateSwingPct >= 0 ? '+' : ''}${winRateSwingPct}% WR swing)!`
      : null;

    evaluatedCandidates.push({
      championId: xId,
      name: candX.ch.name,
      role: candX.role,
      dmg: candX.ch.dmg,
      flex: candX.ch.flex,
      naiveScore,
      minimaxScore,
      projectedWinProb: adjustedWinProb,
      winRateSwingPct,
      isTrapPick,
      trapWarning,
      unlockedSynergies: candX.eval1.unlockedSynergies,
      breakdown: candX.eval1.breakdown,
      inOurPool: candX.eval1.inPool,
      enemyBestReply: bestEnemyReply
        ? {
            championId: bestEnemyReply.championId,
            name: bestEnemyReply.name,
            role: bestEnemyReply.role,
            player: bestEnemyReply.player,
            score: bestEnemyReply.score,
            isDirectCounter: bestEnemyReply.isDirectCounter,
            inOppComfort: bestEnemyReply.inOppComfort,
            reason: bestEnemyReply.reason,
          }
        : null,
      ourFollowUpPunish: bestEnemyReply?.followUp || null,
    });
  }

  evaluatedCandidates.sort((a, b) => b.minimaxScore - a.minimaxScore);
  const trapPicksDetected = evaluatedCandidates.filter((c) => c.isTrapPick);
  const solveTimeMs = Number((performance.now() - t0).toFixed(2));

  return {
    plyDepth: 3,
    solveTimeMs,
    nodesEvaluated,
    baselineWinProbability,
    bestLine: evaluatedCandidates[0] || null,
    trapPicksDetected,
    evaluatedCandidates,
  };
}
