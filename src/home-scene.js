import * as THREE from 'three';
import { HOME_ITEMS, HOME_THEMES, BLOCK_STEP, BLOCK_HEIGHT } from './home-progress.js';
import { WORLD_SCALE, sectionOrigin, sectionNeighbors, worldBounds } from './home-world.js';
import { CASTLE_COLORS, castleColor } from './castle-colors.js';

function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
  part.position.set(x, y, z); parent.add(part); return part;
}
const ball = (g, r, color, x, y, z) => mesh(g, new THREE.SphereGeometry(r, 12, 8), color, x, y, z);
const cylinder = (g, r, h, color, x, y, z) => mesh(g, new THREE.CylinderGeometry(r, r, h, 16), color, x, y, z);
const box = (g, w, h, d, color, x, y, z) => mesh(g, new THREE.BoxGeometry(w, h, d), color, x, y, z);
function star(parent, size, color, x, y, z) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = size * (i % 2 ? 0.46 : 1);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return mesh(parent, new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), color, x, y, z);
}

export function buildHomePiece(id) {
  const item = HOME_ITEMS[id];
  if (!item) throw new Error(`Unknown home piece: ${id}`);
  const g = new THREE.Group(), c = item.color;
  g.name = id;
  switch (item.kind) {
    case 'flowers':
      for (let i = 0; i < 5; i++) {
        const x = (i % 3 - 1) * 0.4, z = Math.floor(i / 3) * 0.45 - 0.2, y = 0.35 + i % 2 * 0.18;
        cylinder(g, 0.035, y, '#4c9a66', x, y / 2, z);
        for (let p = 0; p < 5; p++) ball(g, 0.14, i % 2 ? '#ffe48c' : c, x + Math.cos(p * 1.257) * 0.15, y + Math.sin(p * 1.257) * 0.15, z);
        ball(g, 0.1, '#ffd055', x, y, z + 0.09);
      }
      break;
    case 'mushrooms':
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.55, h = i === 1 ? 0.65 : 0.4;
        cylinder(g, 0.11, h, '#fff0d0', x, h / 2, 0);
        ball(g, 0.32, i === 1 ? c : '#eec16d', x, h, 0).scale.y = 0.55;
        for (const side of [-1, 1]) ball(g, 0.065, '#fff7e1', x + side * 0.14, h + 0.13, 0.1);
      }
      break;
    case 'ferns':
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        const leaf = ball(g, 0.5, i % 2 ? '#85cc94' : c, Math.cos(angle) * 0.3, 0.3, Math.sin(angle) * 0.3);
        leaf.scale.set(0.3, 1, 0.45); leaf.rotation.z = -Math.cos(angle) * 0.65;
      }
      break;
    case 'bamboo':
      for (let i = 0; i < 3; i++) {
        const h = 1.15 + i * 0.3, x = (i - 1) * 0.35;
        cylinder(g, 0.08, h, c, x, h / 2, 0);
        for (let j = 1; j < 4; j++) cylinder(g, 0.1, 0.04, '#c3df8c', x, j * h / 4, 0);
        const leaf = ball(g, 0.4, '#418e67', x + 0.17, h - 0.15, 0); leaf.scale.set(1, 0.17, 0.55); leaf.rotation.z = 0.3;
      }
      break;
    case 'tree':
      cylinder(g, 0.15, 1.1, '#aa795a', 0, 0.55, 0);
      for (const [x, y, z, r] of [[0, 1.5, 0, 0.7], [-0.45, 1.25, 0, 0.5], [0.45, 1.3, 0.1, 0.5]]) ball(g, r, c, x, y, z);
      for (const [x, y, z] of [[-0.4, 1.4, 0.42], [0.3, 1.6, 0.5], [0, 1.1, 0.56]]) ball(g, 0.12, id === 'appleTree' ? '#ed6963' : '#fff4d6', x, y, z);
      break;
    case 'palm':
      cylinder(g, 0.13, 1.45, '#bf9161', 0, 0.72, 0);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const leaf = ball(g, 0.62, c, Math.sin(a) * 0.4, 1.5, Math.cos(a) * 0.4);
        leaf.scale.set(0.3, 0.12, 1); leaf.rotation.y = a;
      }
      ball(g, 0.18, '#bd8961', 0.12, 1.37, 0.12);
      break;
    case 'pond':
      cylinder(g, 0.88, 0.12, '#dbd7c6', 0, 0.06, 0).scale.z = 0.75;
      cylinder(g, 0.77, 0.03, c, 0, 0.13, 0).scale.z = 0.75;
      for (const x of [-0.3, 0.35]) cylinder(g, 0.17, 0.025, '#64ad81', x, 0.16, x * 0.4);
      ball(g, 0.11, '#f5a6c9', -0.3, 0.21, -0.12);
      break;
    case 'fountain':
      cylinder(g, 0.72, 0.22, '#c9bde4', 0, 0.11, 0);
      cylinder(g, 0.62, 0.04, c, 0, 0.24, 0);
      cylinder(g, 0.15, 0.7, '#ece2f3', 0, 0.55, 0);
      cylinder(g, 0.4, 0.1, '#d8cae8', 0, 0.88, 0);
      ball(g, 0.19, c, 0, 1.06, 0);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        const drop = ball(g, 0.07, c, Math.cos(a) * 0.3, 0.58, Math.sin(a) * 0.3);
        drop.userData.droplet = i;
      }
      break;
    case 'lanterns': case 'stars':
      for (const x of [-0.42, 0.42]) {
        const h = x < 0 ? 1.35 : 1.7;
        cylinder(g, 0.045, h, '#9f795e', x, h / 2, 0);
        if (item.kind === 'stars') star(g, 0.28, c, x, h, 0);
        else {
          ball(g, 0.25, c, x, h - 0.12, 0).scale.y = 1.25;
          cylinder(g, 0.15, 0.06, '#e8a24f', x, h + 0.16, 0);
          cylinder(g, 0.04, 0.17, '#e87d64', x, h - 0.46, 0);
        }
      }
      break;
    case 'eggs':
      mesh(g, new THREE.TorusGeometry(0.6, 0.13, 8, 24), '#ba9270', 0, 0.13, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) ball(g, 0.24, i % 2 ? '#ffe2a1' : c, (i - 1) * 0.3, 0.33, i % 2 * 0.2).scale.y = 1.35;
      break;
    case 'rainbow':
      for (const [i, color] of ['#f191ad', '#ffd679', '#82d3ae', '#8ca7e9'].entries()) {
        mesh(g, new THREE.TorusGeometry(0.86 - i * 0.14, 0.075, 8, 24, Math.PI), color, 0, 0.08, 0);
      }
      for (const x of [-0.85, 0.85]) ball(g, 0.21, '#fff8eb', x, 0.1, 0).scale.set(1.4, 0.6, 1);
      break;
    case 'windmill': {
      mesh(g, new THREE.ConeGeometry(0.38, 1.2, 12), '#fff2d4', 0, 0.6, 0);
      const rotor = new THREE.Group(); rotor.position.set(0, 0.95, 0.32); rotor.name = 'rotor'; g.add(rotor);
      for (let i = 0; i < 4; i++) {
        const blade = box(rotor, 0.16, 0.52, 0.055, i % 2 ? '#ffce85' : c, 0, 0, 0);
        const a = i * Math.PI / 2; blade.position.set(Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0); blade.rotation.z = -a;
      }
      ball(rotor, 0.12, '#fff7d6', 0, 0, 0.07);
      break;
    }
    case 'picnic':
      box(g, 1.3, 0.12, 0.7, c, 0, 0.66, 0);
      for (const x of [-0.42, 0.42]) box(g, 0.1, 0.6, 0.1, '#ad805e', x, 0.3, 0);
      for (const z of [-0.5, 0.5]) box(g, 1.4, 0.12, 0.2, '#e5bb87', 0, 0.32, z);
      cylinder(g, 0.16, 0.035, '#fff2d4', 0.18, 0.75, 0); ball(g, 0.11, '#ef6b60', 0.18, 0.83, 0);
      break;
    case 'drums':
      for (const x of [-0.35, 0.35]) {
        const h = x < 0 ? 0.5 : 0.7;
        cylinder(g, 0.3, h, c, x, h / 2, 0);
        cylinder(g, 0.31, 0.06, '#fff0d4', x, h, 0);
        cylinder(g, 0.31, 0.05, '#e6b060', x, 0.08, 0);
      }
      break;
    case 'lawn':
      box(g, 1.9, .22, 1.65, '#b99771', 0, .11, 0);
      box(g, 1.98, .1, 1.73, c, 0, .27, 0);
      for (const x of [-.65, .65]) {
        box(g, .22, .5, .22, '#acc8dd', x, .55, -.62);
        box(g, .3, .1, .3, '#6598c9', x, .83, -.62);
      }
      box(g, 1.3, .24, .15, '#acc8dd', 0, .45, -.62);
      star(g, .3, '#ffdf78', 0, .95, .1);
      break;
    case 'bridge':
      box(g, 1.85, .08, 1.1, '#81cddd', 0, .05, 0);
      for (let i = -3; i <= 3; i++) {
        const y = .22 + (3 - Math.abs(i)) * .075;
        box(g, .24, .12, .85, c, i * .24, y, 0);
        for (const z of [-.47, .47]) box(g, .07, .42, .07, '#fff0d1', i * .24, y + .22, z);
      }
      for (const z of [-.47, .47]) box(g, 1.7, .08, .08, '#fff0d1', 0, .7, z);
      break;
    case 'slide':
      for (const x of [-.36, .36]) box(g, .1, 1.35, .1, '#e7c28d', x, .675, -.45);
      box(g, .9, .14, .6, '#f6cd71', 0, 1.4, -.45);
      box(g, .7, .1, 1.7, c, 0, .8, .25).rotation.x = .75;
      for (let i = 0; i < 4; i++) box(g, .7, .07, .12, '#fff1d1', 0, .22 + i * .32, -.65);
      break;
    case 'swing':
      for (const x of [-.65, .65]) for (const z of [-.38, .38]) {
        const leg = box(g, .1, 1.65, .1, c, x, .8, z / 2); leg.rotation.x = z > 0 ? .27 : -.27;
      }
      box(g, 1.6, .13, .16, '#f7d583', 0, 1.64, 0);
      for (const x of [-.24, .24]) cylinder(g, .025, 1.1, '#fff2d5', x, 1.05, 0);
      box(g, .72, .1, .4, '#85b6dc', 0, .48, 0);
      break;
    case 'tower':
      for (let i = 0; i < 3; i++) box(g, .8, .48, .8, '#d8e0cf', 0, .26 + i * .5, 0);
      box(g, 1.1, .16, 1.1, c, 0, 1.56, 0);
      for (const x of [-.38, .38]) for (const z of [-.38, .38]) box(g, .28, .32, .28, c, x, 1.8, z);
      box(g, .26, .42, .06, '#f9cf72', 0, 1.05, .42);
      break;
    case 'rocket':
      cylinder(g, .36, 1.15, '#f7eee1', 0, .87, 0);
      mesh(g, new THREE.ConeGeometry(.38, .56, 8), c, 0, 1.72, 0);
      for (const x of [-.43, .43]) box(g, .2, .55, .45, c, x, .35, 0);
      ball(g, .19, '#7dcde4', 0, 1, .3).scale.z = .35;
      cylinder(g, .4, .12, '#f2ce6f', 0, .25, 0);
      break;
    case 'train':
      box(g, 1.7, .18, .65, '#e7c080', 0, .28, 0);
      box(g, .6, .72, .65, c, -.48, .72, 0);
      box(g, .8, .1, .8, '#f3cf79', -.48, 1.12, 0);
      box(g, .65, .4, .55, c, .38, .58, 0);
      cylinder(g, .1, .3, '#f3cf79', .55, .93, 0);
      for (const x of [-.58, .58]) for (const z of [-.37, .37]) cylinder(g, .22, .12, '#557f9e', x, .22, z).rotation.x = Math.PI / 2;
      box(g, .25, .3, .03, '#d4f4f4', -.48, .79, .34);
      break;
    case 'well':
      cylinder(g, .58, .55, '#d5c6ac', 0, .28, 0);
      cylinder(g, .46, .035, '#81cddd', 0, .57, 0);
      for (const x of [-.5, .5]) box(g, .12, 1.4, .12, '#b38b65', x, .7, 0);
      for (const x of [-.32, .32]) box(g, .8, .12, .95, c, x, 1.5, 0).rotation.z = x > 0 ? -.3 : .3;
      break;
    case 'treasure':
      box(g, 1.1, .55, .75, c, 0, .28, 0);
      box(g, 1.15, .18, .8, '#e8bc70', 0, .64, -.12).rotation.x = -.4;
      for (const x of [-.34, .34]) box(g, .12, .58, .8, '#ffe3a0', x, .3, 0);
      star(g, .22, '#ffe277', 0, .87, .06);
      break;
    case 'flowerbed':
      box(g, 1.45, .25, .9, '#c2916a', 0, .13, 0);
      box(g, 1.3, .05, .75, '#91ba69', 0, .28, 0);
      for (const x of [-.45, 0, .45]) {
        cylinder(g, .03, .4, '#5b9a6a', x, .5, 0);
        for (let i = 0; i < 5; i++) ball(g, .12, c, x + Math.cos(i * 1.257) * .12, .72 + Math.sin(i * 1.257) * .12, .04);
        ball(g, .08, '#ffe083', x, .72, .15);
      }
      break;
    case 'ball':
      ball(g, 0.48, c, 0, 0.48, 0);
      mesh(g, new THREE.TorusGeometry(0.48, 0.045, 6, 24), '#fff3cf', 0, 0.48, 0).rotation.y = Math.PI / 2;
      star(g, 0.18, '#fff3cf', 0, 0.48, 0.45);
      break;
  }
  return g;
}

