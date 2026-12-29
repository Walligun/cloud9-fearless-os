/**
 * GRID-Compatible Pro LoL Champion & Roster Dataset (2026/2027 Hard Fearless Meta)
 * Schema mirrors GRID Esports Series State & Central Data GraphQL responses so
 * setting GRID_API_KEY seamlessly augments these baseline scouting profiles.
 */

export const CHAMPIONS = [
  // TOP
  { id: 'KSante', name: "K'Sante", roles: ['TOP'], dmg: 'AD', tags: ['frontline', 'skirmish', 'peel'], flex: false, wr: 52.8, counters: ['Aatrox', 'Gnar'], counteredBy: ['Gwen', 'Rumble'] },
  { id: 'Rumble', name: 'Rumble', roles: ['TOP'], dmg: 'AP', tags: ['teamfight', 'early', 'objective'], flex: false, wr: 54.1, counters: ['KSante', 'Renekton'], counteredBy: ['Ambessa', 'Gnar'] },
  { id: 'Ambessa', name: 'Ambessa', roles: ['TOP'], dmg: 'AD', tags: ['dive', 'skirmish', 'scaling'], flex: false, wr: 53.6, counters: ['Rumble', 'Gnar'], counteredBy: ['Renekton', 'Jax'] },
  { id: 'Gnar', name: 'Gnar', roles: ['TOP'], dmg: 'AD', tags: ['engage', 'teamfight', 'side'], flex: false, wr: 51.4, counters: ['Rumble', 'Renekton'], counteredBy: ['KSante', 'Ambessa'] },
  { id: 'Renekton', name: 'Renekton', roles: ['TOP'], dmg: 'AD', tags: ['early', 'dive', 'skirmish'], flex: false, wr: 50.9, counters: ['Ambessa', 'Jax'], counteredBy: ['Rumble', 'Gnar'] },
  { id: 'Gwen', name: 'Gwen', roles: ['TOP'], dmg: 'AP', tags: ['scaling', 'side', 'tankbuster'], flex: false, wr: 52.2, counters: ['KSante', 'Ornn'], counteredBy: ['Jax', 'Renekton'] },
  { id: 'Ornn', name: 'Ornn', roles: ['TOP'], dmg: 'MIX', tags: ['frontline', 'engage', 'scaling'], flex: false, wr: 51.8, counters: ['Gnar', 'Renekton'], counteredBy: ['Gwen', 'Rumble'] },
  { id: 'Jax', name: 'Jax', roles: ['TOP'], dmg: 'MIX', tags: ['scaling', 'side', 'dive'], flex: false, wr: 51.7, counters: ['Gwen', 'Ambessa'], counteredBy: ['Renekton', 'KSante'] },

  // JUNGLE
  { id: 'Vi', name: 'Vi', roles: ['JGL'], dmg: 'AD', tags: ['engage', 'pick', 'dive'], flex: false, wr: 53.2, counters: ['Viego', 'Zyra'], counteredBy: ['Poppy', 'Sejuani'] },
  { id: 'Sejuani', name: 'Sejuani', roles: ['JGL'], dmg: 'AP', tags: ['frontline', 'engage', 'peel'], flex: false, wr: 52.0, counters: ['Vi', 'LeeSin'], counteredBy: ['Maokai', 'Skarner'] },
  { id: 'Skarner', name: 'Skarner', roles: ['JGL'], dmg: 'AD', tags: ['frontline', 'engage', 'objective'], flex: false, wr: 54.4, counters: ['Sejuani', 'Viego'], counteredBy: ['Poppy', 'Zyra'] },
  { id: 'Maokai', name: 'Maokai', roles: ['JGL', 'SUP'], dmg: 'AP', tags: ['engage', 'objective', 'vision'], flex: true, wr: 52.7, counters: ['Sejuani', 'LeeSin'], counteredBy: ['Viego', 'Vi'] },
  { id: 'Viego', name: 'Viego', roles: ['JGL'], dmg: 'AD', tags: ['skirmish', 'scaling', 'reset'], flex: false, wr: 51.9, counters: ['Maokai', 'Zyra'], counteredBy: ['Vi', 'Skarner'] },
  { id: 'Zyra', name: 'Zyra', roles: ['JGL', 'SUP'], dmg: 'AP', tags: ['objective', 'poke', 'early'], flex: true, wr: 51.5, counters: ['Skarner', 'Sejuani'], counteredBy: ['Vi', 'Viego'] },
  { id: 'Poppy', name: 'Poppy', roles: ['JGL', 'SUP'], dmg: 'AD', tags: ['peel', 'anti-dive', 'early'], flex: true, wr: 53.1, counters: ['Vi', 'LeeSin', 'Skarner'], counteredBy: ['Zyra', 'Maokai'] },
  { id: 'LeeSin', name: 'Lee Sin', roles: ['JGL'], dmg: 'AD', tags: ['early', 'skirmish', 'pick'], flex: false, wr: 50.6, counters: ['Zyra', 'Viego'], counteredBy: ['Poppy', 'Sejuani'] },

  // MID
  { id: 'Azir', name: 'Azir', roles: ['MID'], dmg: 'AP', tags: ['scaling', 'teamfight', 'engage'], flex: false, wr: 53.5, counters: ['Orianna', 'Taliyah'], counteredBy: ['Ahri', 'Yone'] },
  { id: 'Orianna', name: 'Orianna', roles: ['MID'], dmg: 'AP', tags: ['teamfight', 'scaling', 'control'], flex: false, wr: 52.6, counters: ['Sylas', 'Ahri'], counteredBy: ['Azir', 'Yone'] },
  { id: 'Ahri', name: 'Ahri', roles: ['MID'], dmg: 'AP', tags: ['pick', 'skirmish', 'dive'], flex: false, wr: 52.9, counters: ['Azir', 'Taliyah'], counteredBy: ['Orianna', 'Sylas'] },
  { id: 'Yone', name: 'Yone', roles: ['MID', 'TOP'], dmg: 'AD', tags: ['scaling', 'dive', 'side'], flex: true, wr: 53.3, counters: ['Azir', 'Orianna'], counteredBy: ['Sylas', 'Taliyah'] },
  { id: 'Taliyah', name: 'Taliyah', roles: ['MID', 'JGL'], dmg: 'AP', tags: ['anti-dive', 'roam', 'control'], flex: true, wr: 52.4, counters: ['Yone', 'Sylas'], counteredBy: ['Azir', 'Ahri'] },
  { id: 'Sylas', name: 'Sylas', roles: ['MID'], dmg: 'AP', tags: ['skirmish', 'dive', 'counter'], flex: false, wr: 51.8, counters: ['Ahri', 'Yone'], counteredBy: ['Orianna', 'Taliyah'] },
  { id: 'Aurora', name: 'Aurora', roles: ['MID', 'TOP'], dmg: 'AP', tags: ['teamfight', 'skirmish', 'dive'], flex: true, wr: 54.0, counters: ['Orianna', 'Sylas'], counteredBy: ['Taliyah', 'Ahri'] },
  { id: 'Corki', name: 'Corki', roles: ['MID', 'BOT'], dmg: 'AD', tags: ['early', 'poke', 'objective'], flex: true, wr: 51.3, counters: ['Sylas', 'Ahri'], counteredBy: ['Azir', 'Aurora'] },

  // BOT
  { id: 'Varus', name: 'Varus', roles: ['BOT'], dmg: 'AD', tags: ['early', 'engage', 'poke'], flex: false, wr: 53.0, counters: ['Kaisa', 'Ezreal'], counteredBy: ['Ashe', 'Jhin'] },
  { id: 'Kaisa', name: "Kai'Sa", roles: ['BOT'], dmg: 'MIX', tags: ['dive', 'scaling', 'skirmish'], flex: false, wr: 52.9, counters: ['Jhin', 'Ezreal'], counteredBy: ['Varus', 'Xayah'] },
  { id: 'Ashe', name: 'Ashe', roles: ['BOT'], dmg: 'AD', tags: ['engage', 'vision', 'early'], flex: false, wr: 53.4, counters: ['Varus', 'Kalista'], counteredBy: ['Kaisa', 'Ezreal'] },
  { id: 'Xayah', name: 'Xayah', roles: ['BOT'], dmg: 'AD', tags: ['anti-dive', 'scaling', 'teamfight'], flex: false, wr: 52.1, counters: ['Kaisa', 'Kalista'], counteredBy: ['Varus', 'Ezreal'] },
  { id: 'Ezreal', name: 'Ezreal', roles: ['BOT'], dmg: 'AD', tags: ['poke', 'safe', 'skirmish'], flex: false, wr: 51.2, counters: ['Xayah', 'Ashe'], counteredBy: ['Kaisa', 'Varus'] },
  { id: 'Kalista', name: 'Kalista', roles: ['BOT'], dmg: 'AD', tags: ['early', 'objective', 'skirmish'], flex: false, wr: 53.7, counters: ['Ezreal', 'Jhin'], counteredBy: ['Ashe', 'Xayah'] },
  { id: 'Jhin', name: 'Jhin', roles: ['BOT'], dmg: 'AD', tags: ['pick', 'vision', 'teamfight'], flex: false, wr: 51.6, counters: ['Varus', 'Ashe'], counteredBy: ['Kaisa', 'Kalista'] },

  // SUPPORT
  { id: 'Rell', name: 'Rell', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'frontline', 'teamfight'], flex: false, wr: 53.8, counters: ['Nautilus', 'Leona'], counteredBy: ['Rakan', 'Renata'] },
  { id: 'Rakan', name: 'Rakan', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'peel', 'dive'], flex: false, wr: 53.1, counters: ['Rell', 'Leona'], counteredBy: ['Nautilus', 'Poppy'] },
  { id: 'Nautilus', name: 'Nautilus', roles: ['SUP'], dmg: 'AP', tags: ['pick', 'engage', 'early'], flex: false, wr: 52.3, counters: ['Rakan', 'Renata'], counteredBy: ['Rell', 'Braum'] },
  { id: 'Leona', name: 'Leona', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'dive', 'frontline'], flex: false, wr: 52.5, counters: ['Renata', 'Nautilus'], counteredBy: ['Rell', 'Braum'] },
  { id: 'Renata', name: 'Renata Glasc', roles: ['SUP'], dmg: 'AP', tags: ['anti-dive', 'peel', 'teamfight'], flex: false, wr: 52.4, counters: ['Rell', 'Leona'], counteredBy: ['Nautilus', 'Rakan'] },
  { id: 'Braum', name: 'Braum', roles: ['SUP'], dmg: 'AP', tags: ['peel', 'anti-dive', 'frontline'], flex: false, wr: 52.0, counters: ['Nautilus', 'Leona'], counteredBy: ['Renata', 'Rakan'] },
  { id: 'Alistar', name: 'Alistar', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'peel', 'frontline'], flex: false, wr: 51.9, counters: ['Rakan', 'Leona'], counteredBy: ['Renata', 'Braum'] },
];

