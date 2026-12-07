import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach } from 'vitest';

// Engine tests run in plain Node; everything below is for browser (jsdom) tests.
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');

  // jsdom doesn't implement these browser features. Tests run as if the
  // player prefers reduced motion, so animations finish instantly.
  window.matchMedia ??= (query: string) =>
    ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
  // Like newer browsers, scrollTo returns a Promise (an effect must not return it).
  window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;
  // Scroll-triggered fade-ins: treat everything as already on screen.
  window.IntersectionObserver ??= class {
    readonly root = null;
    readonly rootMargin = '';
    readonly thresholds = [];
    private readonly callback: IntersectionObserverCallback;
    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }
    observe(target: Element) {
      this.callback(
        [{ isIntersecting: true, target, intersectionRatio: 1 } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };

  // React reports mistakes (like an effect returning a non-function) through
  // console.error. Treat them as test failures instead of easy-to-miss noise.
  let consoleErrors: unknown[][] = [];
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    consoleErrors.push(args);
    originalError(...args);
  };

  beforeEach(() => {
    localStorage.clear();
    consoleErrors = [];
  });
  afterEach(() => {
    cleanup();
    if (consoleErrors.length > 0) {
      const messages = consoleErrors.map((args) => args.join(' ')).join('\n');
      throw new Error(`console.error was called:\n${messages}`);
    }
  });
}
