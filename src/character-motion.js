// A shuffled round uses every move before repeating, including across rounds.
export function moveDeck(moves, random = Math.random) {
  const choices = [...new Set(moves)];
  let remaining = [];
  let previous;
  return () => {
    if (!remaining.length) {
      remaining = [...choices];
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      const last = remaining.length - 1;
      if (remaining.length > 1 && remaining[last] === previous) {
        [remaining[0], remaining[last]] = [remaining[last], remaining[0]];
      }
    }
    previous = remaining.pop();
    return previous;
  };
}

// This taper lets a pose blend out to the runner's ordinary stride.
export function poseWeight(time, duration) {
  const fade = Math.max(0, Math.min(1, time / 0.16, (duration - time) / 0.22));
  return fade * fade * (3 - 2 * fade);
}

// The ninja plants his feet for greetings and tricks instead of jogging in place.
// Share this weight between his skeleton and body bounce so they cannot drift apart.
export function ninjaLocomotion(speed, pose) {
  const moving = Math.max(0, Math.min(1, speed / 4));
  return moving * (1 - (pose ? poseWeight(pose.time, pose.duration) : 0));
}

// A deliberate breath in, a big held roar, then a relaxed close.
export function roarOpening(time, duration) {
  const progress = time / duration;
  const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
  return smooth((progress - 0.14) / 0.18) * (1 - smooth((progress - 0.72) / 0.25));
}

export const MOVE_SECONDS = {
  cheer: 1, flip: 1.15, bigspin: 1.15, dance: 1.2, oops: 1.5,
  wave: 1.25, nod: 0.85, curious: 1.2, stomp: 1.25,
  wiggle: 1.2, pounce: 1.25, twirl: 1.25, curtsy: 1.25,
  cartwheel: 1.35, tornado: 1.4, kick: 1.2, bow: 1.15, kata: 1.3,
  groove: 1.5, disco: 1.5, shuffle: 1.5,
  roar: 2.8,
};
