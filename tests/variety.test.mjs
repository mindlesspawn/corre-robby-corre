import test from 'node:test';
import assert from 'node:assert/strict';
import { createVariety } from '../src/variety.js';

test('feedback cycles through its whole vocabulary without adjacent repeats, including a new bag', () => {
  const draw = createVariety(() => 0.4), words = ['One', 'Two', 'Three', 'Four'];
  const drawn = Array.from({ length: 12 }, () => draw(words));
  for (let i = 0; i < 12; i += 4) assert.equal(new Set(drawn.slice(i, i + 4)).size, 4);
  for (let i = 1; i < drawn.length; i++) assert.notEqual(drawn[i], drawn[i - 1]);
  assert(['Uno', 'Dos'].includes(draw(['Uno', 'Dos'])), 'changing language starts the new vocabulary');
});
