import type { Suit } from '../engine/cards';

/** Suits drawn as SVG, so they look the same everywhere (some phones turn ♥ into an emoji). */
const PATHS: Record<Suit, string> = {
  '♠': 'M12 1.8c-.6.6-8.5 6.6-9.9 10.6-1.1 3.3 1.1 6.4 4.4 6.4 2 0 3.5-1 4.4-2.4-.3 2.6-1.3 4.6-3.2 5.8h8.6c-1.9-1.2-2.9-3.2-3.2-5.8.9 1.4 2.4 2.4 4.4 2.4 3.3 0 5.5-3.1 4.4-6.4C20.5 8.4 12.6 2.4 12 1.8Z',
  '♥': 'M12 21.6c-.5-.4-8-5.3-10-10.1C.6 7.8 2.8 3.4 7 3.4c2.1 0 3.8 1.2 5 3 1.2-1.8 2.9-3 5-3 4.2 0 6.4 4.4 5 8.1-2 4.8-9.5 9.7-10 10.1Z',
  '♦': 'M12 1.5c.4 0 .7.2 1 .5l7.6 8.9c.5.6.5 1.6 0 2.2L13 22c-.3.3-.6.5-1 .5s-.7-.2-1-.5l-7.6-8.9c-.5-.6-.5-1.6 0-2.2L11 2c.3-.3.6-.5 1-.5Z',
  '♣': 'M12 1.9a4.9 4.9 0 0 0-3.8 8 4.9 4.9 0 1 0 2.5 7c-.3 2.1-1.2 3.8-2.9 4.8h8.4c-1.7-1-2.6-2.7-2.9-4.8a4.9 4.9 0 1 0 2.5-7 4.9 4.9 0 0 0-3.8-8Z',
};

interface Props {
  suit: Suit;
  className?: string;
}

export function SuitIcon({ suit, className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d={PATHS[suit]} fill="currentColor" />
    </svg>
  );
}