export const TEAMS = {
  C9: {
    id: 'C9',
    name: 'Cloud9 Kia',
    region: 'LTA North',
    gridTeamId: 'grid-team-c9-lol',
    roster: {
      TOP: { player: 'C9 Top', pool: ['KSante', 'Rumble', 'Ambessa', 'Gnar', 'Renekton', 'Jax'] },
      JGL: { player: 'C9 Blaber', pool: ['Vi', 'Skarner', 'Viego', 'Sejuani', 'LeeSin', 'Poppy'] },
      MID: { player: 'C9 Mid', pool: ['Azir', 'Orianna', 'Aurora', 'Ahri', 'Yone', 'Taliyah'] },
      BOT: { player: 'C9 Bot', pool: ['Varus', 'Kaisa', 'Ashe', 'Kalista', 'Xayah', 'Ezreal'] },
      SUP: { player: 'C9 Sup', pool: ['Rell', 'Rakan', 'Nautilus', 'Braum', 'Alistar', 'Renata'] },
    },
  },
  OPP: {
    id: 'OPP',
    name: 'Opponent Pro Squad (GRID Scout)',
    region: 'International Bo5',
    gridTeamId: 'grid-team-opp-lol',
    roster: {
      TOP: { player: 'Opp Top', pool: ['Rumble', 'KSante', 'Gwen', 'Ornn'] },
      JGL: { player: 'Opp Jgl', pool: ['Skarner', 'Maokai', 'Sejuani', 'Zyra'] },
      MID: { player: 'Opp Mid', pool: ['Orianna', 'Azir', 'Ahri', 'Sylas'] },
      BOT: { player: 'Opp Bot', pool: ['Ashe', 'Varus', 'Jhin', 'Kaisa'] },
      SUP: { player: 'Opp Sup', pool: ['Rell', 'Leona', 'Nautilus', 'Renata'] },
    },
  },
};

export const SAMPLE_GRID_PRIOR_GAMES = [
  {
    gameNumber: 1,
    winner: 'C9',
    blueTeam: 'C9',
    redTeam: 'OPP',
    bluePicks: ['Rumble', 'Skarner', 'Azir', 'Varus', 'Rell'],
    redPicks: ['KSante', 'Maokai', 'Orianna', 'Ashe', 'Leona'],
  },
  {
    gameNumber: 2,
    winner: 'OPP',
    blueTeam: 'OPP',
    redTeam: 'C9',
    bluePicks: ['Gwen', 'Sejuani', 'Ahri', 'Jhin', 'Nautilus'],
    redPicks: ['Ambessa', 'Vi', 'Aurora', 'Kaisa', 'Rakan'],
  },
];
