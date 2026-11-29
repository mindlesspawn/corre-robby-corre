import * as THREE from 'three';
import { HOME_ITEMS, HOME_THEMES } from './home-progress.js';
import { SCENERY } from './scenery.js';
import { buildModel } from './model-looks.js';

export const HOME_SPOTS = [[-3, 0, 1.3], [-3, 0, -1.4], [2.8, 0, 1.4], [3, 0, -1.4], [-1.7, 0, 3.6], [1.2, 0, 3.6]];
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
    case 'ball':
      ball(g, 0.48, c, 0, 0.48, 0);
      mesh(g, new THREE.TorusGeometry(0.48, 0.045, 6, 24), '#fff3cf', 0, 0.48, 0).rotation.y = Math.PI / 2;
      star(g, 0.18, '#fff3cf', 0, 0.48, 0.45);
      break;
  }
  return g;
}

export function homeBase(character) {
  const theme = HOME_THEMES[character], g = new THREE.Group();
  cylinder(g, 5.05, 0.48, '#d9b98b', 0, -0.33, 0);
  cylinder(g, 5.15, 0.18, theme.floor, 0, -0.03, 0);
  for (let i = 0; i < 6; i++) {
    const tile = ball(g, 0.36, '#efe2be', Math.sin(i * 0.7) * 0.25, 0.08, -1.3 + i * 0.55);
    tile.scale.set(1, 0.14, 0.7);
  }
  const look = SCENERY.find(s => s.id === theme.landmark).look;
  const house = buildModel({ ...look, height: character === 'princess' ? 3.2 : 2.7 })?.group;
  if (house) { house.position.set(0, 0.07, -2.4); g.add(house); }
  else {
    box(g, 1.7, 1.4, 1.5, '#ffdfaa', 0, 0.7, -2.4);
    mesh(g, new THREE.ConeGeometry(1.4, 1, 4), '#e99aab', 0, 1.8, -2.4).rotation.y = Math.PI / 4;
    box(g, 0.45, 0.8, 0.06, '#a883bd', 0, 0.4, -1.62);
  }
  return g;
}

export function homeCamera(width, height) {
  const aspect = Math.max(1, width) / Math.max(1, height);
  const half = Math.max(5.5, 6.3 / aspect);
  const camera = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.1, 100);
  camera.position.set(6, 9, 13); camera.lookAt(0, 0.7, 0);
  camera.updateMatrixWorld(); return camera;
}
