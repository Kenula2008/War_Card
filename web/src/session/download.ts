import type { GameResult } from '../engine/game';
import type { MatchSettings } from '../engine/match';
import { formatHtml, reportFileName } from '../engine/report';

/** Save a match report as an HTML file through the browser's download. */
export function downloadReport(
  results: readonly GameResult[],
  settings: MatchSettings,
  seed: number,
  startedAt: Date,
): void {
  const page = formatHtml(results, startedAt, seed, settings);
  const url = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = reportFileName(startedAt, seed);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
