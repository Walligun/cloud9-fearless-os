/**
 * Cloud9 FearlessOS v3.0 — 1-Click Printable XSS-Safe Coach War-Room Dossier Exporter
 *
 * Generates a self-contained, print-ready HTML/PDF Coach Prep Packet with strict HTML escaping
 * across every dynamic and user-imported field (zero XSS surface), containing:
 *   1. Hard Fearless Lockout Vault & Live Draft State
 *   2. Dynamic Phase-1 (3 Bans) & Phase-2 (2 Bans) Pinch-Ban Sequence
 *   3. 4-Ply Alpha-Beta Adversarial Minimax Principal Variation & Trap-Pick Warnings
 *   4. 5-Axis Team Composition Radar Metrics, Active Pro Synergies & Pool Collapse Matrix
 *   5. 500-Run Bo5 Hard Fearless Monte Carlo Cascade Projection
 */
import { CHAMPIONS, TEAMS } from './grid-data.mjs';
import { recommendDraftActions, simulateBo5MonteCarlo } from './fearless-engine.mjs';
import { planFearlessBans } from './ban-planner.mjs';

const CHAMP_MAP = new Map(CHAMPIONS.map((c) => [c.id, c]));

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

function champName(id) {
  return CHAMP_MAP.get(id)?.name || String(id || '');
}

/**
 * Generates a complete, strictly HTML-escaped printable Coach War-Room Dossier.
 */
