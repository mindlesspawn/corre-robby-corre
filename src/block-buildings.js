import * as THREE from 'three';
import { buildModel } from './model-looks.js';

export const ADVENTURE_TOWER = {
  look: { kind: 'model', src: 'models/adventure-tower.glb', height: 1.95, rotationY: 270 },
};

// A shared tower for roadside adventures and every character's island.
export function buildAdventureTower(height = 1.95) {
  const model = buildModel({ ...ADVENTURE_TOWER.look, height });
  if (model) return model.group;
  const group = new THREE.Group();
  const block = (color, x, y, z, w, h, d) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    part.position.set(x, y, z); group.add(part);
  };
  block('#7f9baa', 0, .08, 0, 1.1, .16, 1.1);
  block('#afc8d6', 0, .75, 0, .88, 1.35, .88);
  block('#4178b7', 0, 1.4, 0, 1.03, .15, 1.03);
  for (const x of [-.36, .36]) for (const z of [-.36, .36]) block('#afc8d6', x, 1.59, z, .3, .3, .3);
  block('#329aab', 0, .36, .448, .32, .5, .04);
  block('#ffda78', 0, 1.03, .448, .23, .26, .04);
  block('#e2bd69', 0, 1.73, 0, .035, .44, .035);
  block('#3984c9', .16, 1.86, 0, .3, .16, .025);
  group.scale.setScalar(height / 1.95);
  return group;
}