// Built from the same block proportions as the child's creations.
export function buildBlockCastle(stone, trim) {
  const group = new THREE.Group(); group.name = 'block-castle';
  const brick = (w, h, d, color, x, y, z) => box(group, w, h, d, color, x, y, z);
  const dark = '#43677a', gold = '#f4cf76';
  brick(4.7, .16, 2.95, stone, 0, .12, 0);
  // Lower connecting walls leave the taller towers and central keep readable.
  for (const side of [-1, 1]) for (let row = 0; row < 2; row++) {
    brick(.55, .62, 1.7, stone, side * 1.82, .48 + row * .65, 0);
    brick(1.35, .62, .45, stone, side * 1.02, .48 + row * .65, -1.1);
  }
  // Four individual towers, with overhanging caps and block battlements.
  for (const x of [-1.8, 1.8]) for (const z of [-.96, .96]) {
    const rows = z < 0 ? 4 : 3, top = .18 + rows * .6;
    for (let row = 0; row < rows; row++) brick(.94, .575, .94, stone, x, .48 + row * .6, z);
    brick(1.1, .16, 1.1, trim, x, top + .06, z);
    for (const dx of [-.38, .38]) for (const dz of [-.38, .38]) brick(.32, .36, .32, trim, x + dx, top + .3, z + dz);
    brick(.34, .55, .04, dark, x, 1.18, z + .48);
    brick(.2, .38, .05, gold, x, 1.2, z + .51);
    brick(.42, .09, .13, trim, x, .88, z + .51);
  }
  // A taller keep with a stepped block roof and a small pennant.
  for (let row = 0; row < 4; row++) brick(1.4, .575, 1.1, stone, 0, .48 + row * .6, -.58);
  for (let step = 0; step < 3; step++) brick(1.7 - step * .38, .23, 1.4 - step * .32, trim, 0, 2.65 + step * .23, -.58);
  brick(.06, .65, .06, gold, 0, 3.49, -.58);
  brick(.55, .3, .07, trim, .28, 3.63, -.58);
  brick(.36, .62, .04, dark, 0, 1.86, -.01);
  brick(.22, .46, .05, gold, 0, 1.88, .02);
  // A stepped gateway, inset wooden doors, golden handles and a broad stair.
  for (const x of [-.77, .77]) {
    for (let row = 0; row < 3; row++) brick(.42, .48, .6, stone, x, .4 + row * .5, 1.05);
    brick(.3, .56, .06, trim, x, .93, 1.38);
  }
  brick(1.95, .34, .74, trim, 0, 1.78, 1.05);
  brick(1.45, .24, .74, trim, 0, 2.07, 1.05);
  for (const x of [-.3, .3]) {
    brick(.56, 1.27, .14, '#b98155', x, .83, 1.06);
    brick(.1, .1, .08, gold, x > 0 ? .13 : -.13, .86, 1.17);
  }
  for (const y of [.39, 1.2]) brick(1.16, .085, .06, '#825b48', 0, y, 1.16);
  brick(1.7, .2, .6, '#e6be70', 0, .16, 1.5);
  brick(2.05, .14, .46, '#d6ad60', 0, .08, 1.93);
  return group;
}

