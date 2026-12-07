import { Link } from 'react-router';

import { Icon } from '../components/Icon';
import { PlayingCard } from '../components/PlayingCard';
import { useTitle } from '../hooks/useTitle';

export default function NotFound() {
  useTitle('Page not found');
  return (
    <div
      className="container"
      style={{
        display: 'grid',
        justifyItems: 'center',
        gap: 18,
        padding: '96px 0 40px',
        textAlign: 'center',
      }}
    >
      <PlayingCard
        card={{ rank: 'Joker', suit: 'Black', value: 15 }}
        size="lg"
        glow="war"
        style={{ rotate: '-6deg' }}
      />
      <span className="eyebrow">404</span>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)' }}>That card isn't in the deck.</h1>
      <p className="muted">The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn btn-primary">
        <Icon name="arrowLeft" /> Back to the start
      </Link>
    </div>
  );
}
