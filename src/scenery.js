// Small bundled landmarks and simple matching plants keep the learning path clear.
import * as THREE from 'three';
import { buildModel } from './model-looks.js';
import { buildAdventureTower } from './block-buildings.js';

export const SCENERY = [
  { id: 'grove', sky: '#b8e5f1', floor: '#8fcf91', path: '#b78d6a', edge: '#af8968',
    paving: ['#d9b18b', '#e2bb96', '#d4a781'], laneBorder: '#866747',
    look: { kind: 'model', src: 'models/mushroom-cottage.glb', height: 3.5, rotationY: 90 } },
  { id: 'castle', sky: '#c7e5f5', floor: '#8fc99e', path: '#b0a4b9', edge: '#8c8199',
    paving: ['#e2d8e7', '#cec4da', '#eee4ed'], laneBorder: '#756580',
    look: { kind: 'model', src: 'models/block-castle.glb', height: 6.2, rotationY: 270 } },
  { id: 'bamboo', sky: '#c5e9e6', floor: '#8bc2a1', path: '#91a89c', edge: '#8a9d91',
    paving: ['#c2d1c5', '#b7c9be', '#ccd8ca'], laneBorder: '#5c796c',
    look: { kind: 'model', src: 'models/garden-pavilion.glb', height: 3.8, rotationY: 90 } },
];

const PRINCESS_CASTLE = {
  ...SCENERY[1],
  path: '#c39b41', edge: '#b89651',
  paving: ['#f6d464', '#f2c74b', '#f9dc77'], laneBorder: '#96743a',
};

export const PATH_REPEAT = 4; // world units per seamless moving texture
export const SCENERY_NEAR = 19;
export const SCENERY_SPAN = 132;

// Move actual landmarks as well as the path. Perspective gives nearby props
// more screen motion than distant ones; wrap behind the fog, never in the lane.
export function updateScenery(group, dt, distance) {
  if (!group?.userData.movers) return;
  group.userData.time += dt;
  for (const prop of group.userData.movers) {
    prop.position.z += distance;
    if (prop.position.z > SCENERY_NEAR) {
      prop.position.z -= Math.ceil((prop.position.z - SCENERY_NEAR) / SCENERY_SPAN) * SCENERY_SPAN;
    }
  }
  for (const [i, flag] of group.userData.flags.entries()) {
    flag.rotation.y = Math.sin(group.userData.time * 2.3 + i) * 0.09;
  }
}

// One small texture supplies the paving and the two uninterrupted lane guides.
// The guides stay at one-third and two-thirds of the path as the paving scrolls.
export function createPathTexture(theme, laneColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  g.fillStyle = theme.path;
  g.fillRect(0, 0, canvas.width, canvas.height);
  const laneWidth = canvas.width / 3;
  const rows = theme.id === 'bamboo' ? 4 : 6;
  const brickWidth = laneWidth / 2;
  const brickHeight = canvas.height / rows;
  for (let lane = 0; lane < 3; lane++) {
    g.save();
    g.beginPath();
    g.rect(lane * laneWidth, 0, laneWidth, canvas.height);
    g.clip();
    for (let row = 0; row < rows; row++) {
      const stagger = row % 2 ? -brickWidth / 2 : 0;
      for (let column = 0; column < 3; column++) {
        const x = lane * laneWidth + column * brickWidth + stagger + 2;
        const y = row * brickHeight + 2;
        g.fillStyle = theme.paving[(lane + row + column) % theme.paving.length];
        const right = x + brickWidth - 4, bottom = y + brickHeight - 4;
        // Explicit curves also work in the app's older iOS web views.
        g.beginPath();
        g.moveTo(x + 5, y);
        g.lineTo(right - 5, y);
        g.quadraticCurveTo(right, y, right, y + 5);
        g.lineTo(right, bottom - 5);
        g.quadraticCurveTo(right, bottom, right - 5, bottom);
        g.lineTo(x + 5, bottom);
        g.quadraticCurveTo(x, bottom, x, bottom - 5);
        g.lineTo(x, y + 5);
        g.quadraticCurveTo(x, y, x + 5, y);
        g.closePath();
        g.fill();
        // Restrained bevels make the bricks read clearly without busy surface noise.
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x + 5, y + 1, brickWidth - 14, 1.5);
        g.fillStyle = 'rgba(83,65,48,0.08)';
        g.fillRect(x + 5, bottom - 1.5, brickWidth - 14, 1.5);
      }
    }
    g.restore();
  }
  for (const boundary of [laneWidth, laneWidth * 2]) {
    // A slightly wider mortar seam supplies guidance without dark painted rails.
    g.globalAlpha = 0.48;
    g.fillStyle = theme.laneBorder;
    g.fillRect(boundary - 5, 0, 10, canvas.height);
    g.fillStyle = laneColor;
    g.fillRect(boundary - 1.5, 0, 3, canvas.height);
  }
  g.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function sceneFor(game, level, character) {
  const offset = { princess: 1, colors: 1, patterns: 2, shapes: 2 }[game] ?? 0;
  const theme = SCENERY[(Math.max(0, Math.floor(level)) + offset) % SCENERY.length];
  return theme.id === 'castle' && game === 'princess' && character === 'princess'
    ? PRINCESS_CASTLE : theme;
}

