import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCountAlong, countableQuestion } from '../src/count-along.js';
import { countingAnswerText, setLanguage } from '../src/text.js';

function harness() {
  let time = 0, id = 0;
  const timers = new Map(), clips = [], seen = [];
  const schedule = (fn, delay) => { timers.set(++id, { fn, at: time + delay }); return id; };
  const counter = createCountAlong({ schedule, unschedule: key => timers.delete(key),
    play(number, events) { const clip = { number, ...events, stopped: false }; clips.push(clip); return () => { clip.stopped = true; }; },
  });
  let done = 0, cancelled = 0;
  const start = count => counter.start(count, { onCount: n => seen.push(n), onDone: () => done++, onCancel: () => cancelled++ });
  const advance = ms => {
    const until = time + ms;
    for (;;) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > until) break;
      time = next[1].at; timers.delete(next[0]); next[1].fn();
    }
    time = until;
  };
  return { counter, clips, seen, start, advance, get done() { return done; }, get cancelled() { return cancelled; } };
}

test('highlights follow actual audio starts and every object stays visible for a readable beat', () => {
  const h = harness(); h.start(3);
  h.advance(300); assert.deepEqual(h.seen, [], 'no guessed timer before the recording begins');
  for (let i = 0; i < 3; i++) {
    h.clips[i].onStart(); h.advance(400); h.clips[i].onEnd();
    assert.equal(h.seen.length, i + 1); h.advance(399); assert.equal(h.clips.length, i + 1);
    h.advance(1);
  }
  assert.deepEqual(h.seen, [1, 2, 3]); assert.equal(h.done, 1); assert.equal(h.counter.active, false);
});

test('a long number finishes speaking before the next number starts', () => {
  const h = harness(); h.start(2); h.clips[0].onStart(); h.advance(1000);
  assert.equal(h.clips.length, 1); h.clips[0].onEnd(); assert.equal(h.clips.length, 2);
  h.clips[1].onStart(); h.clips[1].onEnd(); h.advance(800); assert.equal(h.done, 1);
});

test('muted, failed, slow or stuck audio completes a visual count instead of blocking play', () => {
  for (const failure of ['muted', 'download', 'ended']) {
    const h = harness(); h.start(10);
    if (failure === 'muted') h.clips[0].onFail();
    if (failure === 'ended') h.clips[0].onStart();
    h.advance(12000);
    assert.deepEqual(h.seen, [1,2,3,4,5,6,7,8,9,10]);
    assert.equal(h.clips.length, 1, 'one failure switches the rest to visual counting');
    assert.equal(h.done, 1); assert.equal(h.counter.active, false);
    h.clips[0].onStart(); h.clips[0].onEnd();
    assert.equal(h.done, 1, 'late audio callbacks cannot restart the lesson');
  }
});

test('leaving or replacing a question cancels audio, highlights and the final spoken answer', () => {
  const h = harness(); h.start(5); h.clips[0].onStart(); h.counter.cancel();
  assert.equal(h.clips[0].stopped, true); h.advance(15000); h.clips[0].onEnd();
  assert.deepEqual(h.seen, [1]); assert.equal(h.done, 0); assert.equal(h.cancelled, 1);
  h.start(2); h.start(1); h.clips[1].onStart(); h.clips[1].onEnd();
  h.clips[2].onStart(); h.clips[2].onEnd(); h.advance(800);
  assert.deepEqual(h.seen, [1,1]); assert.equal(h.done, 1); assert.equal(h.cancelled, 2);
});

test('only individual pictured objects are counted, not hand images or unrelated activities', () => {
  for (const answer of [1, 5, 10]) assert(countableQuestion({ kind: 'count', answer, item: 'apple' }));
  assert(countableQuestion({ kind: 'same', answer: 3, doors: 'objects' }));
  assert(countableQuestion({ kind: 'add', pictures: true, answer: 5 }));
  for (const question of [{kind:'count',item:'fingers',answer:5}, {kind:'add',answer:5}, {kind:'find',answer:3}, {kind:'count',answer:11}]) assert.equal(countableQuestion(question), false);
  const h = harness(); for (const count of [0, -1, 11, NaN, 2.5]) assert.equal(h.start(count), false);
  assert.equal(h.clips.length, 0);
});

test('both offline recordings have ten separate number slices and use the banner object name', async () => {
  const manifest = JSON.parse(await readFile(new URL('../src/voice/count-along.json', import.meta.url)));
  for (const language of ['en', 'es']) {
    const { file, numbers } = manifest[language];
    assert((await readFile(new URL(`../public/voice/${language}/${file}`, import.meta.url))).length > 1000);
    assert.equal(numbers.length, 10);
    numbers.forEach((cue, i) => {
      assert(cue.offset >= 0 && cue.duration > 0 && cue.duration < 1.8);
      if (i) assert(cue.offset > numbers[i - 1].offset + numbers[i - 1].duration);
    });
    setLanguage(language);
    const words = countingAnswerText({kind:'same',answer:3,item:'strawberry',doorItem:'apple',doors:'objects'});
    assert.match(words, language === 'en' ? /strawberr/i : /fresa/i);
  }
});