export function generateCoachDossier({
  teamKey = 'C9',
  opponentKey = 'OPP',
  teamsMap = TEAMS,
  priorGames = [],
  currentBans = [],
  ourPicks = [],
  oppPicks = [],
  targetRole = null,
  maxDepth = 4,
  currentOurScore = null,
  currentOppScore = null,
  matchTitle = '',
  coachNotes = '',
} = {}) {
  const depth = Number(maxDepth) === 3 ? 3 : 4;
  const recommendation = recommendDraftActions({
    teamKey,
    opponentKey,
    teamsMap,
    priorGames,
    currentBans,
    ourPicks,
    oppPicks,
    mode: 'PICK',
    targetRole,
    maxDepth: depth,
  });

  const banPlan = planFearlessBans({
    teamKey,
    opponentKey,
    teamsMap,
    priorGames,
    currentBans,
    ourPicks,
    oppPicks,
  });

  const inferredOurWins =
    currentOurScore !== null && currentOurScore !== undefined
      ? Number(currentOurScore)
      : Math.min(2, priorGames.filter((g) => g.winner === teamKey).length);
  const inferredOppWins =
    currentOppScore !== null && currentOppScore !== undefined
      ? Number(currentOppScore)
      : Math.min(2, priorGames.length - priorGames.filter((g) => g.winner === teamKey).length);

  const monteCarlo = simulateBo5MonteCarlo({
    teamKey,
    opponentKey,
    teamsMap,
    priorGames,
    currentOurScore: inferredOurWins,
    currentOppScore: inferredOppWins,
    runs: 500,
  });

  const generatedAt = new Date().toISOString();
  const gameNum = priorGames.length + 1;
  const oppProfile = recommendation.opponentProfile;
  const lookahead = recommendation.lookahead;
  const best = lookahead?.bestLine || recommendation.recommendations[0] || null;
  const traps = lookahead?.trapPicksDetected || [];
  const ourComp = recommendation.ourComp;
  const oppComp = recommendation.oppComp;
  const cp = banPlan.collapseProjection;

  const titleText = matchTitle.trim()
    ? matchTitle.trim()
    : `Cloud9 Kia vs ${oppProfile.name} — Game ${gameNum} Hard Fearless War-Room Dossier`;

  const lockedChips = recommendation.fearlessLocked.length
    ? recommendation.fearlessLocked
        .map((id) => `<span class="chip lock">${escapeHtml(champName(id))}</span>`)
        .join('')
    : '<span class="muted">Game 1 Fresh Board — 0 Hard Fearless Lockouts</span>';

  const renderBanRows = (bans) =>
    bans
      .map(
        (b) => `<tr>
          <td><strong>${escapeHtml(b.slot)}</strong></td>
          <td><strong>${escapeHtml(b.name)}</strong> <span class="tag">${escapeHtml(b.targetRole)}</span></td>
          <td>${escapeHtml(b.targetPlayer)}</td>
          <td class="mono">${b.oppRemainingBefore} &rarr; <strong class="${b.oppRemainingAfter <= 1 ? 'crit' : ''}">${b.oppRemainingAfter}</strong></td>
          <td class="mono"><strong>${escapeHtml(b.score)}</strong></td>
          <td>${escapeHtml(b.reasons.join(' · '))}</td>
        </tr>`
      )
      .join('');

  const pvBlock = best
    ? `<div class="pv-grid">
        <div class="pv-card ply1">
          <div class="ply-lbl">PLY 1 · C9 LOCK</div>
          <div class="pv-name">${escapeHtml(best.name)} <span class="tag">${escapeHtml(best.role)}</span></div>
          <div class="pv-meta">1-Ply: ${escapeHtml(best.naiveScore)} &rarr; Minimax: <strong>${escapeHtml(best.minimaxScore)}</strong></div>
          <div class="pv-swing">${best.winRateSwingPct >= 0 ? '+' : ''}${escapeHtml(best.winRateSwingPct)}% WR Swing</div>
        </div>
        <div class="pv-card ply2">
          <div class="ply-lbl">PLY 2 · ENEMY BEST COUNTER</div>
          ${
            best.enemyBestReply
              ? `<div class="pv-name">${escapeHtml(best.enemyBestReply.name)} <span class="tag">${escapeHtml(best.enemyBestReply.role)}</span></div>
                 <div class="pv-meta">${escapeHtml(best.enemyBestReply.player)} · Threat ${escapeHtml(best.enemyBestReply.score)}</div>
                 <div class="pv-reason">${escapeHtml(best.enemyBestReply.reason)}</div>`
              : '<div class="muted">Opponent draft complete</div>'
          }
        </div>
        <div class="pv-card ply3">
          <div class="ply-lbl">PLY 3 · C9 OPTIMAL PUNISH</div>
          ${
            best.ourFollowUpPunish
              ? `<div class="pv-name">${escapeHtml(best.ourFollowUpPunish.name)} <span class="tag">${escapeHtml(best.ourFollowUpPunish.role)}</span></div>
                 <div class="pv-meta">Follow-Up Score ${escapeHtml(best.ourFollowUpPunish.score)}</div>
                 <div class="pv-reason">${escapeHtml(best.ourFollowUpPunish.reason)}</div>`
              : '<div class="muted">Terminal C9 Lock</div>'
          }
        </div>
        <div class="pv-card ply4">
          <div class="ply-lbl">PLY 4 · ENEMY FINAL MITIGATION</div>
          ${
            best.enemyFinalMitigation
              ? `<div class="pv-name">${escapeHtml(best.enemyFinalMitigation.name)} <span class="tag">${escapeHtml(best.enemyFinalMitigation.role)}</span></div>
                 <div class="pv-meta">${escapeHtml(best.enemyFinalMitigation.player)} · Score ${escapeHtml(best.enemyFinalMitigation.score)}</div>
                 <div class="pv-reason">${escapeHtml(best.enemyFinalMitigation.reason)}</div>`
              : `<div class="muted">${depth === 3 ? '3-Ply Mode Active' : 'Opponent 5/5 Complete'}</div>`
          }
        </div>
      </div>`
    : '<p class="muted">No open pick slots available.</p>';

  const trapSection = traps.length
    ? `<div class="alert-trap">
        <strong>&#9888;&#65039; TRAP-PICK WARNINGS DETECTED (${traps.length}):</strong>
        <ul>
          ${traps.map((t) => `<li>${escapeHtml(t.trapWarning)}</li>`).join('')}
        </ul>
      </div>`
    : '<div class="alert-ok">&#9989; No high-severity 1-Ply Trap Picks detected among top candidates.</div>';

  const recRows = recommendation.recommendations
    .slice(0, 6)
    .map(
      (r, idx) => `<tr class="${r.isTrapPick ? 'row-trap' : ''}">
        <td class="mono">#${idx + 1}</td>
        <td><strong>${escapeHtml(r.name)}</strong> ${r.isTrapPick ? '<span class="badge-trap">TRAP</span>' : ''}</td>
        <td class="mono">${escapeHtml(r.role)} / ${escapeHtml(r.dmg)}</td>
        <td class="mono">${escapeHtml(r.naiveScore ?? r.score)}</td>
        <td class="mono"><strong>${escapeHtml(r.score)}</strong></td>
        <td class="mono">${r.winRateSwingPct >= 0 ? '+' : ''}${escapeHtml(r.winRateSwingPct)}%</td>
        <td>${escapeHtml(r.reasons.join(' · '))}</td>
      </tr>`
    )
    .join('');

  const radarAxes = [
    ['Engage', ourComp.engageScore, oppComp.engageScore],
    ['Scaling', ourComp.scalingScore, oppComp.scalingScore],
    ['Early Tempo', ourComp.earlyScore, oppComp.earlyScore],
    ['Peel / Frontline', ourComp.peelScore, oppComp.peelScore],
    ['Damage Balance', ourComp.damageBalanceScore, oppComp.damageBalanceScore],
  ];

  const radarRows = radarAxes
    .map(
      ([label, c9Val, oppVal]) => `<tr>
        <td><strong>${escapeHtml(label)}</strong></td>
        <td class="mono"><strong>${c9Val}</strong>/100</td>
        <td><div class="bar"><div class="bar-c9" style="width:${Math.min(100, c9Val)}%"></div></div></td>
        <td class="mono">${oppVal}/100</td>
        <td><div class="bar"><div class="bar-opp" style="width:${Math.min(100, oppVal)}%"></div></div></td>
      </tr>`
    )
    .join('');

  const rolePoolRows = Object.entries(recommendation.oppDepletion.byRole)
    .map(([role, info]) => {
      const impact = cp.perRoleImpact[role];
      return `<tr>
        <td><strong>${escapeHtml(role)}</strong></td>
        <td>${escapeHtml(info.player)}</td>
        <td class="mono">${info.remaining.length}/${info.total} <span class="risk-${escapeHtml(info.risk)}">${escapeHtml(info.risk)}</span></td>
        <td class="mono">${impact.after}/${info.total} <span class="risk-${escapeHtml(impact.riskAfter)}">${escapeHtml(impact.riskAfter)}</span></td>
        <td>${escapeHtml(info.remaining.map(champName).join(', ') || '0 COMFORT PICKS LEFT')}</td>
      </tr>`;
    })
    .join('');

  const deniedSynHtml = banPlan.synergiesDenied.length
    ? banPlan.synergiesDenied
        .map(
          (s) =>
            `<span class="chip syn">${escapeHtml(s.pair.map(champName).join(' + '))}: ${escapeHtml(s.label)} (Ban ${escapeHtml(s.deniedByName)})</span>`
        )
        .join('')
    : '<span class="muted">No active enemy synergy pairs open.</span>';

  const coachNotesBlock = coachNotes.trim()
    ? `<section class="card">
        <h2>Coach Stage Notes</h2>
        <p class="notes">${escapeHtml(coachNotes.trim())}</p>
      </section>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(titleText)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    color: #0f172a;
    background: #f8fafc;
    margin: 0;
    padding: 20px;
    line-height: 1.42;
    font-size: 13px;
  }
  .dossier { max-width: 960px; margin: 0 auto; }
  .banner {
    background: linear-gradient(120deg, #030a17 0%, #07284f 62%, #0077b6 100%);
    color: #f8fafc;
    padding: 18px 22px;
    border-radius: 12px;
    border-bottom: 4px solid #00aeef;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .banner h1 { margin: 0; font-size: 20px; letter-spacing: -.01em; }
  .banner .meta { font-size: 12px; color: #bae6fd; margin-top: 4px; }
  .print-btn {
    background: #00aeef;
    color: #021426;
    border: none;
    padding: 8px 14px;
    border-radius: 8px;
    font-weight: 800;
    font-size: 12px;
    cursor: pointer;
  }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-top: 3px solid #00aeef;
    border-radius: 9px;
    padding: 10px 12px;
  }
  .kpi .lbl { font-size: 11px; color: #475569; font-weight: 700; text-transform: uppercase; }
  .kpi .val { font-size: 20px; font-weight: 900; color: #0f172a; margin-top: 2px; font-family: ui-monospace, Menlo, monospace; }
  .kpi .sub { font-size: 11px; color: #64748b; }
  .card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 12px;
    break-inside: avoid;
  }
  .card h2 {
    margin: 0 0 9px;
    font-size: 14px;
    color: #0369a1;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .muted { color: #64748b; font-size: 12px; }
  .chip {
    display: inline-block;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    margin: 2px 4px 2px 0;
  }
  .chip.lock { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; text-decoration: line-through; }
  .chip.c9 { background: #e0f2fe; color: #075985; border: 1px solid #7dd3fc; }
  .chip.opp { background: #ffedd5; color: #9a3412; border: 1px solid #fdba74; }
  .chip.syn { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
  .tag { font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 4px; background: #e2e8f0; color: #334155; }
  .badge-trap { font-size: 10px; font-weight: 900; padding: 1px 5px; border-radius: 4px; background: #fef3c7; color: #b45309; border: 1px solid #f59e0b; }
  .pv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
  .pv-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 10px; background: #f8fafc; }
  .pv-card.ply1 { border-top: 3px solid #00aeef; }
  .pv-card.ply2 { border-top: 3px solid #ef4444; }
  .pv-card.ply3 { border-top: 3px solid #10b981; }
  .pv-card.ply4 { border-top: 3px solid #f97316; }
  .ply-lbl { font-size: 10px; font-weight: 800; color: #475569; font-family: ui-monospace, Menlo, monospace; }
  .pv-name { font-size: 14px; font-weight: 900; margin-top: 3px; color: #0f172a; }
  .pv-meta { font-size: 11px; color: #475569; margin-top: 3px; }
  .pv-reason { font-size: 11px; color: #334155; margin-top: 4px; }
  .pv-swing { font-size: 11px; font-weight: 800; color: #047857; margin-top: 5px; font-family: ui-monospace, Menlo, monospace; }
  .alert-trap { background: #fffbeb; border: 1px solid #f59e0b; border-left: 4px solid #d97706; padding: 9px 12px; border-radius: 7px; color: #78350f; margin-bottom: 10px; }
  .alert-trap ul { margin: 5px 0 0 18px; padding: 0; }
  .alert-ok { background: #ecfdf5; border: 1px solid #6ee7b7; padding: 7px 10px; border-radius: 7px; color: #065f46; margin-bottom: 10px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 7px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
  .row-trap { background: #fffbeb; }
  .crit, .risk-CRITICAL, .risk-COLLAPSED { color: #b91c1c; font-weight: 800; }
  .risk-WARNING { color: #b45309; font-weight: 800; }
  .risk-HEALTHY { color: #047857; font-weight: 800; }
  .bar { height: 8px; background: #e2e8f0; border-radius: 99px; overflow: hidden; min-width: 90px; }
  .bar-c9 { height: 100%; background: #00aeef; }
  .bar-opp { height: 100%; background: #ef4444; }
  .mc-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .mc-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 10px; text-align: center; }
  .notes { white-space: pre-wrap; margin: 0; color: #1e293b; }
  .footer { text-align: center; color: #64748b; font-size: 11px; margin-top: 12px; }
  @media print {
    body { background: #ffffff; padding: 0; }
    .print-btn { display: none; }
    .banner { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div class="dossier">
  <header class="banner">
    <div>
      <h1>&#9729;&#65039; Cloud9 FearlessOS v3.0 — Coach War-Room Dossier</h1>
      <div class="meta">${escapeHtml(titleText)} &middot; ${escapeHtml(oppProfile.region)} &middot; Generated ${escapeHtml(generatedAt)}</div>
    </div>
    <button type="button" class="print-btn" onclick="window.print()">&#128424;&#65039; Print / Save PDF</button>
  </header>

  <div class="kpi-row">
    <div class="kpi">
      <div class="lbl">Live Board Win Prob</div>
      <div class="val">${escapeHtml(recommendation.estimatedWinProbability)}%</div>
      <div class="sub">Game ${gameNum} (${escapeHtml(inferredOurWins)}-${escapeHtml(inferredOppWins)} Series)</div>
    </div>
    <div class="kpi">
      <div class="lbl">500-Run Bo5 Series Win</div>
      <div class="val">${escapeHtml(monteCarlo.seriesWinProbability)}%</div>
      <div class="sub">Silver Scrapes Rate: ${escapeHtml(monteCarlo.silverScrapesRatePct)}%</div>
    </div>
    <div class="kpi">
      <div class="lbl">${depth}-Ply Alpha-Beta Engine</div>
      <div class="val">${escapeHtml(lookahead?.pruningEfficiencyPct ?? 0)}% Pruned</div>
      <div class="sub">${escapeHtml(lookahead?.nodesEvaluated ?? 0)} eval / ${escapeHtml(lookahead?.prunedNodes ?? 0)} cut (${escapeHtml(lookahead?.solveTimeMs ?? 0)} ms)</div>
    </div>
    <div class="kpi">
      <div class="lbl">Opp G3-G5 Collapse Risk</div>
      <div class="val">${escapeHtml(cp.afterPhase2CollapseProbPct)}%</div>
      <div class="sub">Baseline ${escapeHtml(cp.baselineCollapseProbPct)}% (+${escapeHtml(cp.collapseGainPct)}% w/ Pinch Bans)</div>
    </div>
  </div>

  ${coachNotesBlock}

  <section class="card">
    <h2>
      <span>1. Hard Fearless Lockout Vault &amp; Stage Board</span>
      <span class="mono">${recommendation.fearlessLockedCount} Permanently Locked</span>
    </h2>
    <div style="margin-bottom:8px"><strong>Locked Out (Prior Games):</strong> ${lockedChips}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;font-size:12px">
      <div><strong>C9 Picks:</strong> ${ourPicks.length ? ourPicks.map((id) => `<span class="chip c9">${escapeHtml(champName(id))}</span>`).join('') : '<span class="muted">None</span>'}</div>
      <div><strong>${escapeHtml(oppProfile.name)} Picks:</strong> ${oppPicks.length ? oppPicks.map((id) => `<span class="chip opp">${escapeHtml(champName(id))}</span>`).join('') : '<span class="muted">None</span>'}</div>
      <div><strong>Active Game Bans:</strong> ${currentBans.length ? currentBans.map((id) => `<span class="chip lock">${escapeHtml(champName(id))}</span>`).join('') : '<span class="muted">None</span>'}</div>
    </div>
  </section>

  <section class="card">
    <h2>
      <span>2. Dynamic Fearless Phase-1 (3 Bans) &amp; Phase-2 (2 Bans) Pinch-Ban Sequence</span>
      <span class="mono">Collapse Risk: ${escapeHtml(cp.baselineCollapseProbPct)}% &rarr; ${escapeHtml(cp.afterPhase2CollapseProbPct)}%</span>
    </h2>
    <p style="margin:0 0 8px;font-size:12px;color:#334155">${escapeHtml(banPlan.coachSummary)}</p>
    <h3 style="margin:6px 0 4px;font-size:12px;color:#0f172a">Phase 1 — Opening Pinch Bans (B1–B3)</h3>
    <table>
      <thead><tr><th>Slot</th><th>Ban Target</th><th>Player</th><th>Pool</th><th>Score</th><th>Tactical Rationale</th></tr></thead>
      <tbody>${renderBanRows(banPlan.phase1Bans)}</tbody>
    </table>
    <h3 style="margin:10px 0 4px;font-size:12px;color:#0f172a">Phase 2 — Adaptive Counter &amp; Synergy Bans (B4–B5)</h3>
    <table>
      <thead><tr><th>Slot</th><th>Ban Target</th><th>Player</th><th>Pool</th><th>Score</th><th>Tactical Rationale</th></tr></thead>
      <tbody>${renderBanRows(banPlan.phase2Bans)}</tbody>
    </table>
    <div style="margin-top:8px"><strong>Enemy Pro Synergies Disrupted:</strong> ${deniedSynHtml}</div>
  </section>

  <section class="card">
    <h2>
      <span>3. ${depth}-Ply Alpha-Beta Adversarial Minimax Principal Variation &amp; Trap-Pick Radar</span>
      <span class="mono">${escapeHtml(lookahead?.solveTimeMs ?? 0)} ms &middot; ${escapeHtml(lookahead?.nodesEvaluated ?? 0)} nodes &middot; ${escapeHtml(lookahead?.pruningEfficiencyPct ?? 0)}% pruned</span>
    </h2>
    ${pvBlock}
    ${trapSection}
    <table>
      <thead><tr><th>#</th><th>Champion</th><th>Role / Dmg</th><th>1-Ply</th><th>Minimax</th><th>WR Swing</th><th>Audit Reasons</th></tr></thead>
      <tbody>${recRows}</tbody>
    </table>
  </section>

  <section class="card">
    <h2>
      <span>4. 5-Axis Team Comp Radar Metrics &amp; Opponent Role-Pool Collapse Matrix</span>
      <span class="mono">C9 ${ourComp.adCount}AD/${ourComp.apCount}AP vs OPP ${oppComp.adCount}AD/${oppComp.apCount}AP</span>
    </h2>
    <table style="margin-bottom:10px">
      <thead><tr><th>Radar Axis</th><th>C9 Score</th><th>Cloud9 Profile</th><th>OPP Score</th><th>Opponent Profile</th></tr></thead>
      <tbody>${radarRows}</tbody>
    </table>
    <div style="margin-bottom:8px;font-size:12px">
      <strong>C9 Active Synergies:</strong> ${ourComp.activeSynergies.length ? escapeHtml(ourComp.activeSynergies.map((s) => `${s.pair.join('+')} (${s.label})`).join(' · ')) : '<span class="muted">None locked yet</span>'}
    </div>
    <table>
      <thead><tr><th>Role</th><th>Opponent Player</th><th>Current Pool</th><th>Post-Ban Plan</th><th>Remaining Playable Comfort Champions</th></tr></thead>
      <tbody>${rolePoolRows}</tbody>
    </table>
  </section>

  <section class="card">
    <h2>
      <span>5. 500-Run Bo5 Hard Fearless Monte Carlo Cascade</span>
      <span class="mono">Deterministic Seeded Simulation</span>
    </h2>
    <div class="mc-grid">
      <div class="mc-box">
        <div class="muted">Bo5 Series Win Prob</div>
        <div class="mono" style="font-size:18px;font-weight:900;color:#047857">${escapeHtml(monteCarlo.seriesWinProbability)}%</div>
      </div>
      <div class="mc-box">
        <div class="muted">Game 3 / 4 / 5 Win %</div>
        <div class="mono" style="font-size:14px;font-weight:800;margin-top:3px">${escapeHtml(monteCarlo.projectedGameWinRates.game3 ?? '--')}% / ${escapeHtml(monteCarlo.projectedGameWinRates.game4 ?? '--')}% / ${escapeHtml(monteCarlo.projectedGameWinRates.game5 ?? '--')}%</div>
      </div>
      <div class="mc-box">
        <div class="muted">Opp Role Collapses / Bo5</div>
        <div class="mono" style="font-size:18px;font-weight:900;color:#b91c1c">${escapeHtml(monteCarlo.avgOppRoleCollapsesPerSeries)}</div>
      </div>
      <div class="mc-box">
        <div class="muted">C9 Role Collapses / Bo5</div>
        <div class="mono" style="font-size:18px;font-weight:900;color:#0369a1">${escapeHtml(monteCarlo.avgOurRoleCollapsesPerSeries)}</div>
      </div>
    </div>
  </section>

  <footer class="footer">
    Cloud9 FearlessOS v3.0 &middot; Zero-Hallucination Deterministic Draft Intelligence &middot; Cloud9 &times; JetBrains Hackathon
  </footer>
</div>
</body>
</html>`;

  const safeSlug = String(opponentKey || 'opp').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return {
    ok: true,
    filename: `cloud9-fearless-v3-g${gameNum}-${safeSlug}-dossier.html`,
    generatedAt,
    html,
    summary: {
      gameNumber: gameNum,
      opponentName: oppProfile.name,
      plyDepth: depth,
      fearlessLockedCount: recommendation.fearlessLockedCount,
      estimatedWinProbability: recommendation.estimatedWinProbability,
      seriesWinProbability: monteCarlo.seriesWinProbability,
      phase1Bans: banPlan.phase1Bans.map((b) => b.championId),
      phase2Bans: banPlan.phase2Bans.map((b) => b.championId),
    },
  };
}
