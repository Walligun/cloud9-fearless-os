/**
 * Cloud9 FearlessOS v2.0 — Coach Scrim Replay & GRID Series State JSON Importer
 *
 * Allows Cloud9 coaches & analysts to paste either:
 *   1. Coach Scrim Block JSON (`opponentName`, `roster`, `priorGames`)
 *   2. Official GRID Esports `seriesState` JSON (`seriesState.games[].teams[].players[].character`)
 * Dynamically updates opponent comfort pools and prior Hard Fearless lockouts in real time.
 */
import { CHAMPIONS, TEAMS } from './grid-data.mjs';

const ROLES = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

const NORMALIZED_CHAMP_LOOKUP = new Map();
for (const c of CHAMPIONS) {
  const normId = c.id.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normName = c.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  NORMALIZED_CHAMP_LOOKUP.set(normId, c.id);
  NORMALIZED_CHAMP_LOOKUP.set(normName, c.id);
}

export function resolveChampionId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return NORMALIZED_CHAMP_LOOKUP.get(cleaned) || null;
}

const DEFAULT_FALLBACK_POOLS = {
  TOP: ['KSante', 'Rumble', 'Ornn', 'Gnar'],
  JGL: ['Vi', 'Sejuani', 'Skarner', 'Maokai'],
  MID: ['Orianna', 'Azir', 'Ahri', 'Sylas'],
  BOT: ['Varus', 'Ashe', 'Kaisa', 'Xayah'],
  SUP: ['Rell', 'Rakan', 'Nautilus', 'Renata'],
};

/**
 * Parses & normalizes a Coach Scrim JSON or GRID `seriesState` JSON payload,
 * registering the imported opponent directly into `teamsMap` (default `TEAMS`).
 */