export function homeBase(character, yard = 0, neighbors = {}, color = 'default') {
  const theme = HOME_THEMES[character], g = new THREE.Group();
  g.name = 'castle-courtyard';
  const princess = character === 'princess';
  const palette = CASTLE_COLORS[castleColor(color)];
  const stone = palette?.stone ?? (princess ? '#eee2c5' : '#8aadc7'), trim = palette?.trim ?? (princess ? '#b48ada' : '#438bb6');
  const grass = yard > 0;
  box(g, 10.5, .6, 10.5, grass ? '#b89b76' : stone, 0, -.36, 0);
  box(g, grass ? 10.5 : 10.2, .14, grass ? 10.5 : 10.2, grass ? '#8bc46c' : trim, 0, -.02, 0);
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(grass ? .95 : .91, .08, grass ? .95 : .91), new THREE.MeshLambertMaterial(), 121);
  const matrix = new THREE.Matrix4();
  for (let x = -5, i = 0; x <= 5; x++) for (let z = -5; z <= 5; z++, i++) {
    matrix.makeTranslation(x * BLOCK_STEP, .05, z * BLOCK_STEP); tiles.setMatrixAt(i, matrix);
    const colors = [['#e9dfc4', '#f3ead4'], ['#cde0b3', '#e1edcc'], ['#ddd0e9', '#eee3f5'], ['#e9cf9d', '#f4e3be']][yard];
    tiles.setColorAt(i, new THREE.Color(grass ? '#8bc46c' : colors[(x + z) % 2 ? 0 : 1]));
  }
  g.add(tiles);
  // Low front parapets keep small creations visible; taller back walls frame the keep.
  for (const side of [-1, 1]) {
    if (!neighbors[side < 0 ? 'left' : 'right']) {
      box(g, .35, .65, 9.6, stone, side * 5, .4, 0);
      for (let z = -4; z <= 4; z += 2) box(g, .42, .24, .65, trim, side * 5, .84, z);
    }
    if (!neighbors.front) box(g, 3.9, .4, .35, stone, side * 3.05, .28, 5);
  }
  if (!neighbors.back) {
    box(g, 9.5, .95, .35, stone, 0, .55, -5);
    for (let x = -4; x <= 4; x += 2) box(g, .65, .25, .42, trim, x, 1.15, -5);
  }
  for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) {
    if (neighbors[x < 0 ? 'left' : 'right'] || neighbors[z < 0 ? 'back' : 'front']) continue;
    const h = z < 0 ? 1.75 : 1.1;
    box(g, .9, h, .9, stone, x, h / 2 + .08, z);
    box(g, 1.05, .17, 1.05, trim, x, h + .08, z);
    for (const dx of [-.34, .34]) for (const dz of [-.34, .34]) box(g, .3, .3, .3, stone, x + dx, h + .29, z + dz);
  }
  if (!neighbors.front) {
    box(g, 1.7, .18, .7, '#d8b66d', 0, -.08, 5.4);
    box(g, 2, .18, .7, '#c8a45c', 0, -.26, 5.8);
  }
  if (yard === 0) {
    const house = buildBlockCastle(stone, trim);
    house.position.set(0, 0, -2.4); g.add(house);
  }
  return g;
}

