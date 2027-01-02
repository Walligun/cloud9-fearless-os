/**
 * Cloud9 FearlessOS v4.5 — Stateful Bo5 Hard Fearless Series Progression Engine,
 * Role/Archetype Pool Depletion Alerts, Objective Tempo & Jungle Synergy Matrix,
 * and Coach Scrim Archive Draft JSON Import/Export.
 */
import { CHAMPIONS, TEAMS } from './grid-data.mjs';
import { findTeamSynergies, lookupSynergyPair } from './minimax-solver.mjs';
import { evaluateCompProfile, analyzePoolDepletion } from './fearless-engine.mjs';

const CHAMP_MAP = new Map(CHAMPIONS.map((c) => [c.id, c]));
const ROLES = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

const clamp = (v, min = 15, max = 99) => Math.round(Math.max(min, Math.min(max, v)));

/**
 * Curated pro-meta timing curve overrides for iconic tempo/objective/scaling picks.
 */
const TIMING_OVERRIDES = {
  Skarner: { early: 72, mid: 88, late: 78, objectiveControl: 95, engage: 92, poke: 32 },
  Maokai: { early: 64, mid: 84, late: 76, objectiveControl: 94, engage: 86, poke: 58 },
  Zyra: { early: 84, mid: 78, late: 62, objectiveControl: 92, engage: 44, poke: 88 },
  Kalista: { early: 95, mid: 76, late: 54, objectiveControl: 96, engage: 70, poke: 46 },
  Rumble: { early: 86, mid: 90, late: 72, objectiveControl: 90, engage: 72, poke: 66 },
  Nocturne: { early: 70, mid: 88, late: 64, objectiveControl: 84, engage: 92, poke: 28 },
  Caitlyn: { early: 88, mid: 70, late: 84, objectiveControl: 82, engage: 34, poke: 90 },
  Ziggs: { early: 78, mid: 84, late: 74, objectiveControl: 88, engage: 28, poke: 95 },
  Azir: { early: 58, mid: 82, late: 95, objectiveControl: 80, engage: 78, poke: 66 },
  Orianna: { early: 66, mid: 86, late: 90, objectiveControl: 82, engage: 74, poke: 70 },
  Jinx: { early: 48, mid: 76, late: 96, objectiveControl: 84, engage: 32, poke: 58 },
  Zeri: { early: 50, mid: 78, late: 95, objectiveControl: 76, engage: 40, poke: 56 },
  LeeSin: { early: 92, mid: 78, late: 52, objectiveControl: 80, engage: 80, poke: 34 },
  Vi: { early: 78, mid: 86, late: 62, objectiveControl: 82, engage: 94, poke: 26 },
  JarvanIV: { early: 84, mid: 86, late: 64, objectiveControl: 84, engage: 94, poke: 32 },
  Rell: { early: 74, mid: 86, late: 74, objectiveControl: 78, engage: 96, poke: 24 },
  Nautilus: { early: 82, mid: 80, late: 62, objectiveControl: 74, engage: 92, poke: 32 },
  Renekton: { early: 92, mid: 78, late: 52, objectiveControl: 72, engage: 76, poke: 26 },
  Jayce: { early: 88, mid: 84, late: 62, objectiveControl: 74, engage: 38, poke: 94 },
  Varus: { early: 82, mid: 80, late: 72, objectiveControl: 80, engage: 74, poke: 88 },
  Ashe: { early: 84, mid: 82, late: 76, objectiveControl: 82, engage: 84, poke: 68 },
  Xayah: { early: 62, mid: 80, late: 90, objectiveControl: 82, engage: 42, poke: 48 },
  Kaisa: { early: 60, mid: 84, late: 92, objectiveControl: 76, engage: 68, poke: 54 },
  Sejuani: { early: 68, mid: 82, late: 74, objectiveControl: 86, engage: 90, poke: 26 },
  Poppy: { early: 76, mid: 80, late: 68, objectiveControl: 82, engage: 68, poke: 26 },
  Hwei: { early: 68, mid: 84, late: 82, objectiveControl: 78, engage: 40, poke: 92 },
  Corki: { early: 78, mid: 82, late: 72, objectiveControl: 80, engage: 32, poke: 84 },
};