export function importScrimPayload(payload, teamsMap = TEAMS) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Invalid scrim JSON: expected a JSON object with roster, priorGames, or seriesState.');
  }

  const unrecognizedChampions = [];
  let teamKey = 'CUSTOM_SCRIM';
  let opponentName = 'Imported Scrim Opponent';
  let region = 'Custom Scrim Block';
  let archetype = 'Imported Scrim Tendency Profile';
  const extractedPriorGames = [];
  const observedOppPoolByRole = { TOP: new Set(), JGL: new Set(), MID: new Set(), BOT: new Set(), SUP: new Set() };
  const observedOppPlayers = {};

  // Format A: Official GRID Esports `seriesState` JSON
  if (payload.seriesState && typeof payload.seriesState === 'object') {
    const ss = payload.seriesState;
    if (ss.opponentTeam?.name) opponentName = String(ss.opponentTeam.name).slice(0, 64);
    if (ss.opponentTeam?.region) region = String(ss.opponentTeam.region).slice(0, 48);
    if (ss.opponentTeam?.archetype) archetype = String(ss.opponentTeam.archetype).slice(0, 96);
    if (payload.opponentKey) teamKey = String(payload.opponentKey).replace(/[^A-Z0-9_]/gi, '_').toUpperCase();

    const games = Array.isArray(ss.games) ? ss.games : [];
    if (games.length === 0 && !payload.roster) {
      throw new Error('GRID seriesState payload must contain at least 1 game in seriesState.games[].');
    }

    games.forEach((g, idx) => {
      const teams = Array.isArray(g.teams) ? g.teams : [];
      if (teams.length < 2) return;
      const c9Idx = teams.findIndex((t) => /cloud9|\bc9\b/i.test(t.name || ''));
      const ourSideIdx = c9Idx >= 0 ? c9Idx : 0;
      const oppSideIdx = ourSideIdx === 0 ? 1 : 0;
      const oppSide = teams[oppSideIdx];
      if (!ss.opponentTeam?.name && oppSide?.name) opponentName = String(oppSide.name).slice(0, 64);

      const extractPicks = (teamObj, recordOppPool) => {
        const picks = [];
        const players = Array.isArray(teamObj?.players) ? teamObj.players : [];
        players.forEach((p, pIdx) => {
          const rawChar = p?.character?.id || p?.character?.name || p?.champion;
          const cid = resolveChampionId(rawChar);
          if (!cid) {
            if (rawChar) unrecognizedChampions.push(String(rawChar));
            return;
          }
          picks.push(cid);
          if (recordOppPool) {
            const roleGuess = ROLES.includes(String(p.role || '').toUpperCase())
              ? String(p.role).toUpperCase()
              : ROLES[pIdx] || 'MID';
            observedOppPoolByRole[roleGuess].add(cid);
            if (p.name) observedOppPlayers[roleGuess] = String(p.name).slice(0, 32);
          }
        });
        return picks;
      };

      const blueIsOur = ourSideIdx === 0;
      const ourGamePicks = extractPicks(teams[ourSideIdx], false);
      const oppGamePicks = extractPicks(teams[oppSideIdx], true);

      extractedPriorGames.push({
        gameNumber: Number(g.sequenceNumber || idx + 1),
        winner: teams[ourSideIdx]?.won ? 'C9' : teamKey,
        blueTeam: blueIsOur ? 'C9' : teamKey,
        redTeam: blueIsOur ? teamKey : 'C9',
        bluePicks: blueIsOur ? ourGamePicks : oppGamePicks,
        redPicks: blueIsOur ? oppGamePicks : ourGamePicks,
      });
    });
  } else {
    // Format B: Coach Scrim Block JSON (`roster` and/or `priorGames`)
    const hasRoster = payload.roster && typeof payload.roster === 'object';
    const hasPrior = Array.isArray(payload.priorGames) && payload.priorGames.length > 0;
    if (!hasRoster && !hasPrior) {
      throw new Error('Scrim payload requires at least a `roster` object, `priorGames` array, or `seriesState` object.');
    }
    if (payload.opponentKey) teamKey = String(payload.opponentKey).replace(/[^A-Z0-9_]/gi, '_').toUpperCase();
    if (teamKey === 'C9') teamKey = 'CUSTOM_SCRIM';
    if (payload.opponentName) opponentName = String(payload.opponentName).slice(0, 64);
    if (payload.region) region = String(payload.region).slice(0, 48);
    if (payload.archetype) archetype = String(payload.archetype).slice(0, 96);

    if (hasPrior) {
      payload.priorGames.forEach((g, idx) => {
        const normList = (arr) => {
          const out = [];
          for (const raw of Array.isArray(arr) ? arr : []) {
            const cid = resolveChampionId(String(raw));
            if (cid) out.push(cid);
            else if (raw) unrecognizedChampions.push(String(raw));
          }
          return out;
        };
        const bluePicks = normList(g.bluePicks);
        const redPicks = normList(g.redPicks);
        const oppPicksInGame = g.blueTeam === 'C9' ? redPicks : bluePicks;
        oppPicksInGame.forEach((cid, rIdx) => {
          const role = ROLES[rIdx];
          if (role) observedOppPoolByRole[role].add(cid);
        });
        extractedPriorGames.push({
          gameNumber: Number(g.gameNumber || idx + 1),
          winner: g.winner === 'C9' ? 'C9' : teamKey,
          blueTeam: g.blueTeam === 'C9' ? 'C9' : teamKey,
          redTeam: g.redTeam === 'C9' ? 'C9' : teamKey,
          bluePicks,
          redPicks,
        });
      });
    }
  }

  // Build normalized 5-role roster combining explicit `payload.roster` + observed scrim picks + smart role padding
  const normalizedRoster = {};
  let totalComfortChamps = 0;

  for (const role of ROLES) {
    const rawRole = payload.roster?.[role];
    const explicitPool = [];
    if (Array.isArray(rawRole?.pool)) {
      for (const item of rawRole.pool) {
        const cid = resolveChampionId(String(item));
        if (cid && !explicitPool.includes(cid)) explicitPool.push(cid);
        else if (!cid && item) unrecognizedChampions.push(String(item));
      }
    } else if (Array.isArray(rawRole)) {
      for (const item of rawRole) {
        const cid = resolveChampionId(String(item));
        if (cid && !explicitPool.includes(cid)) explicitPool.push(cid);
      }
    }

    for (const obsId of observedOppPoolByRole[role]) {
      if (!explicitPool.includes(obsId)) explicitPool.push(obsId);
    }

    // Ensure at least 3 champions per role so partial 1-game GRID imports still model realistic pro pools
    if (explicitPool.length < 3) {
      for (const fb of DEFAULT_FALLBACK_POOLS[role]) {
        if (!explicitPool.includes(fb)) explicitPool.push(fb);
        if (explicitPool.length >= 4) break;
      }
    }

    const playerName =
      (typeof rawRole?.player === 'string' && rawRole.player.trim()) ||
      observedOppPlayers[role] ||
      `Scrim ${role}`;

    normalizedRoster[role] = {
      player: playerName,
      pool: explicitPool,
    };
    totalComfortChamps += explicitPool.length;
  }

  const lockedSet = new Set();
  for (const g of extractedPriorGames) {
    for (const id of [...g.bluePicks, ...g.redPicks]) lockedSet.add(id);
  }

  const importedTeam = {
    id: teamKey,
    name: opponentName,
    region,
    archetype,
    scoutingSummary: `Live imported scrim profile (${extractedPriorGames.length} prior game(s), ${lockedSet.size} Hard Fearless lockouts, ${totalComfortChamps} comfort picks mapped).`,
    gridTeamId: payload.seriesState?.opponentTeam?.id || `grid-custom-${teamKey.toLowerCase()}`,
    isCustomScrim: true,
    roster: normalizedRoster,
  };

  teamsMap[teamKey] = importedTeam;

  const estimatedPrepMinutesSaved = Math.max(45, extractedPriorGames.length * 40 + totalComfortChamps * 3);

  return {
    ok: true,
    teamKey,
    team: importedTeam,
    priorGames: extractedPriorGames,
    fearlessLocked: [...lockedSet],
    fearlessLockedCount: lockedSet.size,
    unrecognizedChampions,
    estimatedPrepMinutesSaved,
    summary: `Imported ${opponentName}: ${extractedPriorGames.length} game(s), ${lockedSet.size} Fearless lockouts & ${totalComfortChamps} role comfort picks (~${estimatedPrepMinutesSaved} min analyst prep saved).`,
  };
}
