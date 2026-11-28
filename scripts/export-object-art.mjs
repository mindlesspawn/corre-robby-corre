// Bundle reviewed library pictures at game resolution, preserving the source originals.
// Pass a local Playwright module path: node scripts/export-object-art.mjs <playwright-module>
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(pathToFileURL(process.argv[2]).href);
const catalog = JSON.parse(await readFile('art-library/catalog.json', 'utf8'));
const rendering = JSON.parse(await readFile('art-library/library-rendering.json', 'utf8'));
const symbols = {
  apple: '🍎', banana: '🍌', mango: '🥭', avocado: '🥑', strawberry: '🍓', pear: '🍐',
  ball: '⚽', bus: '🚌', cup: '☕', backpack: '🎒', spoon: '🥄',
  crown: '👑', castle: '🏰', wand: '🪄', key: '🔑', gem: '💎', flower: '🌸', tree: '🌳',
};
await mkdir('public/art/objects', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const manifest = [];
try {
  const page = await browser.newPage();
  for (const [id, symbol] of Object.entries(symbols)) {
    const source = catalog.assets.find(asset => asset.id === id);
    const layout = rendering.records.find(record => record.id === id);
    const bytes = await readFile(`art-library/${source.source.originalFile}`);
    if (createHash('sha256').update(bytes).digest('hex') !== source.source.sha256) throw new Error(`Source changed: ${id}`);
    const encoded = await page.evaluate(async ({ data, bounds, occupancy }) => {
      const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
      const scale = 256 * occupancy / Math.max(bounds.width, bounds.height);
      context.drawImage(img, 128 - (bounds.x + bounds.width / 2) * scale,
        128 - (bounds.y + bounds.height / 2) * scale, img.width * scale, img.height * scale);
      return canvas.toDataURL('image/png').split(',')[1];
    }, { data: bytes.toString('base64'), bounds: layout.bounds, occupancy: layout.targetOccupancy });
    const output = Buffer.from(encoded, 'base64');
    const hash = createHash('sha256').update(output).digest('hex');
    const file = `${id}-${hash.slice(0, 8)}.png`;
    await writeFile(`public/art/objects/${file}`, output);
    manifest.push({ id, symbol, file, bytes: output.length, sha256: hash,
      sourceSha256: source.source.sha256, generationId: source.source.generationId,
      service: source.source.service, model: source.source.model, labels: source.labels });
  }
} finally { await browser.close(); }
await writeFile('public/art/objects/provenance.json', JSON.stringify({
  export: '256px PNG; transparent; visible bounds centered at the approved library size; originals retained locally.',
  reference: 'Noto Emoji by Google, Copyright 2013 Google, Inc.; generated variants. Upstream notices in ../emoji/.',
  assets: manifest,
}, null, 2) + '\n');
await writeFile('src/object-art.js', '// Reviewed Higgsfield library art, exported by scripts/export-object-art.mjs.\nexport const OBJECT_ART = ' +
  JSON.stringify(Object.fromEntries(manifest.map(asset => [asset.symbol, `./art/objects/${asset.file}`])), null, 2) + ';\n');
console.log(`Exported ${manifest.length} pictures, ${manifest.reduce((sum, asset) => sum + asset.bytes, 0)} bytes total.`);
