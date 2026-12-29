/**
 * Cloud9 FearlessOS v2.0 — GRID-Compatible Pro LoL Champion, Synergy & Scouting Dataset
 * (2026/2027 Hard Fearless Bo5 Meta · 58 Authentic Pro Champions · 26 Pro Synergy Pairs · 4 Team Profiles)
 *
 * Schema mirrors GRID Esports Series State & Central Data GraphQL responses so setting
 * `GRID_API_KEY` or importing custom scrim JSON seamlessly augments baseline scouting profiles.
 */

export const CHAMPIONS = [
  // ================= TOP (12) =================
  { id: 'KSante', name: "K'Sante", roles: ['TOP'], dmg: 'AD', tags: ['frontline', 'skirmish', 'peel'], flex: false, wr: 52.8, counters: ['Aatrox', 'Gnar', 'Jayce'], counteredBy: ['Gwen', 'Rumble', 'Poppy'] },
  { id: 'Rumble', name: 'Rumble', roles: ['TOP'], dmg: 'AP', tags: ['teamfight', 'early', 'objective'], flex: false, wr: 54.1, counters: ['KSante', 'Renekton', 'Ornn'], counteredBy: ['Ambessa', 'Gnar', 'Jayce'] },
  { id: 'Ambessa', name: 'Ambessa', roles: ['TOP'], dmg: 'AD', tags: ['dive', 'skirmish', 'scaling'], flex: false, wr: 53.6, counters: ['Rumble', 'Gnar', 'Aatrox'], counteredBy: ['Renekton', 'Jax', 'Poppy'] },
  { id: 'Gnar', name: 'Gnar', roles: ['TOP'], dmg: 'AD', tags: ['engage', 'teamfight', 'side'], flex: false, wr: 51.6, counters: ['Rumble', 'Renekton', 'Gragas'], counteredBy: ['KSante', 'Ambessa', 'Camille'] },
  { id: 'Renekton', name: 'Renekton', roles: ['TOP'], dmg: 'AD', tags: ['early', 'dive', 'skirmish'], flex: false, wr: 51.2, counters: ['Ambessa', 'Jax', 'Camille', 'Yone'], counteredBy: ['Rumble', 'Gnar', 'Ornn', 'Gragas'] },
  { id: 'Gwen', name: 'Gwen', roles: ['TOP'], dmg: 'AP', tags: ['scaling', 'side', 'tankbuster'], flex: false, wr: 52.4, counters: ['KSante', 'Ornn', 'Sejuani', 'Maokai', 'TahmKench'], counteredBy: ['Jax', 'Renekton', 'Jayce', 'Akali'] },
  { id: 'Ornn', name: 'Ornn', roles: ['TOP'], dmg: 'MIX', tags: ['frontline', 'engage', 'scaling', 'peel'], flex: false, wr: 51.9, counters: ['Gnar', 'Renekton', 'Jayce'], counteredBy: ['Gwen', 'Rumble', 'Braum'] },
  { id: 'Jax', name: 'Jax', roles: ['TOP'], dmg: 'MIX', tags: ['scaling', 'side', 'dive'], flex: false, wr: 52.1, counters: ['Gwen', 'Ambessa', 'Camille', 'XinZhao', 'Viego'], counteredBy: ['Renekton', 'KSante', 'Gragas'] },
  { id: 'Aatrox', name: 'Aatrox', roles: ['TOP'], dmg: 'AD', tags: ['teamfight', 'skirmish', 'frontline'], flex: false, wr: 51.8, counters: ['Ornn', 'Gragas', 'Jayce'], counteredBy: ['KSante', 'Ambessa', 'Camille'] },
  { id: 'Camille', name: 'Camille', roles: ['TOP'], dmg: 'AD', tags: ['dive', 'side', 'pick', 'scaling'], flex: false, wr: 52.4, counters: ['Gnar', 'Jayce', 'Aatrox', 'Ziggs'], counteredBy: ['Jax', 'Renekton', 'Gragas', 'Xayah'] },
  { id: 'Jayce', name: 'Jayce', roles: ['TOP', 'MID'], dmg: 'AD', tags: ['early', 'poke', 'side'], flex: true, wr: 51.7, counters: ['Rumble', 'Gwen', 'Viktor'], counteredBy: ['Ornn', 'Camille', 'KSante', 'Wukong'] },
  { id: 'Gragas', name: 'Gragas', roles: ['TOP', 'JGL'], dmg: 'AP', tags: ['anti-dive', 'peel', 'teamfight', 'engage'], flex: true, wr: 52.5, counters: ['Jax', 'Camille', 'Renekton'], counteredBy: ['Gwen', 'Aatrox', 'Gnar'] },

  // ================= JUNGLE (12) =================
  { id: 'Vi', name: 'Vi', roles: ['JGL'], dmg: 'AD', tags: ['engage', 'pick', 'dive'], flex: false, wr: 53.3, counters: ['Viego', 'Zyra', 'Zeri', 'Jinx', 'Jhin'], counteredBy: ['Poppy', 'Sejuani', 'Xayah', 'TahmKench', 'Renata'] },
  { id: 'Sejuani', name: 'Sejuani', roles: ['JGL'], dmg: 'AP', tags: ['frontline', 'engage', 'peel'], flex: false, wr: 52.1, counters: ['Vi', 'LeeSin', 'XinZhao', 'Wukong'], counteredBy: ['Maokai', 'Skarner', 'Gwen'] },
  { id: 'Skarner', name: 'Skarner', roles: ['JGL'], dmg: 'AD', tags: ['frontline', 'engage', 'objective'], flex: false, wr: 54.3, counters: ['Sejuani', 'Viego', 'LeeSin'], counteredBy: ['Poppy', 'Zyra', 'Kalista'] },
  { id: 'Maokai', name: 'Maokai', roles: ['JGL', 'SUP'], dmg: 'AP', tags: ['engage', 'objective', 'vision', 'peel'], flex: true, wr: 52.8, counters: ['Sejuani', 'LeeSin', 'JarvanIV', 'Wukong'], counteredBy: ['Viego', 'Vi', 'Sylas', 'Gwen'] },
  { id: 'Viego', name: 'Viego', roles: ['JGL'], dmg: 'AD', tags: ['skirmish', 'scaling', 'reset'], flex: false, wr: 51.9, counters: ['Maokai', 'Zyra'], counteredBy: ['Vi', 'Skarner', 'Wukong', 'Jax'] },
  { id: 'Zyra', name: 'Zyra', roles: ['JGL', 'SUP'], dmg: 'AP', tags: ['objective', 'poke', 'early'], flex: true, wr: 51.6, counters: ['Skarner', 'Sejuani', 'Braum', 'Renata'], counteredBy: ['Vi', 'Viego', 'JarvanIV', 'Nocturne'] },
  { id: 'Poppy', name: 'Poppy', roles: ['JGL', 'SUP', 'TOP'], dmg: 'AD', tags: ['peel', 'anti-dive', 'early'], flex: true, wr: 53.5, counters: ['Vi', 'LeeSin', 'Skarner', 'Ambessa', 'JarvanIV', 'Rakan', 'Kalista', 'KSante'], counteredBy: ['Zyra', 'Maokai', 'Gwen', 'Rumble'] },
  { id: 'LeeSin', name: 'Lee Sin', roles: ['JGL'], dmg: 'AD', tags: ['early', 'skirmish', 'pick'], flex: false, wr: 50.9, counters: ['Zyra', 'Viego', 'Akali'], counteredBy: ['Poppy', 'Sejuani', 'Skarner'] },
  { id: 'JarvanIV', name: 'Jarvan IV', roles: ['JGL'], dmg: 'AD', tags: ['engage', 'early', 'dive', 'teamfight'], flex: false, wr: 52.9, counters: ['Zyra', 'Varus', 'Ashe', 'Jhin', 'Jinx', 'Hwei'], counteredBy: ['Poppy', 'Sejuani', 'Xayah', 'Renata'] },
  { id: 'Wukong', name: 'Wukong', roles: ['JGL'], dmg: 'AD', tags: ['dive', 'teamfight', 'skirmish', 'engage'], flex: false, wr: 53.0, counters: ['Viego', 'Jayce', 'XinZhao', 'Jhin'], counteredBy: ['Maokai', 'Zyra', 'Sejuani', 'Renata'] },
  { id: 'XinZhao', name: 'Xin Zhao', roles: ['JGL'], dmg: 'AD', tags: ['early', 'skirmish', 'dive', 'frontline'], flex: false, wr: 51.7, counters: ['Maokai', 'Zyra', 'Viego'], counteredBy: ['Jax', 'Sejuani', 'Wukong'] },
  { id: 'Nocturne', name: 'Nocturne', roles: ['JGL'], dmg: 'AD', tags: ['dive', 'pick', 'objective'], flex: false, wr: 52.6, counters: ['Zyra', 'Jhin', 'Varus', 'Ziggs', 'Hwei'], counteredBy: ['Xayah', 'TahmKench', 'Galio', 'Braum'] },

  // ================= MID (13) =================
  { id: 'Azir', name: 'Azir', roles: ['MID'], dmg: 'AP', tags: ['scaling', 'teamfight', 'engage'], flex: false, wr: 53.6, counters: ['Orianna', 'Taliyah', 'Corki', 'Viktor'], counteredBy: ['Ahri', 'Yone', 'Ziggs', 'Hwei'] },
  { id: 'Orianna', name: 'Orianna', roles: ['MID'], dmg: 'AP', tags: ['teamfight', 'scaling', 'control', 'peel'], flex: false, wr: 52.7, counters: ['Sylas', 'Ahri', 'Syndra'], counteredBy: ['Azir', 'Yone', 'Akali', 'Hwei'] },
  { id: 'Ahri', name: 'Ahri', roles: ['MID'], dmg: 'AP', tags: ['pick', 'skirmish', 'dive'], flex: false, wr: 53.1, counters: ['Azir', 'Taliyah', 'Hwei'], counteredBy: ['Orianna', 'Sylas', 'Galio'] },
  { id: 'Yone', name: 'Yone', roles: ['MID', 'TOP'], dmg: 'AD', tags: ['scaling', 'dive', 'side', 'teamfight'], flex: true, wr: 53.4, counters: ['Azir', 'Orianna', 'Viktor', 'Galio', 'Hwei'], counteredBy: ['Sylas', 'Taliyah', 'Renekton', 'Akali'] },
  { id: 'Taliyah', name: 'Taliyah', roles: ['MID', 'JGL'], dmg: 'AP', tags: ['anti-dive', 'roam', 'control', 'early'], flex: true, wr: 52.5, counters: ['Yone', 'Sylas', 'Kalista', 'Akali'], counteredBy: ['Azir', 'Ahri', 'Syndra'] },
  { id: 'Sylas', name: 'Sylas', roles: ['MID'], dmg: 'AP', tags: ['skirmish', 'dive', 'counter'], flex: false, wr: 52.2, counters: ['Ahri', 'Yone', 'Alistar', 'Maokai', 'Ashe', 'Leona'], counteredBy: ['Orianna', 'Taliyah', 'Hwei', 'Viktor'] },
  { id: 'Aurora', name: 'Aurora', roles: ['MID', 'TOP'], dmg: 'AP', tags: ['teamfight', 'skirmish', 'dive'], flex: true, wr: 54.0, counters: ['Orianna', 'Sylas', 'Viktor', 'Corki'], counteredBy: ['Taliyah', 'Ahri', 'Galio'] },
  { id: 'Corki', name: 'Corki', roles: ['MID', 'BOT'], dmg: 'AD', tags: ['early', 'poke', 'objective'], flex: true, wr: 51.4, counters: ['Sylas', 'Ahri', 'Galio'], counteredBy: ['Azir', 'Aurora', 'Yone'] },
  { id: 'Galio', name: 'Galio', roles: ['MID', 'SUP'], dmg: 'AP', tags: ['anti-dive', 'peel', 'engage', 'frontline'], flex: true, wr: 52.8, counters: ['Ahri', 'Aurora', 'Akali', 'Nocturne', 'Syndra'], counteredBy: ['Corki', 'Yone', 'Gwen'] },
  { id: 'Syndra', name: 'Syndra', roles: ['MID'], dmg: 'AP', tags: ['early', 'pick', 'control', 'scaling'], flex: false, wr: 52.2, counters: ['Taliyah', 'Hwei', 'Viktor'], counteredBy: ['Sylas', 'Akali', 'Galio', 'Orianna'] },
  { id: 'Viktor', name: 'Viktor', roles: ['MID'], dmg: 'AP', tags: ['scaling', 'teamfight', 'control'], flex: false, wr: 52.1, counters: ['Sylas', 'Corki'], counteredBy: ['Azir', 'Yone', 'Jayce', 'Aurora'] },
  { id: 'Akali', name: 'Akali', roles: ['MID', 'TOP'], dmg: 'AP', tags: ['dive', 'skirmish', 'side'], flex: true, wr: 51.9, counters: ['Orianna', 'Yone', 'Syndra', 'Viktor', 'Gwen'], counteredBy: ['Galio', 'Taliyah', 'LeeSin'] },
  { id: 'Hwei', name: 'Hwei', roles: ['MID', 'BOT'], dmg: 'AP', tags: ['poke', 'control', 'teamfight', 'peel'], flex: true, wr: 52.0, counters: ['Sylas', 'Orianna', 'Azir'], counteredBy: ['Syndra', 'Yone', 'Ahri', 'JarvanIV', 'Nocturne'] },

  // ================= BOT (11) =================
  { id: 'Varus', name: 'Varus', roles: ['BOT'], dmg: 'AD', tags: ['early', 'engage', 'poke'], flex: false, wr: 53.0, counters: ['Kaisa', 'Ezreal', 'Caitlyn'], counteredBy: ['Ashe', 'Jhin', 'JarvanIV', 'Nocturne', 'Ziggs', 'TahmKench'] },
  { id: 'Kaisa', name: "Kai'Sa", roles: ['BOT'], dmg: 'MIX', tags: ['dive', 'scaling', 'skirmish'], flex: false, wr: 53.0, counters: ['Jhin', 'Ezreal', 'Ziggs'], counteredBy: ['Varus', 'Xayah', 'Caitlyn'] },
  { id: 'Ashe', name: 'Ashe', roles: ['BOT'], dmg: 'AD', tags: ['engage', 'vision', 'early'], flex: false, wr: 53.5, counters: ['Varus', 'Kalista', 'Caitlyn'], counteredBy: ['Kaisa', 'Ezreal', 'Sylas', 'JarvanIV', 'TahmKench'] },
  { id: 'Xayah', name: 'Xayah', roles: ['BOT'], dmg: 'AD', tags: ['anti-dive', 'scaling', 'teamfight', 'peel'], flex: false, wr: 52.6, counters: ['Kaisa', 'Kalista', 'Vi', 'JarvanIV', 'Nocturne', 'Camille'], counteredBy: ['Varus', 'Ezreal', 'Caitlyn', 'Ziggs'] },
  { id: 'Ezreal', name: 'Ezreal', roles: ['BOT'], dmg: 'AD', tags: ['poke', 'safe', 'skirmish'], flex: false, wr: 51.4, counters: ['Xayah', 'Ashe', 'Jhin'], counteredBy: ['Kaisa', 'Varus', 'Kalista', 'Zeri'] },
  { id: 'Kalista', name: 'Kalista', roles: ['BOT'], dmg: 'AD', tags: ['early', 'objective', 'skirmish'], flex: false, wr: 53.8, counters: ['Ezreal', 'Jhin', 'Zeri', 'Skarner', 'Bard'], counteredBy: ['Ashe', 'Xayah', 'Taliyah', 'Poppy'] },
  { id: 'Jhin', name: 'Jhin', roles: ['BOT'], dmg: 'AD', tags: ['pick', 'vision', 'teamfight'], flex: false, wr: 51.8, counters: ['Varus', 'Ashe', 'Ziggs', 'Caitlyn'], counteredBy: ['Kaisa', 'Kalista', 'Nocturne', 'Vi', 'JarvanIV'] },
  { id: 'Zeri', name: 'Zeri', roles: ['BOT'], dmg: 'AD', tags: ['scaling', 'teamfight', 'skirmish'], flex: false, wr: 52.3, counters: ['Ezreal', 'Jhin'], counteredBy: ['Vi', 'Kalista', 'Nautilus'] },
  { id: 'Jinx', name: 'Jinx', roles: ['BOT'], dmg: 'AD', tags: ['scaling', 'teamfight', 'reset'], flex: false, wr: 52.6, counters: ['Xayah', 'Ezreal', 'Zeri'], counteredBy: ['Vi', 'JarvanIV', 'Kalista'] },
  { id: 'Caitlyn', name: 'Caitlyn', roles: ['BOT'], dmg: 'AD', tags: ['early', 'poke', 'objective', 'scaling'], flex: false, wr: 52.2, counters: ['Xayah', 'Kaisa', 'Viego'], counteredBy: ['Ashe', 'Varus', 'Jhin'] },
  { id: 'Ziggs', name: 'Ziggs', roles: ['BOT', 'MID'], dmg: 'AP', tags: ['poke', 'early', 'objective'], flex: true, wr: 52.7, counters: ['Xayah', 'Varus', 'Azir'], counteredBy: ['Kaisa', 'Jhin', 'Nocturne', 'Camille'] },

  // ================= SUPPORT (10) =================
  { id: 'Rell', name: 'Rell', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'frontline', 'teamfight'], flex: false, wr: 53.9, counters: ['Nautilus', 'Leona', 'Rakan'], counteredBy: ['Renata', 'Alistar', 'Poppy'] },
  { id: 'Rakan', name: 'Rakan', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'peel', 'dive'], flex: false, wr: 53.2, counters: ['Leona', 'Braum', 'TahmKench'], counteredBy: ['Nautilus', 'Poppy', 'Rell', 'Lulu'] },
  { id: 'Nautilus', name: 'Nautilus', roles: ['SUP'], dmg: 'AP', tags: ['pick', 'engage', 'early', 'frontline'], flex: false, wr: 52.4, counters: ['Rakan', 'Renata', 'Zeri', 'Lulu', 'Bard'], counteredBy: ['Rell', 'Braum', 'TahmKench', 'Alistar'] },
  { id: 'Leona', name: 'Leona', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'dive', 'frontline'], flex: false, wr: 52.5, counters: ['Nautilus', 'Lulu'], counteredBy: ['Rell', 'Braum', 'Alistar', 'Renata', 'Sylas'] },
  { id: 'Renata', name: 'Renata Glasc', roles: ['SUP'], dmg: 'AP', tags: ['anti-dive', 'peel', 'teamfight'], flex: false, wr: 52.7, counters: ['Rell', 'Leona', 'Alistar', 'Wukong', 'Vi', 'JarvanIV'], counteredBy: ['Nautilus', 'Zyra', 'Bard'] },
  { id: 'Braum', name: 'Braum', roles: ['SUP'], dmg: 'AP', tags: ['peel', 'anti-dive', 'frontline'], flex: false, wr: 52.2, counters: ['Nautilus', 'Leona', 'Ornn', 'Nocturne'], counteredBy: ['Renata', 'Rakan', 'Zyra', 'Lulu'] },
  { id: 'Alistar', name: 'Alistar', roles: ['SUP'], dmg: 'AP', tags: ['engage', 'peel', 'frontline', 'dive'], flex: false, wr: 52.0, counters: ['Rell', 'Leona', 'Nautilus'], counteredBy: ['Renata', 'Sylas', 'Lulu'] },
  { id: 'TahmKench', name: 'Tahm Kench', roles: ['SUP'], dmg: 'AP', tags: ['peel', 'anti-dive', 'frontline'], flex: false, wr: 52.7, counters: ['Vi', 'Nocturne', 'Nautilus', 'Ashe', 'Varus'], counteredBy: ['Rakan', 'Bard', 'Gwen'] },
  { id: 'Lulu', name: 'Lulu', roles: ['SUP'], dmg: 'AP', tags: ['peel', 'scaling', 'anti-dive'], flex: false, wr: 52.1, counters: ['Rakan', 'Braum', 'Alistar'], counteredBy: ['Nautilus', 'Leona'] },
  { id: 'Bard', name: 'Bard', roles: ['SUP'], dmg: 'AP', tags: ['roam', 'pick', 'vision'], flex: false, wr: 52.3, counters: ['Renata', 'TahmKench', 'Braum'], counteredBy: ['Nautilus', 'Kalista'] },
];

