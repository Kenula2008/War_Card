/** Stands in for vite-plugin-pwa's virtual module in tests (there's no service worker there). */
export function useRegisterSW() {
  return {
    offlineReady: [false, () => {}] as const,
    needRefresh: [false, () => {}] as const,
    updateServiceWorker: async () => {},
  };
}
