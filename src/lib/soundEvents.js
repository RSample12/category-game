/**
 * Pure mapping from "what just changed in the game" to "which sound to play".
 * Kept separate from the audio code so it can be unit-tested without a browser.
 */
export function soundFor(prev, next) {
  if (!prev || prev === next) return null;

  if (prev.screen !== next.screen) {
    switch (next.screen) {
      case 'dealing':
        return 'shuffle';
      case 'handoff':
        // coming straight from a turn that ended in an accusation
        if (prev.screen === 'turn') {
          if (['accused', 'honest'].includes(next.report?.kind)) return 'wrong';
          if (next.report?.kind === 'cracked') return next.report.took === undefined ? 'win' : 'handoff'; // a knockout; with the choice, the win sound already played
          if (next.report?.kind === 'out') return 'lose';
          if (next.report?.timeUp) return 'timeup';
        }
        return 'handoff';
      case 'over':
        return next.reason === 'solved' ? 'win' : 'lose';
      case 'turn':
        return prev.screen === 'handoff' ? 'start' : null;
      case 'setup':
        return 'close'; // home, or New category
      default:
        return null;
    }
  }

  if (next.screen === 'reveal' && prev.revealStep !== next.revealStep) return 'flip';

  if (next.screen === 'turn') {
    const before = prev.boards[next.current].pending.length;
    const after = next.boards[next.current].pending.length;
    if (after > before) return 'stamp';
    if (after < before) return 'undo';
    if (next.boards[next.current].locked?.length < prev.boards[next.current].locked?.length) return 'undo'; // One lie: brought back
    if (prev.sheet?.type === 'lie' && next.caught[next.targets[next.current]]) return 'cardflip'; // caught
    if (!prev.sheet && next.sheet) return next.sheet.type === 'takeover' ? 'win' : 'sheet';
    if (prev.sheet && !next.sheet) return 'close'; // a guess called off
    if (prev.mode !== next.mode) return next.mode === 'guess' ? 'guessmode' : 'elimmode';
  }
  return null;
}
