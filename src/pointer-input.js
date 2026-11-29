// A press belongs to the question and target visible when it began. Unrelated
// taps, multiple fingers and repeated tapping cannot become future answers.
export class GamePointerInput {
  constructor(game, now = () => performance.now()) {
    this.game = game;
    this.now = now;
    this.pointers = new Set();
    this.lastEnd = -Infinity;
    this.lastBop = -Infinity;
    this.press = null;
  }

  down(event) {
    if (event.button !== undefined && event.button !== 0) return;
    this.pointers.add(event.pointerId);
    if (this.pointers.size > 1) { this.press = null; return; }
    const game = this.game;
    this.press = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      target: game.tapTarget(event.clientX, event.clientY),
      version: game.inputVersion, mode: game.mode,
      ready: game.row.age >= 0.4 && !game.inputLocked,
      quiet: this.now() - this.lastEnd >= 350,
      swiped: false,
    };
  }

  move(event) {
    const press = this.press;
    if (!press || press.id !== event.pointerId || press.swiped) return;
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      press.swiped = true;
      // Swiping is steering in Run & choose, never an answer in Pick doors.
      if (!this.game.waitsForChoice && press.version === this.game.inputVersion && press.mode === this.game.mode) {
        this.game.moveLane(Math.sign(dx));
      }
    }
  }

  up(event) {
    const press = this.press;
    this.pointers.delete(event.pointerId);
    this.lastEnd = this.now();
    if (!press || press.id !== event.pointerId) return false;
    this.press = null;
    const game = this.game;
    if (press.swiped || this.pointers.size || press.version !== game.inputVersion || press.mode !== game.mode
      || Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 22) return false;
    if (game.mode === 'finishing') return game.celebrateTap();
    const target = game.tapTarget(event.clientX, event.clientY);
    if (!target || !press.target || target.kind !== press.target.kind) return false;
    if (target.kind === 'character') {
      if (this.now() - this.lastBop < 180) return false;
      const reacted = game.tapCharacter();
      if (reacted) this.lastBop = this.now();
      return reacted;
    }
    if (!press.ready || !press.quiet || target.lane !== press.target.lane) return false;
    return game.setLane(target.lane, 'tap');
  }

  cancel(event) {
    this.pointers.delete(event.pointerId);
    this.press = null;
    this.lastEnd = this.now();
  }
}
