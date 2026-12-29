/**
 * Cloud9 FearlessOS v3.0 — Dynamic Fearless Phase-1 & Phase-2 Pinch-Ban Planner
 *
 * Computes optimal sequential Phase-1 (3 Bans: B1–B3) and Phase-2 (2 Bans: B4–B5) sequences
 * that maximize opponent role-pool collapse probability across Games 3–5 while proactively
 * breaking legal enemy Pro Synergy wombo pairs (`Vi+Ahri`, `Kalista+Renata`, `Orianna+Rell`, etc.).
 */
import { CHAMPIONS, PRO_SYNERGIES, TEAMS } from './grid-data.mjs';
import { computeFearlessLockouts, analyzePoolDepletion } from './fearless-engine.mjs';

const CHAMP_MAP = new Map(CHAMPIONS.map((c) => [c.id, c]));
const ROLES = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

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

/**
 * Estimates probability (%) that the opponent suffers severe comfort-pool collapse
 * across the remaining Games 3–5 of a Hard Fearless Bo5, calibrated across all 5 roles
 * so pinching additional roles consistently surfaces measurable marginal collapse gain.
 */
function estimateSeriesCollapseProbability(oppDepletion, remainingGamesCount) {
  const gamesFactor = Math.max(1, Math.min(3, remainingGamesCount));
  let totalRolePressure = 0;
  let zeroRoles = 0;
  let criticalRoles = 0;

  for (const role of ROLES) {
    const rem = oppDepletion.byRole[role].remaining.length;
    if (rem === 0) {
      zeroRoles++;
      criticalRoles++;
      totalRolePressure += 0.96;
    } else if (rem === 1) {
      criticalRoles++;
      totalRolePressure += gamesFactor >= 2 ? 0.62 : 0.48;
    } else if (rem === 2) {
      totalRolePressure += gamesFactor >= 3 ? 0.34 : gamesFactor === 2 ? 0.24 : 0.14;
    } else if (rem === 3) {
      totalRolePressure += gamesFactor >= 3 ? 0.12 : 0.07;
    } else {
      totalRolePressure += 0.03;
    }
  }

  // Smoothly maps 5-role depletion pressure + multi-role collapse cascades into [6%, 98.5%]
  const meanPressure = totalRolePressure / ROLES.length;
  const multiCollapseBoost = zeroRoles * 4.5 + Math.max(0, criticalRoles - 1) * 2.5;
  const rawPct = 8.0 + meanPressure * 72.0 + multiCollapseBoost;
  return Number(Math.min(98.5, Math.max(6.0, rawPct)).toFixed(1));
}

/**
 * Finds all currently legal Pro Synergy pairs involving `champId` where the opponent can
 * realistically assemble the combo (either half already picked by opp, or both halves still legal
 * and at least one is in the opponent's remaining comfort pool).
 */
function findThreatenedEnemySynergies(champId, oppTeam, oppPicks, unavailableSet, oppOpenRoles) {
  const oppComfortAll = new Set(ROLES.flatMap((r) => oppTeam.roster[r].pool));
  const oppPickedSet = new Set(oppPicks);
  const directCompleters = [];
  const proactivePairs = [];

  for (const syn of PRO_SYNERGIES) {
    const [a, b] = syn.pair;
    if (a !== champId && b !== champId) continue;
    const partnerId = a === champId ? b : a;

    // Case 1: Opponent ALREADY picked partnerId -> banning champId directly breaks an active wombo!
    if (oppPickedSet.has(partnerId)) {
      directCompleters.push({ ...syn, partnerId, activeWombo: true });
      continue;
    }

    // Case 2: Both halves are still legal and unbanned, and opponent plays them in open roles
    if (!unavailableSet.has(partnerId)) {
      const partnerCh = CHAMP_MAP.get(partnerId);
      const partnerFitsOpen = partnerCh ? partnerCh.roles.some((r) => oppOpenRoles.has(r)) : false;
      const inOppPoolCount = (oppComfortAll.has(champId) ? 1 : 0) + (oppComfortAll.has(partnerId) ? 1 : 0);
      if (partnerFitsOpen && inOppPoolCount >= 1) {
        proactivePairs.push({ ...syn, partnerId, activeWombo: false, inOppPoolCount });
      }
    }
  }

  return { directCompleters, proactivePairs };
}

