import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

// Changing a model must also change its request URL on phones that have cached it.
const modelFolder = new URL('./public/models/', import.meta.url);
const modelRevisions = Object.fromEntries(readdirSync(modelFolder)
  .filter(name => name.endsWith('.glb'))
  .map(name => [`models/${name}`, createHash('sha256')
    .update(readFileSync(new URL(name, modelFolder))).digest('hex').slice(0, 16)]));

export default defineConfig({
  // Relative paths so the built game works from any folder, static host, or inside an iOS app wrapper.
  base: './',
  define: { __MODEL_REVISIONS__: JSON.stringify(modelRevisions) },
  // Match the native project's iOS 15 minimum, including bundled dependencies.
  build: { target: 'safari15' },
  server: {
    // Listen on the home network too, so a phone or tablet on the same wifi can open the game.
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