/**
 * 26 Authentic Pro-Play 2-Champion Synergy Combos (2026/2027 LCK / LPL / LTA Meta)
 */
export const PRO_SYNERGIES = [
  { pair: ['Vi', 'Ahri'], bonus: 6.8, label: 'Assault & Battery + Charm Guaranteed Pick' },
  { pair: ['Vi', 'Taliyah'], bonus: 5.6, label: 'Point-and-Click Lock into Seismic Shove' },
  { pair: ['Vi', 'Galio'], bonus: 6.2, label: 'Vault Breaker + Hero\'s Entrance Global Dive' },
  { pair: ['Orianna', 'Rell'], bonus: 6.6, label: 'Ball-Delivery Magnet Storm Wombo' },
  { pair: ['Orianna', 'Nocturne'], bonus: 7.0, label: 'Paranoia Lights-Out Shockwave Dive' },
  { pair: ['Orianna', 'JarvanIV'], bonus: 6.4, label: 'Cataclysm + Command: Shockwave Cage' },
  { pair: ['Orianna', 'Wukong'], bonus: 6.2, label: 'Cyclone Invisible Ball-Delivery Teamfight' },
  { pair: ['Kalista', 'Renata'], bonus: 7.2, label: 'Bailout Lane Kingdom + Fate\'s Call Knockup' },
  { pair: ['Kalista', 'Rell'], bonus: 5.8, label: 'Level-2 All-In + Fate\'s Call Engage' },
  { pair: ['Kalista', 'Nautilus'], bonus: 5.4, label: 'Hook Kill-Lane + Objective Rend Control' },
  { pair: ['Ashe', 'Braum'], bonus: 6.8, label: 'Perma-Slow Concussive Blows Bot Dominance' },
  { pair: ['Azir', 'Sejuani'], bonus: 5.8, label: 'Front-to-Back Permafrost Emperor Scaling' },
  { pair: ['Yone', 'Sejuani'], bonus: 6.2, label: 'Melee Permafrost Rapid-Stack Skirmish' },
  { pair: ['Jax', 'Sejuani'], bonus: 5.4, label: 'Top-Jungle Melee Frost Stack' },
  { pair: ['Rumble', 'JarvanIV'], bonus: 7.2, label: 'Cataclysm + Equalizer Unflashable Burn Zone' },
  { pair: ['Xayah', 'Rakan'], bonus: 7.0, label: 'Lovers\' Leap Coordinated Dive & Anti-Dive' },
  { pair: ['Zeri', 'Lulu'], bonus: 6.8, label: 'Lightning Hypercarry + Whimsy Speed Insurance' },
  { pair: ['Jinx', 'TahmKench'], bonus: 6.6, label: 'Get Excited Hypercarry + Devour Peel Fortress' },
  { pair: ['Jinx', 'Lulu'], bonus: 6.0, label: 'Hypercarry Attack-Speed Scaling Duo' },
  { pair: ['Varus', 'TahmKench'], bonus: 5.6, label: 'Immobile Poke/Lethality Carry + Devour Safety' },
  { pair: ['Caitlyn', 'Zyra'], bonus: 6.0, label: 'Double-Range Turret Plate Siege Engine' },
  { pair: ['Kaisa', 'Nautilus'], bonus: 6.2, label: '4-Stack Plasma Instant Killer Instinct' },
  { pair: ['Kaisa', 'Rell'], bonus: 5.8, label: 'AoE Crash Down + Instant Plasma Dive' },
  { pair: ['Kaisa', 'Alistar'], bonus: 5.6, label: 'Pulverize All-In Plasma Burst' },
  { pair: ['Galio', 'Camille'], bonus: 6.6, label: 'Hextech Ultimatum + Hero\'s Entrance Lock' },
  { pair: ['Maokai', 'Jayce'], bonus: 5.8, label: 'Sapling Objective Zone + Accelerated Shock Blast' },
  { pair: ['Maokai', 'Ziggs'], bonus: 5.8, label: 'Nature\'s Grasp Zone + Satchel Turret Demolition' },
  { pair: ['Aurora', 'Wukong'], bonus: 5.8, label: 'Between Worlds Arena + Cyclone Double Knockup' },
];