function selectBestSequentialBan({
  phase,
  slotLabel,
  teamKey,
  opponentKey,
  teamsMap,
  ourTeam,
  oppTeam,
  fearlessLocked,
  workingBans,
  ourPicks,
  oppPicks,
  oppFilledRoles,
  usedRolesInPhase,
}) {
  const unavailable = new Set([...fearlessLocked, ...workingBans, ...ourPicks, ...oppPicks]);
  const oppDepletion = analyzePoolDepletion(opponentKey, fearlessLocked, workingBans, [...ourPicks, ...oppPicks], teamsMap);
  const ourDepletion = analyzePoolDepletion(teamKey, fearlessLocked, workingBans, [...ourPicks, ...oppPicks], teamsMap);

  const oppOpenRoles = new Set(ROLES.filter((r) => !oppFilledRoles.has(r)));
  const candidates = [];

  for (const ch of CHAMPIONS) {
    if (unavailable.has(ch.id)) continue;

    // Determine primary target role on the opponent roster
    let targetRole = ch.roles.find((r) => oppOpenRoles.has(r) && oppDepletion.byRole[r].remaining.includes(ch.id));
    if (!targetRole) {
      targetRole = ch.roles.find((r) => oppOpenRoles.has(r)) || ch.roles[0];
    }

    const oppRoleAlreadyFilled = oppFilledRoles.has(targetRole) && !ch.roles.some((r) => oppOpenRoles.has(r));
    // In Phase 2, skip champions whose roles are all already locked by the opponent unless they directly counter C9 as flex
    if (phase === 2 && oppRoleAlreadyFilled) continue;

    // 1. Role-Pool Collapse Pinch Value (0..48)
    let pinchVal = 4;
    let oppRemBefore = oppDepletion.byRole[targetRole]?.remaining.length ?? 0;
    let inOppComfort = false;
    for (const r of ch.roles) {
      if (oppFilledRoles.has(r)) continue;
      const roleState = oppDepletion.byRole[r];
      if (roleState && roleState.remaining.includes(ch.id)) {
        inOppComfort = true;
        targetRole = r;
        oppRemBefore = roleState.remaining.length;
        if (roleState.remaining.length === 1) {
          // Immediately triggers FULL ROLE COLLAPSE (1 -> 0)!
          pinchVal = Math.max(pinchVal, phase === 1 ? 46 : 44);
        } else if (roleState.remaining.length === 2) {
          pinchVal = Math.max(pinchVal, phase === 1 ? 37 : 34);
        } else if (roleState.remaining.length === 3) {
          pinchVal = Math.max(pinchVal, 24);
        } else {
          pinchVal = Math.max(pinchVal, 15);
        }
      }
    }

    // Encourage pinching an already-thin role to 0 in Phase 1, or diversifying across vulnerable roles
    const sameRoleBonus =
      inOppComfort && oppRemBefore === 1
        ? 6
        : inOppComfort && usedRolesInPhase.has(targetRole) && oppRemBefore === 2
          ? 3
          : 0;

    // 2. Pro Synergy Denial (0..32)
    const { directCompleters, proactivePairs } = findThreatenedEnemySynergies(
      ch.id,
      oppTeam,
      oppPicks,
      unavailable,
      oppOpenRoles
    );

    let synergyDenialVal = 0;
    const synergiesDenied = [];
    for (const syn of directCompleters) {
      synergyDenialVal += syn.bonus * (phase === 2 ? 3.4 : 2.5);
      synergiesDenied.push({ pair: syn.pair, bonus: syn.bonus, label: syn.label, activeWombo: true });
    }
    for (const syn of proactivePairs) {
      const weight = syn.inOppPoolCount >= 2 ? 1.85 : 1.05;
      synergyDenialVal += syn.bonus * weight * (phase === 1 ? 1.15 : 0.8);
      synergiesDenied.push({ pair: syn.pair, bonus: syn.bonus, label: syn.label, activeWombo: false });
    }
    synergyDenialVal = Math.min(34, Number(synergyDenialVal.toFixed(1)));

    // 3. Direct Counter Denial against Cloud9's locked picks (especially strong in Phase 2!)
    let counterDenialVal = 0;
    const countersOurPicks = [];
    for (const ours of ourPicks) {
      const ourCh = CHAMP_MAP.get(ours);
      if (ch.counters.includes(ours) || ourCh?.counteredBy.includes(ch.id)) {
        counterDenialVal += phase === 2 ? 16 : 10;
        countersOurPicks.push(ours);
      }
    }
    counterDenialVal = Math.min(28, counterDenialVal);

    // 4. Flex Ambiguity & Meta Threat (0..14)
    const flexBonus = ch.flex ? (phase === 1 ? 5.5 : 3.0) : 0;
    const metaThreat = Math.max(0, Number(((ch.wr - 49.5) * 2.4).toFixed(1)));

    // 5. Self-Pinch Guard: avoid banning Cloud9's own last comfort pick unless mandatory
    let selfPinchPenalty = 0;
    for (const r of ch.roles) {
      const ourRoleState = ourDepletion.byRole[r];
      if (ourRoleState && ourRoleState.remaining.includes(ch.id) && ourRoleState.remaining.length <= 2) {
        selfPinchPenalty = Math.max(selfPinchPenalty, ourRoleState.remaining.length <= 1 ? 10 : 4);
      }
    }

    const totalScore = Number(
      Math.max(
        10,
        Math.min(
          99.5,
          pinchVal + sameRoleBonus + synergyDenialVal + counterDenialVal + flexBonus + metaThreat - selfPinchPenalty
        )
      ).toFixed(1)
    );

    const oppRemAfter = inOppComfort ? Math.max(0, oppRemBefore - 1) : oppRemBefore;
    const causesRoleCollapse = inOppComfort && oppRemAfter <= 1;
    const targetPlayer = oppTeam.roster[targetRole]?.player || `Opp ${targetRole}`;

    const reasons = [];
    if (inOppComfort && oppRemAfter === 0) {
      reasons.push(`FULL POOL COLLAPSE: Erases ${targetPlayer}'s final comfort ${targetRole} pick (1→0)!`);
    } else if (inOppComfort && oppRemAfter === 1) {
      reasons.push(`CRITICAL PINCH: Drops ${targetPlayer} (${targetRole}) to 1 remaining comfort pick (2→1)`);
    } else if (inOppComfort) {
      reasons.push(`Thins ${targetPlayer}'s ${targetRole} Fearless comfort pool (${oppRemBefore}→${oppRemAfter})`);
    }

    if (directCompleters.length > 0) {
      reasons.push(
        `Breaks ACTIVE enemy wombo: ${directCompleters[0].pair.join('+')} (${directCompleters[0].label})`
      );
    } else if (proactivePairs.length > 0) {
      reasons.push(`Denies enemy ${proactivePairs[0].pair.join('+')} synergy (${proactivePairs[0].label})`);
    }

    if (countersOurPicks.length > 0) {
      reasons.push(`Protects C9 ${countersOurPicks.join('/')} from direct counter`);
    }
    if (ch.flex) {
      reasons.push(`Eliminates ${ch.roles.join('/')} flex ambiguity`);
    }

    candidates.push({
      slot: slotLabel,
      phase,
      championId: ch.id,
      name: ch.name,
      dmg: ch.dmg,
      flex: ch.flex,
      targetRole,
      targetPlayer,
      score: totalScore,
      inOppComfort,
      oppRemainingBefore: oppRemBefore,
      oppRemainingAfter: oppRemAfter,
      causesRoleCollapse,
      synergiesDenied: synergiesDenied.slice(0, 2),
      countersOurPicks,
      reasons: reasons.length ? reasons : ['High pro-meta priority denial'],
    });
  }

  candidates.sort((a, b) => b.score - a.score || (b.causesRoleCollapse ? 1 : 0) - (a.causesRoleCollapse ? 1 : 0));
  return candidates[0] || null;
}

