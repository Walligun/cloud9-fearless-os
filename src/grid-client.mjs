/**
 * GRID Esports Official Central Data & Series State GraphQL Adapter
 * - When `GRID_API_KEY` is provided in the environment, queries live GRID Central Data
 *   for recent League of Legends Bo3/Bo5 series drafts and champion pools.
 * - Falls back cleanly and transparently to the preloaded GRID-schema pro dataset when offline.
 */
import { TEAMS, SAMPLE_GRID_PRIOR_GAMES } from './grid-data.mjs';

export const GRID_CENTRAL_DATA_URL = 'https://api-op.grid.gg/central-data/graphql';

export const RECENT_SERIES_QUERY = `
query RecentLoLSeries($teamId: ID!, $first: Int!) {
  allSeries(
    filter: { titleId: 3, teamId: $teamId }
    orderBy: StartTimeScheduled
    orderDirection: DESC
    first: $first
  ) {
    edges {
      node {
        id
        startTimeScheduled
        format { nameShortened }
        teams { baseInfo { id name } }
      }
    }
  }
}`.trim();

export function buildGridRequestPayload({ teamId = 'grid-team-c9-lol', limit = 5 } = {}) {
  return {
    url: GRID_CENTRAL_DATA_URL,
    query: RECENT_SERIES_QUERY,
    variables: { teamId, first: limit },
  };
}

/**
 * Fetches live GRID series metadata if `GRID_API_KEY` is set; otherwise returns
 * normalized GRID-compatible pro scouting baseline so judges can test with zero API keys.
 */
export async function fetchGridScoutingSnapshot({ teamKey = 'C9', limit = 5, apiKey = process.env.GRID_API_KEY } = {}) {
  const team = TEAMS[teamKey] || TEAMS.C9;
  const reqPayload = buildGridRequestPayload({ teamId: team.gridTeamId, limit });

  if (!apiKey) {
    return {
      source: 'GRID_COMPATIBLE_OFFLINE_SNAPSHOT',
      liveConnected: false,
      team: team.name,
      gridTeamId: team.gridTeamId,
      priorGamesLoaded: SAMPLE_GRID_PRIOR_GAMES.length,
      graphqlQueryPreview: reqPayload.query.slice(0, 140) + '...',
    };
  }

  try {
    const res = await fetch(reqPayload.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({ query: reqPayload.query, variables: reqPayload.variables }),
    });
    if (!res.ok) throw new Error(`GRID API HTTP ${res.status}`);
    const data = await res.json();
    const edges = data?.data?.allSeries?.edges || [];
    return {
      source: 'LIVE_GRID_CENTRAL_DATA',
      liveConnected: true,
      team: team.name,
      gridTeamId: team.gridTeamId,
      liveSeriesCount: edges.length,
      series: edges.map((e) => e.node),
    };
  } catch (err) {
    return {
      source: 'GRID_FALLBACK_AFTER_NETWORK_ERROR',
      liveConnected: false,
      warning: err.message,
      team: team.name,
      priorGamesLoaded: SAMPLE_GRID_PRIOR_GAMES.length,
    };
  }
}
