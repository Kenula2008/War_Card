/**
 * The styled HTML match report, matching the one the terminal version saves
 * (port of format_html in war_card/report.py). It's a single self-contained
 * file, so it can be downloaded and opened anywhere.
 */

import { type Card, cardLabel, isJoker, isRed } from './cards';
import {
  biggestRound,
  type GameResult,
  gameWinner,
  type Player,
  type Round,
  roundWars,
  warCount,
} from './game';
import { describeSettings, type MatchSettings, matchScore, terminalCommand } from './match';

const STYLE = `
:root { --bg:#0f172a; --panel:#1e293b; --line:#334155; --text:#e2e8f0; --muted:#94a3b8;
        --human:#22c55e; --computer:#f97316; --war:#facc15; --red:#ef4444; }
* { box-sizing: border-box; }
body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
       background:var(--bg); color:var(--text); line-height:1.5; }
main { max-width: 960px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { margin:0; font-size:2rem; } h2 { margin:0 0 12px; font-size:1.3rem; }
.muted { color:var(--muted); }
.score { display:flex; gap:16px; align-items:center; justify-content:center;
         font-size:2.4rem; font-weight:700; margin:24px 0; }
.human { color:var(--human); } .computer { color:var(--computer); }
.panel { background:var(--panel); border:1px solid var(--line); border-radius:12px;
         padding:20px; margin:20px 0; }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px; }
.stat { background:var(--bg); border-radius:8px; padding:12px; }
.stat b { display:block; font-size:1.4rem; }
.bar { display:flex; height:10px; border-radius:5px; overflow:hidden; margin-top:12px; }
.bar .h { background:var(--human); } .bar .c { background:var(--computer); }
table { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
td, th { padding:6px 8px; border-bottom:1px solid var(--line); text-align:left; }
tr.war td { background:rgba(250,204,21,.08); }
.card { display:inline-block; min-width:3.2em; padding:1px 6px; border-radius:5px;
        background:#f8fafc; color:#0f172a; font-weight:700; text-align:center; }
.card.red { color:var(--red); } .card.joker { background:var(--war); }
.tag { font-size:.8rem; font-weight:700; color:var(--war); }
details summary { cursor:pointer; color:var(--muted); margin-top:8px; }
footer { text-align:center; margin-top:40px; }
`;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const PLAYER_NAME: Record<Player, string> = { human: 'Human', computer: 'Computer' };

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "07 December 2026, 15:33", like Python's "%d %B %Y, %H:%M". */
export function formatWhen(date: Date): string {
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function cardHtml(card: Card): string {
  const classes = ['card'];
  if (isRed(card)) classes.push('red');
  if (isJoker(card)) classes.push('joker');
  const label = isJoker(card) ? `${card.suit[0]}★` : cardLabel(card);
  return `<span class="${classes.join(' ')}" title="${escapeHtml(cardLabel(card))}">${label}</span>`;
}

function playerHtml(player: Player | null): string {
  if (player === null) return 'Tie';
  return `<span class="${player}">${PLAYER_NAME[player]}</span>`;
}

function roundRow(round: Round): string {
  const flips = round.flips
    .map((flip) => `${cardHtml(flip.human)} vs ${cardHtml(flip.computer)}`)
    .join(' &nbsp;→&nbsp; ');
  const wars = roundWars(round);
  let note = '';
  if (wars) note = ` <span class="tag">${wars === 1 ? 'WAR' : `WAR ×${wars}`}</span>`;
  if (round.forfeitedBy !== null) {
    note += ` <span class="muted">(${PLAYER_NAME[round.forfeitedBy]} ran out of cards)</span>`;
  }
  const css = wars ? ' class="war"' : '';
  return (
    `<tr${css}><td>${round.number}</td><td>${flips}${note}</td>` +
    `<td>${playerHtml(round.winner)}</td><td>${round.cardsWon}</td>` +
    `<td>${round.humanCards} – ${round.computerCards}</td></tr>`
  );
}

function gameSection(number: number, result: GameResult): string {
  const total = result.humanCards + result.computerCards || 1;
  const humanPct = (100 * result.humanCards) / total;
  const ending = result.hitRoundLimit ? 'Round limit reached' : 'Played to the end';
  const biggest = biggestRound(result);
  const biggestText = biggest ? `${biggest.cardsWon} cards (round ${biggest.number})` : '—';
  const winner = gameWinner(result);
  const rows = result.rounds.map(roundRow).join('\n');
  return `
<section class="panel">
  <h2>Game ${number} — ${playerHtml(winner)}${winner === null ? '' : ' wins'}</h2>
  <div class="stats">
    <div class="stat"><span class="muted">Rounds</span><b>${result.rounds.length}</b></div>
    <div class="stat"><span class="muted">Wars</span><b>${warCount(result)}</b></div>
    <div class="stat"><span class="muted">Final cards</span>
      <b><span class="human">${result.humanCards}</span> –
         <span class="computer">${result.computerCards}</span></b></div>
    <div class="stat"><span class="muted">Biggest win</span><b>${biggestText}</b></div>
  </div>
  <div class="bar"><div class="h" style="width:${humanPct.toFixed(1)}%"></div>
    <div class="c" style="width:${(100 - humanPct).toFixed(1)}%"></div></div>
  <p class="muted">${ending}.</p>
  <details><summary>Show all ${result.rounds.length} rounds</summary>
    <table>
      <thead><tr><th>#</th><th>Cards (Human vs Computer)</th><th>Winner</th><th>Won</th>
        <th>Cards after</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </details>
</section>`;
}

/** A styled, self-contained HTML page describing a whole match. */
export function formatHtml(
  results: readonly GameResult[],
  startedAt: Date,
  seed: number,
  settings: MatchSettings,
): string {
  const [human, computer] = matchScore(results);
  let headline = 'The match is a draw';
  if (human > computer) headline = '<span class="human">Human wins the match!</span>';
  else if (computer > human) headline = '<span class="computer">Computer wins the match!</span>';
  const games = results.map((result, i) => gameSection(i + 1, result)).join('\n');
  const command = terminalCommand(settings, seed);
  const replay = command
    ? `Replay this match in the terminal with <code>${command}</code>`
    : `Seed ${seed}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>War Card Game — Match Report</title>
<style>${STYLE}</style>
</head>
<body>
<main>
  <h1>War Card Game — Match Report</h1>
  <p class="muted">${escapeHtml(formatWhen(startedAt))} · ${escapeHtml(describeSettings(settings))} · Seed ${seed}</p>
  <div class="score"><span class="human">Human ${human}</span><span class="muted">–</span>
    <span class="computer">${computer} Computer</span></div>
  <p style="text-align:center;font-size:1.2rem">${headline}</p>
${games}
  <footer class="muted">${replay}</footer>
</main>
</body>
</html>
`;
}

/** A file name like the terminal's: [yy-mm-dd]_[HH-MM]_seed.html */
export function reportFileName(startedAt: Date, seed: number): string {
  const d = startedAt;
  const date = `${String(d.getFullYear()).slice(2)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `war-report_[${date}]_[${pad(d.getHours())}-${pad(d.getMinutes())}]_${seed}.html`;
}
