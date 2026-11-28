// Small bundled landmarks and simple matching plants keep the learning path clear.
import * as THREE from 'three';
import { buildModel } from './model-looks.js';

export const SCENERY = [
  { id: 'grove', sky: '#b8e5f1', floor: '#8fcf91', path: '#b78d6a', edge: '#af8968',
    paving: ['#d9b18b', '#e2bb96', '#d4a781'], laneBorder: '#866747',
    look: { kind: 'model', src: 'models/mushroom-cottage.glb', height: 3.5, rotationY: 90 } },
  { id: 'castle', sky: '#d7d5f6', floor: '#a8d9bd', path: '#a29bab', edge: '#9992a2',
    paving: ['#d6d0df', '#cbc5d5', '#e0dae6'], laneBorder: '#746a83',
    look: { kind: 'model', src: 'models/storybook-castle.glb', height: 4.8, rotationY: 90 } },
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
        const x = lane * laneWidth + column * brickWidth + stagger + 3;
        const y = row * brickHeight + 3;
        g.fillStyle = theme.paving[(lane + row + column) % theme.paving.length];
        const right = x + brickWidth - 6, bottom = y + brickHeight - 6;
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
        g.fillStyle = 'rgba(255,255,255,0.17)';
        g.fillRect(x + 5, y + 2, brickWidth - 16, 2);
      }
    }
    g.restore();
  }
  for (const boundary of [laneWidth, laneWidth * 2]) {
    g.fillStyle = theme.laneBorder;
    g.fillRect(boundary - 14, 0, 28, canvas.height);
    g.fillStyle = laneColor;
    g.fillRect(boundary - 6, 0, 12, canvas.height);
  }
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
    if (theme.id === 'bamboo') {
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
  for (let i = 0; i < 6; i++) {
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
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (3.9 + (i % 3) * 0.3);
    const z = 2 - i * 3.7;
    const rock = mesh(group, new THREE.SphereGeometry(0.32, 7, 5), i % 3 ? '#e7c99d' : '#f2b4b6', x, -0.72, z);
    rock.scale.set(1.3, 0.7, 1);
  }
  return group;
}