export function buildConnectedWorld(character, count, color = 'default') {
  const group = new THREE.Group();
  for (let yard = 0; yard < count; yard++) {
    const base = homeBase(character, yard, { ...sectionNeighbors(yard, count), connected: true }, color);
    const [x, z] = sectionOrigin(yard);
    base.scale.setScalar(WORLD_SCALE); base.position.set(x, 0, z); group.add(base);
  }
  return group;
}

export function buildConnectedBlocks(saved, count) {
  const group = new THREE.Group();
  for (let yard = 0; yard < count; yard++) {
    const blocks = buildWorldBlocks(saved, yard), [x, z] = sectionOrigin(yard);
    blocks.scale.setScalar(WORLD_SCALE); blocks.position.set(x, 0, z);
    blocks.children.forEach(block => { block.userData.worldCell = { yard, point: block.userData.blockCell }; });
    group.add(blocks);
  }
  return group;
}

export function limitWorldView(view, count) {
  const bounds = worldBounds(count), margin = 4;
  const zoom = Number.isFinite(view?.zoom) ? Math.max(.22, Math.min(2.8, view.zoom)) : 1.6;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : 0));
  return { zoom, pan: [clamp(view?.pan?.[0], bounds.minX + margin, bounds.maxX - margin),
    clamp(view?.pan?.[1], bounds.minZ + margin, bounds.maxZ - margin)] };
}