function deriveTimingCurve(ch) {
  if (TIMING_OVERRIDES[ch.id]) {
    return { ...TIMING_OVERRIDES[ch.id] };
  }
  const has = (tag) => ch.tags.includes(tag);
  const wrAdj = (ch.wr - 52) * 3.0;
  return {
    early: clamp(54 + (has('early') ? 24 : 0) + (has('skirmish') ? 10 : 0) + (has('scaling') ? -10 : 0) + wrAdj),
    mid: clamp(66 + (has('teamfight') ? 14 : 0) + (has('pick') ? 10 : 0) + (has('dive') ? 8 : 0) + wrAdj),
    late: clamp(56 + (has('scaling') ? 28 : 0) + (has('teamfight') ? 10 : 0) + (has('early') ? -8 : 0) + wrAdj),
    objectiveControl: clamp(58 + (has('objective') ? 26 : 0) + (has('vision') ? 10 : 0) + (has('teamfight') ? 8 : 0) + wrAdj),
    engage: clamp(38 + (has('engage') ? 40 : 0) + (has('dive') ? 18 : 0) + (has('pick') ? 14 : 0) + wrAdj * 0.5),
    poke: clamp(32 + (has('poke') ? 48 : 0) + (has('control') ? 16 : 0) + wrAdj * 0.5),
  };
}

export const CHAMPION_TIMING_CURVES = Object.fromEntries(
  CHAMPIONS.map((c) => [c.id, deriveTimingCurve(c)])
);

export function getChampionTimingCurve(id) {
  if (CHAMPION_TIMING_CURVES[id]) return CHAMPION_TIMING_CURVES[id];
  return { early: 60, mid: 65, late: 60, objectiveControl: 60, engage: 50, poke: 45 };
}

function summarizeSideCurves(pickIds = []) {
  const valid = pickIds.map((id) => ({ id, ch: CHAMP_MAP.get(id), curve: getChampionTimingCurve(id) })).filter((x) => x.ch);
  if (valid.length === 0) {
    return { count: 0, early: 50, mid: 50, late: 50, objectiveControl: 50, engage: 50, poke: 50 };
  }
  const avg = (k) => Math.round(valid.reduce((acc, x) => acc + x.curve[k], 0) / valid.length);
  return {
    count: valid.length,
    early: avg('early'),
    mid: avg('mid'),
    late: avg('late'),
    objectiveControl: avg('objectiveControl'),
    engage: avg('engage'),
    poke: avg('poke'),
  };
}

function computeSideJungleSynergy(pickIds = []) {
  const valid = pickIds.map((id) => CHAMP_MAP.get(id)).filter(Boolean);
  if (valid.length === 0) {
    return { jungler: null, score: 50, links: [] };
  }
  // Prefer dedicated JGL pick, else flex JGL pick
  const jungler =
    valid.find((c) => c.roles[0] === 'JGL') ||
    valid.find((c) => c.roles.includes('JGL')) ||
    null;

  if (!jungler) {
    return { jungler: null, score: 52, links: [] };
  }

  let score = 58;
  const links = [];
  const jTags = new Set(jungler.tags);
  const allies = valid.filter((c) => c.id !== jungler.id);

  for (const ally of allies) {
    const syn = lookupSynergyPair(jungler.id, ally.id);
    if (syn) {
      score += syn.bonus * 2.2;
      links.push({ pair: syn.pair, bonus: syn.bonus, label: syn.label });
    }
    if (ally.dmg !== jungler.dmg && (ally.roles.includes('MID') || ally.roles.includes('TOP'))) {
      score += 4.5; // Magic/Physical jungle-solo-lane split pressure
    }
    if ((jTags.has('engage') || jTags.has('dive')) && (ally.tags.includes('teamfight') || ally.tags.includes('dive') || ally.tags.includes('roam'))) {
      score += 3.2;
    }
    if (jTags.has('early') && ally.tags.includes('early')) {
      score += 3.0;
    }
    if (jTags.has('objective') && ally.tags.includes('poke')) {
      score += 2.6;
    }
  }

  return {
    jungler: { id: jungler.id, name: jungler.name, dmg: jungler.dmg },
    score: clamp(score, 35, 99),
    links,
  };
}