export function buildScenery(theme) {
  const group = new THREE.Group();
  group.userData.time = 0;
  group.userData.flags = [];
  const materials = new Map();
  const material = color => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
    return materials.get(color);
  };
  function mesh(parent, geometry, color, x, y, z) {
    const item = new THREE.Mesh(geometry, material(color));
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function plant(x, z, variation) {
    const p = new THREE.Group();
    p.position.set(x, -1, z);
    group.add(p);
    if (theme.id === 'castle') {
      mesh(p, new THREE.BoxGeometry(0.35, 1.4, 0.35), '#a67b56', 0, 0.7, 0);
      mesh(p, new THREE.BoxGeometry(1.65, 1.2, 1.4), variation > 0.4 ? '#ecaccb' : '#57a878', 0, 1.8, 0);
      mesh(p, new THREE.BoxGeometry(1.15, 0.6, 1.05), variation > 0.4 ? '#f7c8dc' : '#80c88a', 0.1, 2.65, 0);
    } else if (theme.id === 'bamboo') {
      for (let i = 0; i < 3; i++) {
        const height = 2.8 + i * 0.65 + variation;
        mesh(p, new THREE.CylinderGeometry(0.11, 0.15, height, 7), '#68a86b', (i - 1) * 0.42, height / 2, i * 0.12);
        const leaves = mesh(p, new THREE.SphereGeometry(0.8, 7, 5), '#3c936c', (i - 1) * 0.5, height * 0.8, 0);
        leaves.scale.set(1, 0.28, 0.65);
      }
    } else {
      mesh(p, new THREE.CylinderGeometry(0.16, 0.25, 1.8, 7), '#a68161', 0, 0.9, 0);
      const crown = mesh(p, new THREE.SphereGeometry(1.25 + variation * 0.2, 9, 7), theme.id === 'castle' ? '#edafcd' : '#64ae82', 0, 2.2, 0);
      crown.scale.y = 1.15;
      mesh(p, new THREE.SphereGeometry(0.7, 8, 6), theme.id === 'castle' ? '#f4c5d8' : '#a9d58b', 0.65, 2.7, 0.1);
    }
  }
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    plant(side * (5.2 + (i % 3) * 1.3), 3 - i * 5.2, (i % 4) * 0.25);
  }
  if (theme.id === 'castle') {
    const box = new THREE.BoxGeometry(1, 1, 1);
    function block(parent, color, x, y, z, w, h, d) {
      const piece = mesh(parent, box, color, x, y, z);
      piece.scale.set(w, h, d);
      return piece;
    }
    function banner(parent, x, y, z) {
      block(parent, '#edc567', x, y, z, 0.07, 1.1, 0.07);
      const flag = new THREE.Group();
      flag.position.set(x, y + 0.25, z);
      parent.add(flag);
      block(flag, '#9562c7', 0.3, 0, 0, 0.6, 0.38, 0.045);
      block(flag, '#f9d879', 0.3, 0, 0.027, 0.13, 0.17, 0.02);
      group.userData.flags.push(flag);
    }
    // One main castle per stretch; the rest are inexpensive locally-built
    // watchtowers, low walls, and gardens, rather than six identical castles.
    const courtyard = new THREE.Group();
    courtyard.name = 'castle-courtyard';
    courtyard.position.set(8, -1, -58);
    group.add(courtyard);
    block(courtyard, '#79b584', 0, 0.08, 0, 9.2, 0.16, 8.4);
    const castle = buildModel(theme.look)?.group;
    if (castle) { castle.position.y = 0.16; castle.rotation.y = -0.18; courtyard.add(castle); }
    else {
      block(courtyard, '#f2dfb3', 0, 1.6, 0, 4.2, 3.2, 3);
      block(courtyard, '#9670bc', 0, 3.6, 0, 3.6, 0.8, 2.6);
      block(courtyard, '#62c4c7', 0, 0.9, 1.52, 1.2, 1.8, 0.08);
    }
    for (let i = 0; i < 4; i++) {
      const tower = new THREE.Group();
      tower.name = 'block-watchtower';
      tower.position.set(i % 2 ? 7.6 : -7.6, -1, -8 - i * 28);
      group.add(tower);
      block(tower, '#e7c999', 0, 0.15, 0, 2.3, 0.3, 2.3);
      block(tower, '#f3e3bd', 0, 1.3, 0, 1.9, 2.3, 1.9);
      block(tower, '#c9abd9', 0, 2.4, 0, 2.25, 0.3, 2.25);
      for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8])
        block(tower, '#f3e3bd', x, 2.8, z, 0.65, 0.65, 0.65);
      block(tower, '#5a929e', 0, 1.65, 0.96, 0.55, 0.8, 0.055);
      banner(tower, 0.1, 3.1, 0);
    }
    for (let i = 0; i < 8; i++) {
      const wall = new THREE.Group();
      wall.name = 'garden-wall';
      wall.position.set(i % 2 ? 4.9 : -4.9, -1, -4 - i * 14);
      group.add(wall);
      block(wall, '#e2d2b3', 0, 0.48, 0, 0.5, 0.96, 5.2);
      for (const z of [-2, 0, 2]) block(wall, '#f3e3bd', 0, 1.08, z, 0.64, 0.3, 0.75);
      block(wall, '#45936c', i % 2 ? 0.5 : -0.5, 0.55, 0, 0.7, 1.1, 3.8);
    }
  } else for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const landmark = buildModel(theme.look)?.group;
    if (landmark) {
      landmark.position.set(side * 8.4, -1, -12 - i * 13);
      landmark.rotation.y = side * -0.25;
      group.add(landmark);
    } else {
      // A failed artwork download still leaves a complete, themed play space.
      plant(side * 8.4, -12 - i * 13, 1);
    }
  }
  // A distinct blue adventure landmark appears in every environment.
  const adventureTower = buildAdventureTower(4.8);
  adventureTower.name = 'adventure-tower';
  adventureTower.position.set(-9, -1, -51);
  adventureTower.rotation.y = 0.22;
  group.add(adventureTower);
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (3.9 + (i % 3) * 0.3);
    const z = 2 - i * 3.7;
    const rock = mesh(group, theme.id === 'castle' ? new THREE.BoxGeometry(0.48, 0.4, 0.48) : new THREE.SphereGeometry(0.32, 7, 5), i % 3 ? '#e7c99d' : '#f2b4b6', x, -0.72, z);
    rock.scale.set(1.3, 0.7, 1);
  }
  group.userData.movers = [...group.children];
  return group;
}