export function worldCamera(width, height, view, count) {
  const camera = homeCamera(width, height), { zoom, pan: [x, z] } = limitWorldView(view, count);
  camera.zoom = zoom; camera.position.set(x + 5, 12, z + 12); camera.lookAt(x, .7, z);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return camera;
}

export function wholeWorldView(width, height, count) {
  const b = worldBounds(count), pan = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
  const camera = worldCamera(width, height, { zoom: 1, pan }, count);
  let extent = 1;
  for (const x of [b.minX - 1, b.maxX + 1]) for (const z of [b.minZ - 1, b.maxZ + 1]) for (const y of [-1.2, 7.2]) {
    const p = new THREE.Vector3(x, y, z).project(camera); extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y));
  }
  return { zoom: .87 / extent, pan };
}

export const BLOCK_COLORS = { stone: '#6cadd8', rose: '#dca1cc', grass: '#82ba72' };
export function buildWorldBlocks(blocks, yard) {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(.88, BLOCK_HEIGHT - .025, .88);
  const materials = Object.fromEntries(Object.entries(BLOCK_COLORS).map(([kind, color]) =>
    [kind, new THREE.MeshStandardMaterial({ color, roughness: .8 })]));
  for (const b of blocks.filter(block => block.yard === yard)) {
    const block = new THREE.Mesh(geometry, materials[b.kind]);
    block.position.set(b.x * BLOCK_STEP, .1 + BLOCK_HEIGHT * (b.h + .5), b.z * BLOCK_STEP);
    block.userData.blockCell = [b.x * BLOCK_STEP, b.z * BLOCK_STEP];
    group.add(block);
  }
  // Empty yards own no GPU meshes, so do not retain unused resources.
  if (!group.children.length) { geometry.dispose(); Object.values(materials).forEach(m => m.dispose()); }
  return group;
}

export function limitHomeView(view = {}) {
  const zoom = Number.isFinite(view.zoom) ? Math.max(1, Math.min(2.8, view.zoom)) : 1;
  const bound = Math.min(5, (zoom - 1) * 4.5);
  const pan = [0, 1].map(i => bound && Number.isFinite(view.pan?.[i]) ? Math.max(-bound, Math.min(bound, view.pan[i])) : 0);
  return { zoom, pan };
}

export function homeCamera(width, height, view) {
  const aspect = Math.max(1, width) / Math.max(1, height);
  const half = Math.max(5.9, 7.3 / aspect);
  const camera = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.1, 100);
  const { zoom, pan: [x, z] } = limitHomeView(view);
  camera.zoom = zoom;
  camera.position.set(5 + x, 12, 12 + z); camera.lookAt(x, 0.7, z);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return camera;
}
