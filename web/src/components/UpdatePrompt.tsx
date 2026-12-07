import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

import { Icon } from './Icon';
import styles from './UpdatePrompt.module.css';

/**
 * Tells the player when the game is ready to work offline, and when a new
 * version has been downloaded (so it isn't swapped in the middle of a match).
 */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  // "Ready offline" is just news, so it goes away by itself. An update waits for the player.
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = setTimeout(() => setOfflineReady(false), 5000);
    return () => clearTimeout(timer);
  }, [offlineReady, needRefresh, setOfflineReady]);

  return (
    <AnimatePresence>
      {(offlineReady || needRefresh) && (
        <motion.div
          className={`glass ${styles.toast}`}
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
        >
          <Icon name={needRefresh ? 'sparkles' : 'offline'} className={styles.icon} />
          <p>{needRefresh ? 'A new version of War is ready.' : 'War is ready to play offline.'}</p>
          {needRefresh && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => updateServiceWorker(true)}
            >
              Reload
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={close}>
            <Icon name="close" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
