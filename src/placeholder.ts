const FIGURE_SPACE = '\u2007';
const WORD = 5;

// Loading-state text: figure spaces (each a digit wide, never collapsed) in words of WORD, so a long blank wraps like
// copy does. Styled as a bone by `.sk`; it never carries data.
export function blank(width: number): string {
  const words: string[] = [];
  for (let left = width; left > 0; left -= WORD) words.push(FIGURE_SPACE.repeat(Math.min(WORD, left)));
  return words.join(' ');
}