/**
 * Cloud9 Kia + 3 Distinct Pro Opponent Scouting Archetypes
 * (`OPP` is the LCK Macro Titan baseline so both legacy `'OPP'` consumers and live Opponent Switching work seamlessly.)
 */
export const TEAMS = {
  C9: {
    id: 'C9',
    name: 'Cloud9 Kia',
    region: 'LTA North',
    archetype: 'Proactive Tempo, Flex Pressure & Deep Bo5 Pool',
    scoutingSummary: 'Deep 7-champion Fearless pools across all 5 roles with elite jungle-mid skirmish synergy.',
    gridTeamId: 'grid-team-c9-lol',
    roster: {
      TOP: { player: 'C9 Thanatos', pool: ['KSante', 'Rumble', 'Ambessa', 'Gnar', 'Renekton', 'Jax', 'Camille'] },
      JGL: { player: 'C9 Blaber', pool: ['Vi', 'Skarner', 'Viego', 'Sejuani', 'LeeSin', 'Poppy', 'JarvanIV', 'Wukong'] },
      MID: { player: 'C9 Loki', pool: ['Azir', 'Orianna', 'Aurora', 'Ahri', 'Yone', 'Taliyah', 'Galio'] },
      BOT: { player: 'C9 Zven', pool: ['Varus', 'Kaisa', 'Ashe', 'Kalista', 'Xayah', 'Ezreal', 'Jinx'] },
      SUP: { player: 'C9 Vulcan', pool: ['Rell', 'Rakan', 'Nautilus', 'Braum', 'Alistar', 'Renata', 'TahmKench'] },
    },
  },
  OPP: {
    id: 'OPP',
    name: 'LCK Macro Titan (GRID Scout)',
    region: 'LCK / International Bo5',
    archetype: 'Front-to-Back Control & Objective Choke',
    scoutingSummary: 'Disciplined 4-pick meta pools built around Ornn/KSante frontlines, Azir/Orianna control, and vision choke. Vulnerable to Game 3–5 Top/Sup pool pinches!',
    gridTeamId: 'grid-team-opp-lck',
    roster: {
      TOP: { player: 'LCK Doran', pool: ['Rumble', 'KSante', 'Gwen', 'Ornn'] },
      JGL: { player: 'LCK Peanut', pool: ['Skarner', 'Maokai', 'Sejuani', 'Zyra'] },
      MID: { player: 'LCK Chovy', pool: ['Orianna', 'Azir', 'Ahri', 'Sylas'] },
      BOT: { player: 'LCK Viper', pool: ['Ashe', 'Varus', 'Jhin', 'Kaisa'] },
      SUP: { player: 'LCK Delight', pool: ['Rell', 'Leona', 'Nautilus', 'Renata'] },
    },
  },
  LPL_SKIRMISH: {
    id: 'LPL_SKIRMISH',
    name: 'LPL Dive & Skirmish Squad',
    region: 'LPL First Seed Archetype',
    archetype: 'Relentless River Brawl & Side-Lane Dive',
    scoutingSummary: 'Hyper-aggressive dive carries (Ambessa/Jax/Camille + Wukong/LeeSin + Akali/Yone). Collapses if denied engage supports & forced into Poppy/Xayah anti-dive!',
    gridTeamId: 'grid-team-opp-lpl',
    roster: {
      TOP: { player: 'LPL Bin', pool: ['Ambessa', 'Jax', 'Camille', 'Rumble', 'Aatrox'] },
      JGL: { player: 'LPL Xun', pool: ['Vi', 'Wukong', 'LeeSin', 'XinZhao', 'Viego'] },
      MID: { player: 'LPL Knight', pool: ['Ahri', 'Sylas', 'Yone', 'Akali'] },
      BOT: { player: 'LPL Elk', pool: ['Kaisa', 'Kalista', 'Xayah', 'Ezreal'] },
      SUP: { player: 'LPL ON', pool: ['Rakan', 'Rell', 'Nautilus', 'Alistar'] },
    },
  },
  LTA_RIVAL: {
    id: 'LTA_RIVAL',
    name: 'LTA Domestic Rival',
    region: 'LTA North Finals Rival',
    archetype: 'Hypercarry Scaling & Nocturne/Jarvan Wombo',
    scoutingSummary: 'Prefers Ziggs/Viktor waveclear or Jinx/Zeri hypercarry scaling protected by TahmKench/Braum. Heavy reliance on JarvanIV/Nocturne jungle engage by Game 3.',
    gridTeamId: 'grid-team-opp-lta',
    roster: {
      TOP: { player: 'LTA Bwipo', pool: ['Gnar', 'Renekton', 'Gragas', 'KSante', 'Ornn'] },
      JGL: { player: 'LTA Inspired', pool: ['JarvanIV', 'Nocturne', 'Sejuani', 'Skarner'] },
      MID: { player: 'LTA Quad', pool: ['Ziggs', 'Azir', 'Orianna', 'Viktor'] },
      BOT: { player: 'LTA Massu', pool: ['Jinx', 'Zeri', 'Varus', 'Ashe'] },
      SUP: { player: 'LTA Busio', pool: ['TahmKench', 'Braum', 'Lulu', 'Leona', 'Rell'] },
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

export const EXTENDED_GAME_3_SAMPLE = {
  gameNumber: 3,
  winner: 'C9',
  blueTeam: 'C9',
  redTeam: 'OPP',
  bluePicks: ['Gnar', 'JarvanIV', 'Taliyah', 'Kalista', 'Renata'],
  redPicks: ['Ornn', 'Zyra', 'Sylas', 'Xayah', 'Braum'],
};

export const SAMPLE_SCRIM_PAYLOADS = {
  coachBlock: {
    opponentKey: 'CUSTOM_SCRIM',
    opponentName: 'T1 Scrim Block #14 (Confidential)',
    region: 'KR Bootcamp Scrim',
    archetype: 'Jayce/Caitlyn Siege + Bard Roam Tempo',
    roster: {
      TOP: { player: 'Scrim Zeus', pool: ['Jayce', 'Camille', 'Rumble', 'Aatrox'] },
      JGL: { player: 'Scrim Oner', pool: ['LeeSin', 'Nocturne', 'Vi', 'XinZhao'] },
      MID: { player: 'Scrim Faker', pool: ['Azir', 'Ahri', 'Galio', 'Sylas'] },
      BOT: { player: 'Scrim Guma', pool: ['Caitlyn', 'Kalista', 'Varus', 'Jhin'] },
      SUP: { player: 'Scrim Keria', pool: ['Bard', 'Renata', 'TahmKench', 'Poppy'] },
    },
    priorGames: [
      {
        gameNumber: 1,
        winner: 'C9',
        blueTeam: 'C9',
        redTeam: 'CUSTOM_SCRIM',
        bluePicks: ['KSante', 'Vi', 'Ahri', 'Kaisa', 'Nautilus'],
        redPicks: ['Jayce', 'Nocturne', 'Azir', 'Varus', 'TahmKench'],
      },
      {
        gameNumber: 2,
        winner: 'CUSTOM_SCRIM',
        blueTeam: 'CUSTOM_SCRIM',
        redTeam: 'C9',
        bluePicks: ['Camille', 'LeeSin', 'Galio', 'Caitlyn', 'Bard'],
        redPicks: ['Rumble', 'Skarner', 'Orianna', 'Ashe', 'Braum'],
      },
    ],
  },
  gridSeriesState: {
    seriesState: {
      id: 'grid-series-2027-c9-scrim-88',
      opponentTeam: {
        id: 'grid-g2-scrim',
        name: 'LEC Flex Kings (GRID Series State)',
        region: 'EMEA International Scrim',
        archetype: 'Triple-Flex Gragas/Yone/Poppy Mindgames',
      },
      games: [
        {
          sequenceNumber: 1,
          teams: [
            {
              name: 'Cloud9 Kia',
              won: true,
              players: [
                { name: 'C9 Thanatos', role: 'TOP', character: { name: 'Rumble' } },
                { name: 'C9 Blaber', role: 'JGL', character: { name: 'Jarvan IV' } },
                { name: 'C9 Loki', role: 'MID', character: { name: 'Orianna' } },
                { name: 'C9 Zven', role: 'BOT', character: { name: 'Xayah' } },
                { name: 'C9 Vulcan', role: 'SUP', character: { name: 'Rakan' } },
              ],
            },
            {
              name: 'LEC Flex Kings',
              won: false,
              players: [
                { name: 'EU BrokenBlade', role: 'TOP', character: { name: 'Gragas' } },
                { name: 'EU SkewMond', role: 'JGL', character: { name: 'Wukong' } },
                { name: 'EU Caps', role: 'MID', character: { name: 'Yone' } },
                { name: 'EU Hans', role: 'BOT', character: { name: 'Kalista' } },
                { name: 'EU Labrov', role: 'SUP', character: { name: 'Renata Glasc' } },
              ],
            },
          ],
        },
      ],
    },
  },
};
