import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { play } from '../audio/sound';
import { usePrefs } from '../hooks/prefsContext';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { AUTHOR, AUTHOR_URL, CHANGELOG_URL, PYPI_URL, RELEASES_URL, REPO_URL } from '../links';
import { Icon } from './Icon';
import styles from './Layout.module.css';
import { LogoMark } from './Logo';
import { UpdatePrompt } from './UpdatePrompt';

const LINKS = [
  { to: '/play', label: 'Play' },
  { to: '/stats', label: 'Stats' },
  { to: '/rules', label: 'Rules' },
  { to: '/story', label: 'Story' },
];

function SoundToggle() {
  const { prefs, updatePrefs } = usePrefs();
  return (
    <button
      type="button"
      className="icon-btn"
      aria-pressed={!prefs.muted}
      aria-label={prefs.muted ? 'Turn sound on' : 'Turn sound off'}
      title={prefs.muted ? 'Sound off' : 'Sound on'}
      onClick={() => {
        updatePrefs({ muted: !prefs.muted });
        if (prefs.muted) setTimeout(() => play('click'), 0);
      }}
    >
      <Icon name={prefs.muted ? 'mute' : 'volume'} />
    </button>
  );
}

function Nav() {
  const { canInstall, install } = useInstallPrompt();
  const { pathname } = useLocation();
  // The menu belongs to the page it was opened on, so it closes when the page changes.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  return (
    <header className={styles.header}>
      <nav className={`container ${styles.nav}`} aria-label="Main">
        <Link to="/" className={styles.brand} aria-label="War, home">
          <LogoMark className={styles.mark} />
          <span className={styles.wordmark}>WAR</span>
        </Link>

        <ul className={`${styles.links} ${open ? styles.linksOpen : ''}`} id="nav-links">
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          {canInstall && (
            <button type="button" className="btn btn-sm" onClick={install}>
              <Icon name="install" /> <span className={styles.installText}>Install app</span>
            </button>
          )}
          <SoundToggle />
          <a
            className="icon-btn"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Source code on GitHub"
          >
            <Icon name="github" />
          </a>
          <button
            type="button"
            className={`icon-btn ${styles.menuButton}`}
            aria-expanded={open}
            aria-controls="nav-links"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerInner}`}>
        <div className={styles.footerBrand}>
          <Link to="/" className={styles.brand}>
            <LogoMark className={styles.mark} />
            <span className={styles.wordmark}>WAR</span>
          </Link>
          <p className="muted">
            The classic card game, rebuilt from a university assignment into a released product.
          </p>
        </div>
        <div className={styles.footerCols}>
          <div>
            <h2 className={styles.footerHeading}>Play</h2>
            <ul>
              <li>
                <Link to="/play">New match</Link>
              </li>
              <li>
                <Link to="/stats">Your stats</Link>
              </li>
              <li>
                <Link to="/rules">How to play</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className={styles.footerHeading}>Project</h2>
            <ul>
              <li>
                <Link to="/story">How it was built</Link>
              </li>
              <li>
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              </li>
              <li>
                <a href={CHANGELOG_URL} target="_blank" rel="noreferrer">
                  Changelog
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className={styles.footerHeading}>Terminal version</h2>
            <ul>
              <li>
                <a href={PYPI_URL} target="_blank" rel="noreferrer">
                  PyPI
                </a>
              </li>
              <li>
                <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                  Downloads
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className={`container ${styles.footerBottom}`}>
        <span>
          Made by{' '}
          <a href={AUTHOR_URL} target="_blank" rel="noreferrer">
            {AUTHOR}
          </a>{' '}
          · MIT License
        </span>
        <span className={styles.version}>v{__APP_VERSION__}</span>
      </div>
    </footer>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const inGame = pathname.startsWith('/play');

  // Start each page at the top, like a normal website. (Braces matter: newer
  // browsers make scrollTo return a Promise, which React would try to call
  // as the effect's clean-up function.)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main" className={styles.main} tabIndex={-1}>
        <Suspense fallback={<div className={styles.loading} aria-label="Loading" />}>
          <Outlet />
        </Suspense>
      </main>
      {!inGame && <Footer />}
      <UpdatePrompt />
    </>
  );
}
