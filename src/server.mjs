import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAMPIONS, TEAMS, SAMPLE_GRID_PRIOR_GAMES } from './grid-data.mjs';
import { recommendDraftActions, simulateBo5MonteCarlo } from './fearless-engine.mjs';
import { fetchGridScoutingSnapshot } from './grid-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

export function createFearlessServer() {
  async function readJson(req) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    return raw ? JSON.parse(raw) : {};
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/api/bootstrap' && req.method === 'GET') {
      const gridStatus = await fetchGridScoutingSnapshot({ teamKey: 'C9' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        gridMode: gridStatus.source,
        gridStatus,
        champions: CHAMPIONS,
        teams: TEAMS,
        samplePriorGames: SAMPLE_GRID_PRIOR_GAMES,
      }));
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
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: err.message }));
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
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(sim));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: err.message }));
      }
    }

    const filePath = url.pathname === '/' ? path.join(PUBLIC_DIR, 'index.html') : path.join(PUBLIC_DIR, path.basename(url.pathname));
    try {
      const html = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    } catch {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Not found' }));
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3388);
  const server = createFearlessServer();
  server.listen(port, () => console.log(`Cloud9 FearlessOS War Room live on http://localhost:${port}`));
}