/**
 * Computes real Voidgrubs / Rift Herald / Dragon Soul / Baron Tempo Scores
 * plus Jungle Synergy Matrix directly from champion timing curves.
 */
export function computeObjectiveTempoMatrix({ bluePicks = [], redPicks = [] } = {}) {
  const b = summarizeSideCurves(bluePicks);
  const r = summarizeSideCurves(redPicks);
  const bJgl = computeSideJungleSynergy(bluePicks);
  const rJgl = computeSideJungleSynergy(redPicks);

  const scoreObjective = (s, jglScore, weights) =>
    clamp(
      s.early * weights.early +
        s.mid * weights.mid +
        s.late * weights.late +
        s.objectiveControl * weights.obj +
        s.engage * weights.eng +
        s.poke * weights.poke +
        jglScore * weights.jgl,
      20,
      98
    );

  const buildObj = (key, labelZh, labelEn, timeTag, weights) => {
    const blue = scoreObjective(b, bJgl.score, weights);
    const red = scoreObjective(r, rJgl.score, weights);
    const delta = blue - red;
    return {
      key,
      labelZh,
      labelEn,
      timeTag,
      blue,
      red,
      delta,
      favored: Math.abs(delta) <= 2 ? 'EVEN' : delta > 0 ? 'BLUE' : 'RED',
    };
  };

  const objectives = [
    buildObj('voidgrubs', '虛空幼蟲', 'Voidgrubs', '5:00', { early: 0.36, mid: 0.08, late: 0.0, obj: 0.24, eng: 0.14, poke: 0.04, jgl: 0.14 }),
    buildObj('riftHerald', '峽谷先鋒', 'Rift Herald', '14:00', { early: 0.22, mid: 0.28, late: 0.04, obj: 0.22, eng: 0.12, poke: 0.02, jgl: 0.10 }),
    buildObj('dragonSoul', '元素龍魂', 'Dragon Soul', '20–30m', { early: 0.08, mid: 0.26, late: 0.22, obj: 0.22, eng: 0.08, poke: 0.10, jgl: 0.04 }),
    buildObj('baron', '巴龍男爵', 'Baron Nashor', '25m+', { early: 0.02, mid: 0.16, late: 0.28, obj: 0.30, eng: 0.08, poke: 0.12, jgl: 0.04 }),
  ];

  return {
    blueCurves: b,
    redCurves: r,
    objectives,
    jungleSynergy: {
      blue: bJgl,
      red: rJgl,
      delta: bJgl.score - rJgl.score,
    },
  };
}

const ARCHETYPE_WATCHLIST = [
  {
    id: 'ENGAGE_SUP',
    labelZh: '開戰輔助 (Engage SUP)',
    labelEn: 'Engage Supports',
    match: (c) => c.roles[0] === 'SUP' && c.tags.includes('engage'),
  },
  {
    id: 'AP_JGL',
    labelZh: 'AP 打野 (AP JGL)',
    labelEn: 'AP Junglers',
    match: (c) => c.roles.includes('JGL') && c.dmg === 'AP',
  },
  {
    id: 'TANK_TOP',
    labelZh: '前排上路 (Frontline TOP)',
    labelEn: 'Frontline Tanks (TOP)',
    match: (c) => c.roles.includes('TOP') && c.tags.includes('frontline'),
  },
  {
    id: 'HYPERCARRY_BOT',
    labelZh: '後期大核 AD (Scaling BOT)',
    labelEn: 'Scaling Hypercarries',
    match: (c) => c.roles[0] === 'BOT' && c.tags.includes('scaling'),
  },
  {
    id: 'CONTROL_MID',
    labelZh: '控線法師 (Control MID)',
    labelEn: 'Control Mages (MID)',
    match: (c) => c.roles.includes('MID') && c.tags.includes('control'),
  },
];

