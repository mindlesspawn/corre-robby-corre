import * as THREE from 'three';

export const PARTY_SPOTS = [[-1.1, 1.05], [1.1, 1.05], [-1.45, -1.65], [1.45, -1.65]];
// The rear row must clear the front row's heads, including the short Apple.
export const partyHeight = i => i < 2 ? 0.06 : 2.15;
export const partyScale = i => i === 0 ? 1.35 : 1.2;
export const PARTY_BOUNDS = { x: [-2.85, 2.85], y: [0, 5.6], z: [-2.8, 2.3] };
const colors = ['#ff79bb', '#ffd451', '#6ee7df', '#b3a0ff', '#ff9f69', '#8de595'];
const material = color => new THREE.MeshLambertMaterial({ color });

export function celebrationStage() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.85, 0.22, 48), material('#7454c7'));
  base.position.set(0, -0.08, -0.4);
  group.add(base);
  for (let i = 0; i < 12; i++) {
    const tile = new THREE.Mesh(new THREE.CircleGeometry(3.68, 4, i * Math.PI / 6, Math.PI / 6), material(colors[i % colors.length]));
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(0, 0.035, -0.4);
    group.add(tile);
  }
  for (const [i, [x, z]] of PARTY_SPOTS.entries()) {
    if (i >= 2) {
      const height = partyHeight(i) - 0.06;
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, height, 24), material(i === 2 ? '#b3a0ff' : '#6ee7df'));
      riser.position.set(x, 0.06 + height / 2, z);
      group.add(riser);
    }
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.73, 24), material('#fff1c2'));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, partyHeight(i) - 0.01, z);
    group.add(pad);
  }
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.44 : 0.94;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.04, bevelThickness: 0.04 }), new THREE.MeshBasicMaterial({ color: '#ffd451' }));
  star.position.set(0, 4.6, -2.8);
  group.add(star);
  for (let i = 0; i < 4; i++) {
    const rainbow = new THREE.Mesh(new THREE.TorusGeometry(3.55 - i * 0.22, 0.1, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: colors[i] }));
    rainbow.position.set(0, 0.3, -3.2);
    group.add(rainbow);
  }
  const balloons = [];
  for (let i = 0; i < 8; i++) {
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), material(colors[i % colors.length]));
    balloon.scale.y = 1.25;
    balloon.position.set((i % 2 ? -1 : 1) * (2.7 + (i % 3) * 0.18), 1.1 + Math.floor(i / 2) * 0.75, -1.8);
    balloon.userData.height = balloon.position.y;
    group.add(balloon);
    balloons.push(balloon);
  }
  group.userData.animate = time => {
    star.rotation.y = Math.sin(time * 1.3) * 0.24;
    star.position.y = 4.6 + Math.sin(time * 2) * 0.12;
    const reveal = Math.min(1, Math.max(0.01, (time - 0.25) / 0.6));
    star.scale.setScalar(reveal * (time > 8 ? 1.2 : 1));
    balloons.forEach((balloon, i) => { balloon.position.y = balloon.userData.height + Math.sin(time * 1.8 + i) * 0.16; });
  };
  return group;
}

// Add a whole-body jump without touching the character's carefully limited hips/arms.
export function partyJump(elapsed) {
  const p = Math.min(1, Math.max(0, elapsed / 0.95));
  return { height: Math.sin(p * Math.PI) * 0.85, turn: p * p * (3 - 2 * p) * Math.PI * 2 };
}

// Fit the cast, including the top of a jump, between the title and reward controls.
// Solve once per viewport instead of inheriting the question camera's variable FOV.
export function partyFraming(width, height) {
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
  const target = new THREE.Vector3(0, 2.65, -0.4);
  const points = [];
  for (const x of PARTY_BOUNDS.x) for (const y of PARTY_BOUNDS.y) for (const z of PARTY_BOUNDS.z) points.push(new THREE.Vector3(x, y, z));
  const top = Math.max(126, height * 0.2), bottom = height - 164;
  let bounds;
  for (let distance = 8; distance <= 45; distance += 0.25) {
    camera.position.set(0, target.y + distance * 0.32, target.z + distance * 0.9474);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const projected = points.map(point => point.clone().project(camera));
    const xs = projected.map(point => (point.x + 1) * width / 2);
    const ys = projected.map(point => (1 - point.y) * height / 2);
    bounds = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    if (bounds.left >= 8 && bounds.right <= width - 8 && bounds.bottom - bounds.top <= bottom - top) break;
  }
  return { position: camera.position.clone(), target, offset: (bounds.top + bounds.bottom - top - bottom) / 2 };
}
