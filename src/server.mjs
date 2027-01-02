import http from 'node:http';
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
} from './grid-data.mjs';
import {
  computeFearlessLockouts,
  recommendDraftActions,
  simulateBo5MonteCarlo,
} from './fearless-engine.mjs';
import { solveAdversarialLookahead } from './minimax-solver.mjs';
import { planFearlessBans } from './ban-planner.mjs';
import { generateCoachDossier } from './dossier-exporter.mjs';
import { importScrimPayload } from './scrim-importer.mjs';
import { fetchGridScoutingSnapshot } from './grid-client.mjs';
import {
  createSeriesStateManager,
  computeObjectiveTempoMatrix,
  CHAMPION_TIMING_CURVES,
} from './series-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MAX_BODY_BYTES = 262_144; // 256 KB DoS guard
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

export function createFearlessServer(options = {}) {
  const seriesManager = createSeriesStateManager({
    teamsMap: TEAMS,
    initialPriorGames: Array.isArray(options.initialPriorGames) ? options.initialPriorGames : [],
  });

  async function readJson(req) {
    const chunks = [];
    let total = 0;
    for await (const c of req) {
      total += c.length;
      if (total > MAX_BODY_BYTES) {
        const err = new Error('Payload too large (max 256 KB)');
        err.statusCode = 413;
        throw err;
      }
      chunks.push(c);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      const err = new Error('Malformed JSON payload');
      err.statusCode = 400;
      throw err;
    }
  }

  function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...SEC_HEADERS });
    res.end(JSON.stringify(data));
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        service: 'cloud9-fearless-os',
        version: '4.5.0',
        champions: CHAMPIONS.length,
        synergies: PRO_SYNERGIES.length,
        maxMinimaxDepth: 4,
        seriesGame: seriesManager.getState().currentGame,
        exhaustedCount: seriesManager.getState().exhaustedCount,
      });
    }

    if (url.pathname === '/api/bootstrap' && req.method === 'GET') {
      const gridStatus = await fetchGridScoutingSnapshot({ teamKey: 'C9' });
      return sendJson(res, 200, {
        version: '4.5.0',
        gridMode: gridStatus.source,
        gridStatus,
        champions: CHAMPIONS,
        timingCurves: CHAMPION_TIMING_CURVES,
        synergies: PRO_SYNERGIES,
        teams: TEAMS,
        series: seriesManager.getState(),
        samplePriorGames: SAMPLE_GRID_PRIOR_GAMES,
        extendedGame3Sample: EXTENDED_GAME_3_SAMPLE,
        sampleScrimPayloads: SAMPLE_SCRIM_PAYLOADS,
      });
    }

    // ===== v4.5 Stateful Bo5 Hard Fearless Series Progression Endpoints =====
    if ((url.pathname === '/api/series' || url.pathname === '/api/series/state') && req.method === 'GET') {
      return sendJson(res, 200, seriesManager.getState({
        teamKey: url.searchParams.get('teamKey') || undefined,
        opponentKey: url.searchParams.get('opponentKey') || undefined,
      }));
    }

    if (url.pathname === '/api/series/state' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        return sendJson(res, 200, seriesManager.getState({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          currentBluePicks: Array.isArray(body.bluePicks) ? body.bluePicks : [],
          currentRedPicks: Array.isArray(body.redPicks) ? body.redPicks : [],
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
        }));
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/series/lock-game' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const locked = seriesManager.lockGame({
          bluePicks: body.bluePicks,
          redPicks: body.redPicks,
          bans: body.bans || body.currentBans || [],
          winner: body.winner || null,
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
        });
        return sendJson(res, 200, locked);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/series/objective-matrix' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const matrix = computeObjectiveTempoMatrix({
          bluePicks: Array.isArray(body.bluePicks) ? body.bluePicks : [],
          redPicks: Array.isArray(body.redPicks) ? body.redPicks : [],
        });
        return sendJson(res, 200, matrix);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/series/export' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const draftJson = seriesManager.exportDraftJson({
          currentBluePicks: Array.isArray(body.bluePicks) ? body.bluePicks : [],
          currentRedPicks: Array.isArray(body.redPicks) ? body.redPicks : [],
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
        });
        return sendJson(res, 200, draftJson);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/series/import' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const payload = body?.draft && typeof body.draft === 'object' ? body.draft : body;
        const imported = seriesManager.importDraftJson(payload);
        return sendJson(res, 200, imported);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/series/reset' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const resetRes = seriesManager.reset({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          seedGames: Array.isArray(body.seedGames) ? body.seedGames : [],
        });
        return sendJson(res, 200, resetRes);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/recommend' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const result = recommendDraftActions({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          priorGames: Array.isArray(body.priorGames) ? body.priorGames : [],
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
          ourPicks: Array.isArray(body.ourPicks) ? body.ourPicks : [],
          oppPicks: Array.isArray(body.oppPicks) ? body.oppPicks : [],
          mode: body.mode === 'BAN' ? 'BAN' : 'PICK',
          targetRole: body.targetRole || null,
          maxDepth: Number(body.maxDepth) === 3 ? 3 : 4,
        });
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/minimax' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const locked = computeFearlessLockouts(Array.isArray(body.priorGames) ? body.priorGames : []);
        const lookahead = solveAdversarialLookahead({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          teamsMap: TEAMS,
          fearlessLockedSet: locked,
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
          ourPicks: Array.isArray(body.ourPicks) ? body.ourPicks : [],
          oppPicks: Array.isArray(body.oppPicks) ? body.oppPicks : [],
          targetRole: body.targetRole || null,
          maxDepth: Number(body.maxDepth) === 3 ? 3 : 4,
        });
        return sendJson(res, 200, lookahead);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/ban-plan' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const plan = planFearlessBans({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          teamsMap: TEAMS,
          priorGames: Array.isArray(body.priorGames) ? body.priorGames : [],
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
          ourPicks: Array.isArray(body.ourPicks) ? body.ourPicks : [],
          oppPicks: Array.isArray(body.oppPicks) ? body.oppPicks : [],
        });
        return sendJson(res, 200, plan);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/export-dossier' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const dossier = generateCoachDossier({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          teamsMap: TEAMS,
          priorGames: Array.isArray(body.priorGames) ? body.priorGames : [],
          currentBans: Array.isArray(body.currentBans) ? body.currentBans : [],
          ourPicks: Array.isArray(body.ourPicks) ? body.ourPicks : [],
          oppPicks: Array.isArray(body.oppPicks) ? body.oppPicks : [],
          targetRole: body.targetRole || null,
          maxDepth: Number(body.maxDepth) === 3 ? 3 : 4,
          currentOurScore: body.currentOurScore ?? null,
          currentOppScore: body.currentOppScore ?? null,
          matchTitle: typeof body.matchTitle === 'string' ? body.matchTitle.slice(0, 140) : '',
          coachNotes: typeof body.coachNotes === 'string' ? body.coachNotes.slice(0, 2000) : '',
        });
        if (body.format === 'json') {
          return sendJson(res, 200, dossier);
        }
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': `inline; filename="${dossier.filename}"`,
          ...SEC_HEADERS,
        });
        return res.end(dossier.html);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/import-scrim' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const payload = body?.payload && typeof body.payload === 'object' ? body.payload : body;
        const imported = importScrimPayload(payload, TEAMS);
        return sendJson(res, 200, {
          ...imported,
          teams: TEAMS,
        });
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/simulate-series' && req.method === 'POST') {
      try {
        const body = await readJson(req);
        const sim = simulateBo5MonteCarlo({
          teamKey: body.teamKey || 'C9',
          opponentKey: body.opponentKey || 'OPP',
          priorGames: Array.isArray(body.priorGames) ? body.priorGames : [],
          currentOurScore: Number(body.currentOurScore ?? 1),
          currentOppScore: Number(body.currentOppScore ?? 1),
          runs: Math.min(2000, Math.max(100, Number(body.runs || 500))),
        });
        return sendJson(res, 200, sim);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    const filePath =
      url.pathname === '/'
        ? path.join(PUBLIC_DIR, 'index.html')
        : path.join(PUBLIC_DIR, path.basename(url.pathname));
    try {
      const html = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...SEC_HEADERS });
      return res.end(html);
    } catch {
      return sendJson(res, 404, { error: 'Not found' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3388);
  const server = createFearlessServer();
  server.listen(port, () =>
    console.log(`Cloud9 FearlessOS v4.5 War Room live on http://localhost:${port}`)
  );
}