/**
 * Computes Archetype Sub-Pool & Team Roster Role Pool Depletion Alerts across Bo5 progression.
 * Explicitly flags Game 3–5 warnings whenever Engage Supports / AP Junglers / comfort picks drop below 2!
 */
export function computeRolePoolDepletionAlerts({
  exhaustedChampions = [],
  currentBans = [],
  bluePicks = [],
  redPicks = [],
  teamKey = 'C9',
  opponentKey = 'OPP',
  gameNumber = 1,
  teamsMap = TEAMS,
} = {}) {
  const exhaustedSet = new Set(exhaustedChampions);
  const unavailable = new Set([...exhaustedSet, ...currentBans, ...bluePicks, ...redPicks]);

  const archetypeStatus = ARCHETYPE_WATCHLIST.map((arch) => {
    const all = CHAMPIONS.filter(arch.match);
    const remaining = all.filter((c) => !unavailable.has(c.id));
    const severity =
      remaining.length === 0 ? 'COLLAPSED' : remaining.length < 2 ? 'CRITICAL' : remaining.length === 2 ? 'WARNING' : 'HEALTHY';
    return {
      id: arch.id,
      labelZh: arch.labelZh,
      labelEn: arch.labelEn,
      total: all.length,
      remainingCount: remaining.length,
      remaining: remaining.map((c) => c.id),
      severity,
    };
  });

  const ourDep = analyzePoolDepletion(teamKey, exhaustedSet, currentBans, [...bluePicks, ...redPicks], teamsMap);
  const oppDep = analyzePoolDepletion(opponentKey, exhaustedSet, currentBans, [...bluePicks, ...redPicks], teamsMap);

  const alerts = [];
  for (const st of archetypeStatus) {
    if (st.remainingCount < 2) {
      alerts.push({
        scope: 'ARCHETYPE',
        id: st.id,
        severity: st.remainingCount === 0 ? 'COLLAPSED' : 'CRITICAL',
        remainingCount: st.remainingCount,
        remaining: st.remaining,
        messageZh: `G${gameNumber} 警報：${st.labelZh}僅餘 ${st.remainingCount} 隻可用！`,
        messageEn: `G${gameNumber} Alert: ${st.labelEn} down to ${st.remainingCount} legal pick(s)!`,
      });
    } else if (st.remainingCount === 2 && gameNumber >= 3) {
      alerts.push({
        scope: 'ARCHETYPE',
        id: st.id,
        severity: 'WARNING',
        remainingCount: st.remainingCount,
        remaining: st.remaining,
        messageZh: `G${gameNumber} 警戒：${st.labelZh}只剩 2 隻`,
        messageEn: `G${gameNumber} Watch: ${st.labelEn} at 2 remaining`,
      });
    }
  }

  for (const [sideLabel, dep] of [[teamKey, ourDep], [opponentKey, oppDep]]) {
    for (const role of ROLES) {
      const info = dep.byRole[role];
      if (info.remaining.length < 2) {
        alerts.push({
          scope: 'ROSTER',
          teamKey: sideLabel,
          id: `${sideLabel}_${role}`,
          severity: info.remaining.length === 0 ? 'COLLAPSED' : 'CRITICAL',
          remainingCount: info.remaining.length,
          remaining: info.remaining,
          messageZh: `${sideLabel} ${info.player} (${role}) 僅餘 ${info.remaining.length} 隻舒適角`,
          messageEn: `${sideLabel} ${info.player} (${role}) down to ${info.remaining.length} comfort pick(s)`,
        });
      }
    }
  }

  const order = { COLLAPSED: 0, CRITICAL: 1, WARNING: 2 };
  alerts.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9) || a.remainingCount - b.remainingCount);

  return {
    gameNumber,
    archetypes: archetypeStatus,
    ourDepletion: ourDep,
    oppDepletion: oppDep,
    alerts,
  };
}

