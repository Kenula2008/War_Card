import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

const background = '#0b0a16';

/** App icons for phones and desktops, generated from the logo at build time. */
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background } },
  },
  images: ['public/favicon.svg'],
});
