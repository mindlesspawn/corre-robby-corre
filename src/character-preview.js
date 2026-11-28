// One reusable renderer for the hovered portrait, never a WebGL context per card.
import * as THREE from 'three';
import { buildCharacter, disposeObject } from './looks.js';
import { MOVE_SECONDS } from './character-motion.js';

let renderer;
let active;
let selected;
let frame;

document.addEventListener('visibilitychange', () => {
  if (document.hidden) haltPreview();
  else if (selected?.card.isConnected) previewCharacter(selected.card, selected.def);
});

function haltPreview() {
  if (!active) return;
  cancelAnimationFrame(frame);
  active.card.classList.remove('previewing');
  renderer.domElement.remove();
  disposeObject(active.character.root);
  renderer.renderLists.dispose();
  active = null;
}

export function stopCharacterPreview(card) {
  if (!card) { selected = null; haltPreview(); return; }
  if (active?.card !== card) return;
  if (selected?.card === card) return;
  haltPreview();
  if (selected?.card.isConnected) previewCharacter(selected.card, selected.def);
}

export function selectCharacterPreview(card, def) {
  selected = { card, def };
  previewCharacter(card, def);
}

export function previewCharacter(card, def) {
  if (!card?.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const portrait = card.querySelector('img');
  if (!portrait) return;
  if (active?.card === card) return;
  haltPreview();
  try {
    renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return; // The still portrait remains usable if a context is unavailable.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'character-preview';
  canvas.setAttribute('aria-hidden', 'true');
  card.append(canvas);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const character = buildCharacter(def);
  character.root.rotation.y = def.facesCamera ? -0.3 : Math.PI * 0.8;
  scene.add(character.root);
  const bounds = new THREE.Box3().setFromObject(character.root);
  const centre = bounds.getCenter(new THREE.Vector3());
  const extent = bounds.getSize(new THREE.Vector3());
  const reach = Math.max(extent.x, extent.y) * 0.63;
  const camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.1, 100);
  camera.position.set(centre.x, centre.y + 0.3, 8);
  camera.lookAt(centre);
  const moves = def.id === 'ninja' ? ['kick', 'kata', 'bow']
    : def.id === 'dino' ? ['roar', 'wiggle']
    : def.id === 'apple' ? ['wiggle', 'twirl'] : ['curtsy', 'twirl'];
  let move = 0;
  character.react('greet');
  active = { card, character };
  let last = performance.now();
  let elapsed = 0;
  let nextMove = 10;
  let greeting = true;
  function tick(now) {
    if (!card.isConnected || document.hidden || card.getClientRects().length === 0) {
      haltPreview();
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (elapsed >= nextMove) {
      if (greeting) {
        const trick = moves[move++ % moves.length];
        character.react(trick);
        nextMove = elapsed + Math.max(1.6, (MOVE_SECONDS[trick] ?? 1.2) + 0.2);
      } else {
        character.react('greet');
        nextMove = elapsed + 11;
      }
      greeting = !greeting;
    }
    const width = portrait.clientWidth;
    const height = portrait.clientHeight;
    if (width && height) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) renderer.setSize(width, height);
      canvas.style.left = `${portrait.offsetLeft}px`;
      canvas.style.top = `${portrait.offsetTop}px`;
      camera.left = -reach * width / height;
      camera.right = reach * width / height;
      camera.updateProjectionMatrix();
      character.update(dt, 0, 0, 0);
      renderer.render(scene, camera);
      card.classList.add('previewing');
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