/**
 * Computes Game 1 → Game 5 Win-Probability Trajectory across the Bo5 Hard Fearless Series.
 */
export function computeSeriesWinTrajectory({
  completedGames = [],
  exhaustedChampions = [],
  teamKey = 'C9',
  opponentKey = 'OPP',
  currentBluePicks = [],
  currentRedPicks = [],
  teamsMap = TEAMS,
} = {}) {
  const ourTeam = teamsMap[teamKey] || TEAMS.C9;
  const oppTeam = teamsMap[opponentKey] || TEAMS.OPP;
  const simLocked = new Set(exhaustedChampions);

  const trajectory = [];
  let blueWins = 0;
  let redWins = 0;
  const seen = new Set();

  for (const g of completedGames) {
    for (const id of [...(g.bluePicks || []), ...(g.redPicks || [])]) seen.add(id);
    const won = g.winner === teamKey;
    if (won) blueWins++;
    else redWins++;

    const ourComp = evaluateCompProfile(g.blueTeam === teamKey ? g.bluePicks : g.redPicks);
    const oppComp = evaluateCompProfile(g.blueTeam === teamKey ? g.redPicks : g.bluePicks);
    const estPct = won
      ? clamp(58 + (ourComp.synergyBonus - oppComp.synergyBonus) * 1.4, 54, 88)
      : clamp(42 + (ourComp.synergyBonus - oppComp.synergyBonus) * 1.4, 18, 46);

    trajectory.push({
      game: g.gameNumber,
      status: won ? 'WON' : 'LOST',
      winner: g.winner,
      winProb: estPct,
      scoreAfter: `${blueWins}-${redWins}`,
      exhaustedAfter: seen.size,
    });
  }

  // Project remaining games up to Game 5 based on pool depth + current live comp
  const nextGameStart = completedGames.length + 1;
  const workingSet = new Set([...seen, ...simLocked]);
  const liveObj = computeObjectiveTempoMatrix({ bluePicks: currentBluePicks, redPicks: currentRedPicks });
  const liveSynBlue = findTeamSynergies(currentBluePicks).totalBonus;
  const liveSynRed = findTeamSynergies(currentRedPicks).totalBonus;
  const liveTempoEdge =
    liveObj.objectives.reduce((acc, o) => acc + o.delta, 0) / liveObj.objectives.length;

  for (let g = nextGameStart; g <= 5; g++) {
    const ourDep = analyzePoolDepletion(teamKey, workingSet, [], g === nextGameStart ? [...currentBluePicks, ...currentRedPicks] : [], teamsMap);
    const oppDep = analyzePoolDepletion(opponentKey, workingSet, [], g === nextGameStart ? [...currentBluePicks, ...currentRedPicks] : [], teamsMap);
    const poolEdge = (oppDep.criticalRoles - ourDep.criticalRoles) * 4.5 + (oppDep.warningRoles - ourDep.warningRoles) * 1.8;
    const seriesMomentum = (blueWins - redWins) * 1.5;
    const compEdge = g === nextGameStart ? (liveTempoEdge * 0.35 + (liveSynBlue - liveSynRed) * 0.9) : 0;
    const projectedProb = clamp(50.5 + poolEdge + seriesMomentum + compEdge, 22, 86);

    trajectory.push({
      game: g,
      status: blueWins >= 3 || redWins >= 3 ? 'SKIPPED' : g === nextGameStart ? 'LIVE' : 'PROJECTED',
      winner: null,
      winProb: projectedProb,
      scoreAfter: `${blueWins}-${redWins}`,
      exhaustedAfter: Math.min(CHAMPIONS.length, workingSet.size + (g - nextGameStart + 1) * 10),
    });

    // Advance hypothetical exhaustion conservatively for G+1 projection (10 more unique champions removed)
    const addPool = [];
    for (const r of ROLES) {
      const a = ourTeam.roster[r].pool.find((id) => !workingSet.has(id) && !addPool.includes(id));
      if (a) addPool.push(a);
      const b = oppTeam.roster[r].pool.find((id) => !workingSet.has(id) && !addPool.includes(id));
      if (b) addPool.push(b);
    }
    for (const id of addPool) workingSet.add(id);
  }

  return trajectory;
}

