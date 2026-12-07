import { useEffect } from 'react';

const SITE = 'War — the card game';

/** Sets the browser tab title for a page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Classic & Tactics`;
  }, [title]);
}