/**
 * Computes optimal Fearless Phase-1 (3 Bans) and Phase-2 (2 Bans) sequence.
 */
export function planFearlessBans({
  teamKey = 'C9',
  opponentKey = 'OPP',
  teamsMap = TEAMS,
  priorGames = [],
  currentBans = [],
  ourPicks = [],
  oppPicks = [],
}) {
  const ourTeam = teamsMap[teamKey] || TEAMS.C9;
  const oppTeam = teamsMap[opponentKey] || TEAMS.OPP;
  if (!ourTeam) throw new Error(`Unknown teamKey: ${teamKey}`);
  if (!oppTeam) throw new Error(`Unknown opponentKey: ${opponentKey}`);

  const fearlessLocked = computeFearlessLockouts(priorGames);
  const gameNumber = priorGames.length + 1;
  const remainingGames = Math.max(1, 5 - priorGames.length);

  const oppFilledRoles = assignFilledRoles(oppPicks);
  const baseDep = analyzePoolDepletion(opponentKey, fearlessLocked, currentBans, [...ourPicks, ...oppPicks], teamsMap);
  const baselineCollapseProbPct = estimateSeriesCollapseProbability(baseDep, remainingGames);

  const workingBans = [...currentBans];
  const phase1Bans = [];
  const phase2Bans = [];
  const usedRolesP1 = new Set();
  const usedRolesP2 = new Set();

  // Phase 1: 3 Sequential Bans (B1, B2, B3)
  for (let i = 0; i < 3; i++) {
    const pick = selectBestSequentialBan({
      phase: 1,
      slotLabel: `B${i + 1}`,
      teamKey,
      opponentKey,
      teamsMap,
      ourTeam,
      oppTeam,
      fearlessLocked,
      workingBans,
      ourPicks,
      oppPicks,
      oppFilledRoles,
      usedRolesInPhase: usedRolesP1,
    });
    if (!pick) break;
    phase1Bans.push(pick);
    workingBans.push(pick.championId);
    usedRolesP1.add(pick.targetRole);
  }

  const afterP1Dep = analyzePoolDepletion(opponentKey, fearlessLocked, workingBans, [...ourPicks, ...oppPicks], teamsMap);
  const afterPhase1CollapseProbPct = estimateSeriesCollapseProbability(afterP1Dep, remainingGames);

  // Phase 2: 2 Sequential Adaptive Bans (B4, B5)
  for (let i = 0; i < 2; i++) {
    const pick = selectBestSequentialBan({
      phase: 2,
      slotLabel: `B${i + 4}`,
      teamKey,
      opponentKey,
      teamsMap,
      ourTeam,
      oppTeam,
      fearlessLocked,
      workingBans,
      ourPicks,
      oppPicks,
      oppFilledRoles,
      usedRolesInPhase: usedRolesP2,
    });
    if (!pick) break;
    phase2Bans.push(pick);
    workingBans.push(pick.championId);
    usedRolesP2.add(pick.targetRole);
  }

  const afterP2Dep = analyzePoolDepletion(opponentKey, fearlessLocked, workingBans, [...ourPicks, ...oppPicks], teamsMap);
  const afterPhase2CollapseProbPct = estimateSeriesCollapseProbability(afterP2Dep, remainingGames);

  // Collect deduplicated denied synergies across all 5 bans
  const deniedMap = new Map();
  for (const ban of [...phase1Bans, ...phase2Bans]) {
    for (const syn of ban.synergiesDenied) {
      const key = [...syn.pair].sort().join('+');
      if (!deniedMap.has(key)) {
        deniedMap.set(key, { ...syn, deniedBy: ban.championId, deniedByName: ban.name, phase: ban.phase });
      }
    }
  }
  const synergiesDenied = [...deniedMap.values()];

  const perRoleImpact = {};
  let collapsedRolesCount = 0;
  for (const role of ROLES) {
    const b = baseDep.byRole[role];
    const a = afterP2Dep.byRole[role];
    if (a.remaining.length === 0) collapsedRolesCount++;
    perRoleImpact[role] = {
      player: b.player,
      before: b.remaining.length,
      after: a.remaining.length,
      riskBefore: b.risk,
      riskAfter: a.remaining.length === 0 ? 'COLLAPSED' : a.risk,
      remainingAfter: a.remaining,
    };
  }

  const collapseGainPct = Number((afterPhase2CollapseProbPct - baselineCollapseProbPct).toFixed(1));
  const p1Names = phase1Bans.map((b) => b.name).join(', ');
  const p2Names = phase2Bans.map((b) => b.name).join(', ');
  const topSynNote =
    synergiesDenied.length > 0
      ? ` Breaks ${synergiesDenied.length} enemy synergy pair(s) incl. ${synergiesDenied[0].pair.join('+')}.`
      : '';

  return {
    teamKey,
    opponentKey,
    opponentName: oppTeam.name,
    gameNumber,
    fearlessLockedCount: fearlessLocked.size,
    phase1Bans,
    phase2Bans,
    allPlannedBans: [...phase1Bans, ...phase2Bans].map((b) => b.championId),
    synergiesDenied,
    collapseProjection: {
      baselineCriticalRoles: baseDep.criticalRoles,
      afterPhase1CriticalRoles: afterP1Dep.criticalRoles,
      afterPhase2CriticalRoles: afterP2Dep.criticalRoles,
      collapsedRolesCount,
      baselineCollapseProbPct,
      afterPhase1CollapseProbPct,
      afterPhase2CollapseProbPct,
      collapseGainPct,
      perRoleImpact,
    },
    coachSummary: `Phase-1 [${p1Names}] → Phase-2 [${p2Names}] elevates ${oppTeam.name} Game 3–5 role-collapse risk from ${baselineCollapseProbPct}% to ${afterPhase2CollapseProbPct}% (+${collapseGainPct}%).${topSynNote}`,
  };
}