function validateGameInput({ bluePicks, redPicks, bans = [], exhaustedSet, gameNumber }) {
  if (!Array.isArray(bluePicks) || bluePicks.length !== 5) {
    throw new Error(`Game ${gameNumber}: bluePicks must contain exactly 5 valid champions.`);
  }
  if (!Array.isArray(redPicks) || redPicks.length !== 5) {
    throw new Error(`Game ${gameNumber}: redPicks must contain exactly 5 valid champions.`);
  }
  const all10 = [...bluePicks, ...redPicks];
  const seen = new Set();
  for (const id of all10) {
    if (!CHAMP_MAP.has(id)) {
      throw new Error(`Game ${gameNumber}: unknown champion ID "${id}".`);
    }
    if (seen.has(id)) {
      throw new Error(`Game ${gameNumber}: duplicate champion "${id}" in the same game.`);
    }
    if (exhaustedSet.has(id)) {
      throw new Error(`Hard Fearless violation in Game ${gameNumber}: "${id}" is already exhausted!`);
    }
    seen.add(id);
  }
  const cleanBans = Array.isArray(bans) ? bans.filter((id) => CHAMP_MAP.has(id)) : [];
  return { bluePicks: [...bluePicks], redPicks: [...redPicks], bans: cleanBans };
}

/**
 * Stateful Bo5 Hard Fearless Series Manager (Game 1 → Game 5).
 */
