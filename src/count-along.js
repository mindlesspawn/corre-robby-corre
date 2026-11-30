// Coordinates one spoken number with one visual object. All callbacks are cancellable;
// silent or failed audio still teaches at a readable pace.
export function createCountAlong({ play, schedule = setTimeout, unschedule = clearTimeout }) {
  let generation = 0, timer, watchdog, stopAudio, onCancel, active = false;
  const cancel = () => {
    generation++;
    active = false;
    unschedule(timer);
    unschedule(watchdog);
    stopAudio?.();
    stopAudio = null;
    const notify = onCancel; onCancel = null; notify?.();
  };
  return {
    get active() { return active; },
    cancel,
    start(count, { onCount, onDone, onCancel: cancelled } = {}) {
      cancel();
      if (!Number.isInteger(count) || count < 1 || count > 10) return false;
      const mine = generation;
      active = true;
      onCancel = cancelled;
      let silent = false;
      const step = (number) => {
        if (mine !== generation) return;
        if (number > count) { active = false; stopAudio = null; onCancel = null; onDone?.(); return; }
        let started = false, finished = false, visibleLongEnough = false;
        const next = () => {
          if (mine !== generation || !finished || !visibleLongEnough) return;
          unschedule(timer);
          unschedule(watchdog);
          stopAudio?.(); stopAudio = null;
          step(number + 1);
        };
        const start = () => {
          if (mine !== generation || started) return;
          started = true;
          unschedule(timer);
          onCount?.(number);
          timer = schedule(() => { visibleLongEnough = true; next(); }, 800);
          watchdog = schedule(fail, 1800);
        };
        const end = () => {
          if (mine !== generation || finished) return;
          finished = true;
          start();
          unschedule(watchdog);
          next();
        };
        const fail = () => {
          if (mine !== generation || finished) return;
          silent = true;
          stopAudio?.(); stopAudio = null;
          end();
        };
        // A slow download cannot keep the teaching screen stuck.
        timer = schedule(fail, 1200);
        if (silent) end();
        else stopAudio = play(number, { onStart: start, onEnd: end, onFail: fail });
      };
      step(1);
      return true;
    },
  };
}

export function countableQuestion(question) {
  return Boolean(question && Number.isInteger(question.answer) && question.answer >= 1 && question.answer <= 10
    && ((['same', 'count'].includes(question.kind) && question.item !== 'fingers')
      || (question.kind === 'add' && question.pictures)));
}
