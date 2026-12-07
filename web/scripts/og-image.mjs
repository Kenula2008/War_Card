// Makes public/og-image.png, the picture shown when the site is shared on
// LinkedIn and elsewhere: the real home page hero, captured at 1200x630.
//
// Usage: npm run build && npx vite preview --port 4173 (in another terminal), then
//        node scripts/og-image.mjs [browser channel, e.g. msedge]
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: process.argv[2] });
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await page.goto('http://localhost:4173/War_Card/', { waitUntil: 'networkidle' });
await page.addStyleTag({
  content: `
    header, [role="status"], .skip-link { display: none !important; }
    main > section:first-child { min-height: 630px !important; padding: 40px 64px !important; max-width: none !important; }
  `,
});
// Swap the small perks line for the address, which is more useful in a preview.
await page.evaluate(() => {
  const perks = document.querySelector('main section ul');
  if (perks) {
    perks.outerHTML =
      '<p style="font-family:var(--font-mono);color:var(--brand-2);font-size:1.05rem;letter-spacing:.02em">kenula2008.github.io/War_Card</p>';
  }
});
await page.waitForTimeout(2500); // let the cards deal in
await page.screenshot({ path: 'public/og-image.png' });
await browser.close();
console.log('Wrote public/og-image.png');