export function createSeriesStateManager({ teamsMap = TEAMS, initialPriorGames = [] } = {}) {
  let state = {
    seriesId: `BO5-${Date.now().toString(36).toUpperCase()}`,
    teamKey: 'C9',
    opponentKey: 'OPP',
    completedGames: [],
    exhaustedChampions: [],
    score: { blue: 0, red: 0 },
    status: 'IN_PROGRESS',
    currentGame: 1,
    updatedAt: new Date().toISOString(),
  };

  function seed(priorGames = [], { teamKey = 'C9', opponentKey = 'OPP' } = {}) {
    state = {
      seriesId: `BO5-${Date.now().toString(36).toUpperCase()}`,
      teamKey,
      opponentKey,
      completedGames: [],
      exhaustedChampions: [],
      score: { blue: 0, red: 0 },
      status: 'IN_PROGRESS',
      currentGame: 1,
      updatedAt: new Date().toISOString(),
    };
    const exhaustedSet = new Set();
    for (const g of priorGames) {
      const gameNumber = state.completedGames.length + 1;
      const validated = validateGameInput({
        bluePicks: g.bluePicks,
        redPicks: g.redPicks,
        bans: g.bans || [],
        exhaustedSet,
        gameNumber,
      });
      const winner = g.winner === teamKey ? teamKey : opponentKey;
      const blueTeam = g.blueTeam || teamKey;
      const redTeam = g.redTeam || (blueTeam === teamKey ? opponentKey : teamKey);
      const lockedGame = {
        gameNumber,
        blueTeam,
        redTeam,
        winner,
        bluePicks: validated.bluePicks,
        redPicks: validated.redPicks,
        bans: validated.bans,
        lockedAt: g.lockedAt || new Date().toISOString(),
      };
      for (const id of [...validated.bluePicks, ...validated.redPicks]) {
        exhaustedSet.add(id);
      }
      state.completedGames.push(lockedGame);
      if (winner === teamKey) state.score.blue += 1;
      else state.score.red += 1;
    }
    state.exhaustedChampions = [...exhaustedSet];
    if (state.score.blue >= 3 || state.score.red >= 3 || state.completedGames.length >= 5) {
      state.status = 'COMPLETED';
      state.currentGame = state.completedGames.length;
    } else {
      state.status = 'IN_PROGRESS';
      state.currentGame = state.completedGames.length + 1;
    }
    state.updatedAt = new Date().toISOString();
  }

  if (initialPriorGames.length > 0) {
    seed(initialPriorGames);
  }

  function getState({
    teamKey = state.teamKey,
    opponentKey = state.opponentKey,
    currentBluePicks = [],
    currentRedPicks = [],
    currentBans = [],
  } = {}) {
    const tKey = teamsMap[teamKey] ? teamKey : state.teamKey;
    const oKey = teamsMap[opponentKey] ? opponentKey : state.opponentKey;
    const depletion = computeRolePoolDepletionAlerts({
      exhaustedChampions: state.exhaustedChampions,
      currentBans,
      bluePicks: currentBluePicks,
      redPicks: currentRedPicks,
      teamKey: tKey,
      opponentKey: oKey,
      gameNumber: state.currentGame,
      teamsMap,
    });
    const objectiveMatrix = computeObjectiveTempoMatrix({
      bluePicks: currentBluePicks,
      redPicks: currentRedPicks,
    });
    const winProbTrajectory = computeSeriesWinTrajectory({
      completedGames: state.completedGames,
      exhaustedChampions: state.exhaustedChampions,
      teamKey: tKey,
      opponentKey: oKey,
      currentBluePicks,
      currentRedPicks,
      teamsMap,
    });
    return {
      seriesId: state.seriesId,
      teamKey: tKey,
      opponentKey: oKey,
      status: state.status,
      currentGame: state.currentGame,
      score: { ...state.score },
      completedGames: state.completedGames.map((g) => ({ ...g })),
      exhaustedChampions: [...state.exhaustedChampions],
      exhaustedCount: state.exhaustedChampions.length,
      roleDepletionAlerts: depletion.alerts,
      archetypePools: depletion.archetypes,
      winProbTrajectory,
      objectiveMatrix,
      updatedAt: state.updatedAt,
    };
  }

  function lockGame({
    bluePicks,
    redPicks,
    bans = [],
    winner = null,
    teamKey = state.teamKey,
    opponentKey = state.opponentKey,
    blueTeam = teamKey,
    redTeam = opponentKey,
  } = {}) {
    if (state.status === 'COMPLETED' || state.completedGames.length >= 5) {
      throw new Error('Bo5 series is already COMPLETED. Reset series to start a new Bo5.');
    }
    const exhaustedSet = new Set(state.exhaustedChampions);
    const gameNumber = state.completedGames.length + 1;
    const validated = validateGameInput({
      bluePicks,
      redPicks,
      bans,
      exhaustedSet,
      gameNumber,
    });

    // If winner is omitted, infer cleanly from objective tempo + comp synergy curve edge
    let resolvedWinner = winner;
    if (resolvedWinner !== teamKey && resolvedWinner !== opponentKey && resolvedWinner !== 'BLUE' && resolvedWinner !== 'RED') {
      const obj = computeObjectiveTempoMatrix({ bluePicks: validated.bluePicks, redPicks: validated.redPicks });
      const avgDelta = obj.objectives.reduce((acc, o) => acc + o.delta, 0) / obj.objectives.length;
      resolvedWinner = avgDelta >= 0 ? blueTeam : redTeam;
    } else if (resolvedWinner === 'BLUE') {
      resolvedWinner = blueTeam;
    } else if (resolvedWinner === 'RED') {
      resolvedWinner = redTeam;
    }

    const record = {
      gameNumber,
      blueTeam,
      redTeam,
      winner: resolvedWinner,
      bluePicks: validated.bluePicks,
      redPicks: validated.redPicks,
      bans: validated.bans,
      lockedAt: new Date().toISOString(),
    };

    for (const id of [...validated.bluePicks, ...validated.redPicks]) {
      exhaustedSet.add(id);
    }

    state.teamKey = teamKey;
    state.opponentKey = opponentKey;
    state.completedGames.push(record);
    state.exhaustedChampions = [...exhaustedSet];
    if (resolvedWinner === teamKey) state.score.blue += 1;
    else state.score.red += 1;

    if (state.score.blue >= 3 || state.score.red >= 3 || state.completedGames.length >= 5) {
      state.status = 'COMPLETED';
      state.currentGame = state.completedGames.length;
    } else {
      state.status = 'IN_PROGRESS';
      state.currentGame = state.completedGames.length + 1;
    }
    state.updatedAt = new Date().toISOString();

    return {
      ok: true,
      lockedGame: record,
      series: getState({ teamKey, opponentKey }),
    };
  }

  function exportDraftJson({ currentBluePicks = [], currentRedPicks = [], currentBans = [] } = {}) {
    return {
      schemaVersion: 'fearless-os-draft/v4.5',
      exportedAt: new Date().toISOString(),
      seriesId: state.seriesId,
      teamKey: state.teamKey,
      opponentKey: state.opponentKey,
      score: { ...state.score },
      status: state.status,
      completedGames: state.completedGames.map((g) => ({ ...g })),
      exhaustedChampions: [...state.exhaustedChampions],
      currentDraft: {
        bluePicks: [...currentBluePicks],
        redPicks: [...currentRedPicks],
        bans: [...currentBans],
      },
    };
  }

  function importDraftJson(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('Invalid Draft JSON: expected an object.');
    }
    const rawGames = Array.isArray(payload.completedGames)
      ? payload.completedGames
      : Array.isArray(payload.priorGames)
        ? payload.priorGames
        : null;
    if (!rawGames) {
      throw new Error('Draft JSON must include a `completedGames` (or `priorGames`) array.');
    }
    if (rawGames.length > 5) {
      throw new Error('Bo5 Draft JSON cannot contain more than 5 completed games.');
    }
    const teamKey = typeof payload.teamKey === 'string' && teamsMap[payload.teamKey] ? payload.teamKey : 'C9';
    const opponentKey = typeof payload.opponentKey === 'string' && teamsMap[payload.opponentKey] ? payload.opponentKey : 'OPP';

    // Validate atomically before mutating state
    const testExhausted = new Set();
    rawGames.forEach((g, idx) => {
      validateGameInput({
        bluePicks: g.bluePicks,
        redPicks: g.redPicks,
        bans: g.bans || [],
        exhaustedSet: testExhausted,
        gameNumber: idx + 1,
      });
      for (const id of [...g.bluePicks, ...g.redPicks]) testExhausted.add(id);
    });

    seed(rawGames, { teamKey, opponentKey });

    const rawDraft = payload.currentDraft && typeof payload.currentDraft === 'object' ? payload.currentDraft : {};
    const validNotExhausted = (arr) =>
      Array.isArray(arr)
        ? [...new Set(arr.filter((id) => CHAMP_MAP.has(id) && !testExhausted.has(id)))].slice(0, 10)
        : [];
    const currentDraft = {
      bluePicks: validNotExhausted(rawDraft.bluePicks).slice(0, 5),
      redPicks: validNotExhausted(rawDraft.redPicks).slice(0, 5),
      bans: validNotExhausted(rawDraft.bans),
    };

    return {
      ok: true,
      currentDraft,
      series: getState({
        teamKey,
        opponentKey,
        currentBluePicks: currentDraft.bluePicks,
        currentRedPicks: currentDraft.redPicks,
        currentBans: currentDraft.bans,
      }),
    };
  }

  function reset({ teamKey = 'C9', opponentKey = 'OPP', seedGames = [] } = {}) {
    seed(Array.isArray(seedGames) ? seedGames : [], {
      teamKey: teamsMap[teamKey] ? teamKey : 'C9',
      opponentKey: teamsMap[opponentKey] ? opponentKey : 'OPP',
    });
    return {
      ok: true,
      series: getState({ teamKey: state.teamKey, opponentKey: state.opponentKey }),
    };
  }

  return { getState, lockGame, exportDraftJson, importDraftJson, reset };
}
