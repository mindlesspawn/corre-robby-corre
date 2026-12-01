// Catch stale or missing bundled artwork before the project reaches Xcode.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { CHARACTERS } from '../src/characters.js';
import { SCENERY } from '../src/scenery.js';
import { ADVENTURE_TOWER } from '../src/block-buildings.js';

const root = new URL('../', import.meta.url);
const web = new URL('dist/', root);
const native = new URL('ios/App/App/public/', root);

async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(new URL(prefix, directory), { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await files(directory, `${name}/`));
    else result.push(name);
  }
  return result;
}

const bundled = await files(web);
for (const file of bundled) {
  assert.deepEqual(await readFile(new URL(file, native)), await readFile(new URL(file, web)),
    `Stale iOS resource: ${file}. Run npm run ios again.`);
}
for (const { look } of [...CHARACTERS, ...SCENERY, ADVENTURE_TOWER]) {
  assert(bundled.includes(look.src), `Missing bundled model: ${look.src}`);
}
for (const file of ['art/ui/home.svg', 'privacy.html', 'licenses/index.html', 'licenses/fredoka-OFL.txt']) {
  assert(bundled.includes(file), `Missing bundled resource: ${file}`);
}
const config = JSON.parse(await readFile(new URL('capacitor.config.json', root)));
const nativeConfig = JSON.parse(await readFile(new URL('ios/App/App/capacitor.config.json', root)));
assert.equal(nativeConfig.appId, config.appId);
assert(!nativeConfig.server?.url, 'The iOS app must launch bundled files, not a development server.');
const project = await readFile(new URL('ios/App/App.xcodeproj/project.pbxproj', root), 'utf8');
assert(project.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${config.appId};`));
assert(project.includes('PrivacyInfo.xcprivacy in Resources'));
const iconCatalog = new URL('ios/App/App/Assets.xcassets/AppIcon.appiconset/', root);
const iconContents = JSON.parse(await readFile(new URL('Contents.json', iconCatalog)));
const appIcon = iconContents.images.find(image => image.size === '1024x1024');
assert(appIcon?.filename, 'Missing 1024px iOS app icon.');
for (const [url, size] of [[new URL(appIcon.filename, iconCatalog), 1024],
  [new URL('icon-512.png', web), 512], [new URL('icon-180.png', web), 180]]) {
  const png = await readFile(url);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid icon PNG: ${url}`);
  assert.equal(png.readUInt32BE(16), size, `Incorrect icon width: ${url}`);
  assert.equal(png.readUInt32BE(20), size, `Incorrect icon height: ${url}`);
  assert.equal(png[24], 8, `Icon must use 8-bit channels: ${url}`);
  assert.equal(png[25], 2, `Icon must be opaque RGB without an alpha channel: ${url}`);
}
console.log(`Verified ${bundled.length} synchronized iOS assets, all eight models, app icons, and native bundle settings.`);
