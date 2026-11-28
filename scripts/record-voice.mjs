// Records the game's spoken lines as audio clips, using a text-to-speech service:
// ElevenLabs for the voice (a voice designed for this game), and OpenAI to listen back.
//
// The list of lines is built from the game's own words (src/text.js), so every clip
// matches what the game asks for, letter for letter. Clips that already exist are skipped,
// so after changing a few words you only pay for the new lines.
//
//   node scripts/record-voice.mjs --key-file "C:/path/to/.env"
//   node scripts/record-voice.mjs --language en --key-file "C:/path/to/.env"
//
// Options:
//   --language <code>  es (Spanish, the default) or en (English)
//   --key-file <path>  a file with a line ELEVENLABS_API_KEY=... for recording, and a line
//                      OPENAI_API_KEY=... for --check (or set those two yourself)
//   --limit <n>        only record the first n missing clips (for a trial run)
//   --redo             record every line again, replacing the clips that are there
//                      (for a change of voice; a clip is only replaced once its new one arrives)
//   --check            also listen back: transcribe the clips and compare them with the text
//   --list             just print the lines and stop
//
// Each key is only ever sent to its own service. Neither is printed or written anywhere.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { COLORS } from '../src/config.js';
import { FINGERS, ITEMS, SHAPES, THINGS } from '../src/questions.js';
import { answerText, askText, setLanguage, spokenAnswer, t } from '../src/text.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

// The models tried, in order, when a language's service is OpenAI.
const MODELS = ['gpt-4o-mini-tts', 'tts-1-hd', 'tts-1'];

// The game's own voice. It was designed on ElevenLabs from a written description ("a
// cheerful young woman in her mid twenties with a light, friendly, energetic American
// voice, like a big sister or a favorite babysitter"), so that the game does not share
// a stock voice with other apps. It was picked by ear from 24 designed voices, after
// OpenAI's voices (coral, then sage) sounded too much like a machine. The voice lives on
// the game owner's ElevenLabs account; this is its id there, which is no use without
// that account's key.
const GAME_VOICE = 'NqP4oJdHHxqnWdXZZQVC';

// What changes from one language to the next.
//   service  'elevenlabs' or 'openai'
//   voice    the voice's id (ElevenLabs) or name (OpenAI); backup is a second OpenAI name
//   model    the ElevenLabs model
//   style    how an OpenAI voice should sound (ElevenLabs voices take no direction)
const VOICES = {
  es: {
    service: 'elevenlabs',
    voice: GAME_VOICE,
    model: 'eleven_v4',
    // Tells the listeners what kind of sentences to expect when they check the clips.
    hint:
      'Frases cortas en español de México para niños pequeños. ' +
      'Hay cuatro flores. ¿Dónde hay tres? Uno, dos, tres. Hay diez manzanas. Aquí hay más. Busca la corona.',
    // Words the listeners may write differently from the game: number words, "+",
    // and the different ways of writing the sound "hay".
    sameWord: {
      un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
      hai: 'hay', ai: 'hay', ay: 'hay',
    },
    plus: 'mas',
  },
  en: {
    service: 'elevenlabs',
    voice: GAME_VOICE,
    model: 'eleven_v4',
    hint:
      'Short sentences in English for small children. ' +
      'There are four flowers. Where are three dots? One, two, three. There are ten apples. ' +
      'This one has more. Find the crown.',
    sameWord: {
      one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      colour: 'color',
    },
    plus: 'plus',
  },
};

const LANGUAGE = option('--language') ?? 'es';
if (!VOICES[LANGUAGE]) throw new Error(`No voice is set up for "${LANGUAGE}". Choose one of: ${Object.keys(VOICES).join(', ')}.`);
const { service: SERVICE = 'openai', voice: VOICE, backup: BACKUP_VOICE, model: MODEL, style: STYLE, hint: HINT, sameWord: SAME_WORD, plus: PLUS } =
  VOICES[LANGUAGE];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clipFolder = path.join(root, 'public', 'voice', LANGUAGE);
const listFile = path.join(root, 'src', 'voice', `${LANGUAGE}.json`);

// --- Every line the game can say in this language -----------------------------------

function allLines() {
  setLanguage(LANGUAGE);
  const lines = new Set();
  const add = (text) => text && lines.add(text);

  add(t.say.go);
  add(t.say.matchAmount);
  add(t.tutorialTap);
  add(t.tutorialSwipe);
  t.say.praise.forEach(add);
  add(t.say.finishZero);
  for (let n = 1; n <= 10; n++) add(t.say.finish(n));

  // Counting: things and fingers
  for (let n = 1; n <= 5; n++) {
    add(spokenAnswer({ kind: 'same', doors: 'objects', doorItem: 'crown', answer: n }));
  }
  for (const item of [...Object.keys(ITEMS).filter(item => t.items[item]), FINGERS]) {
    add(askText({ kind: 'count', item, answer: 1 }));
    for (let n = 1; n <= 10; n++) {
      const question = { kind: 'count', item, answer: n };
      add(answerText(question));
      add(spokenAnswer(question));
      if (n <= 5) add(askText({ kind: 'same', item, answer: n }));
    }
  }

  // A number to dots, and more or fewer
  for (let n = 1; n <= 10; n++) {
    add(askText({ kind: 'find', answer: n }));
    add(answerText({ kind: 'find', answer: n }));
  }
  add(askText({ kind: 'more', answer: 1 }));
  add(askText({ kind: 'fewer', answer: 1 }));
  for (let n = 1; n <= 10; n++) {
    add(answerText({ kind: 'more', answer: n }));
    add(answerText({ kind: 'fewer', answer: n }));
  }

  // What number comes next, and what comes next in a row
  for (let n = 1; n <= 9; n++) {
    add(askText({ kind: 'after', n, answer: n + 1 }));
    add(answerText({ kind: 'after', n, answer: n + 1 }));
  }
  add(askText({ kind: 'pattern' }));

  // Sums up to 10. Bigger sums are left to the device's own voice.
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; a + b <= 10; b++) {
      const question = { kind: 'add', a, b, answer: a + b };
      add(askText(question));
      add(answerText(question));
    }
  }

  for (const color of Object.keys(COLORS)) {
    add(askText({ kind: 'color', answer: color }));
    add(answerText({ kind: 'color', answer: color }));
  }
  for (const thing of Object.keys(THINGS)) {
    add(askText({ kind: 'thing', answer: thing }));
    add(answerText({ kind: 'thing', answer: thing }));
  }
  for (const shape of Object.keys(SHAPES)) {
    add(askText({ kind: 'shape', answer: shape }));
    add(answerText({ kind: 'shape', answer: shape }));
  }

  return [...lines].sort((a, b) => a.localeCompare(b, LANGUAGE));
}

const clipName = (text) => `${createHash('sha1').update(`${LANGUAGE}:${text}`).digest('hex').slice(0, 12)}.mp3`;

// --- The keys -----------------------------------------------------------------------

const KEY_NAMES = { openai: 'OPENAI_API_KEY', elevenlabs: 'ELEVENLABS_API_KEY' };

function readKey(service) {
  const name = KEY_NAMES[service];
  if (process.env[name]) return process.env[name].trim();
  const keyFile = option('--key-file');
  if (!keyFile) throw new Error(`No key. Pass --key-file <path to a .env file> or set ${name}.`);
  const line = fs
    .readFileSync(keyFile, 'utf8')
    .split(/\r?\n/)
    .find((entry) => entry.trim().startsWith(`${name}=`));
  const key = line?.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
  if (!key) throw new Error(`That file has no ${name} line.`);
  return key;
}

// --- Talking to the services --------------------------------------------------------

const keys = { openai: '', elevenlabs: '' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, init, service = 'openai', tries = 4) {
  const who = service === 'elevenlabs' ? 'ElevenLabs' : 'OpenAI';
  const pass = service === 'elevenlabs' ? { 'xi-api-key': keys.elevenlabs } : { Authorization: `Bearer ${keys.openai}` };
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { ...init, headers: { ...pass, ...(init.headers ?? {}) } });
    if (response.ok) return response;
    const detail = (await response.text()).slice(0, 300);
    const retry = response.status === 409 || response.status === 429 || response.status >= 500;
    if (!retry || attempt >= tries) {
      const error = new Error(`${who} said ${response.status}: ${detail}`);
      error.status = response.status;
      throw error;
    }
    await wait(1500 * attempt);
  }
}

async function recordOne(text, model, voice) {
  if (SERVICE === 'elevenlabs') {
    const response = await request(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The language is named so that numbers written as digits are read in it.
        body: JSON.stringify({ text, model_id: model, language_code: LANGUAGE }),
      },
      'elevenlabs',
    );
    return Buffer.from(await response.arrayBuffer());
  }
  const body = { model, voice, input: text, response_format: 'mp3' };
  if (model.startsWith('gpt-')) body.instructions = STYLE;
  const response = await request('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return Buffer.from(await response.arrayBuffer());
}

// Finds a model and voice this account can use, by trying one line.
async function chooseVoice(sample) {
  if (SERVICE === 'elevenlabs') return { model: MODEL, voice: VOICE, audio: await recordOne(sample, MODEL, VOICE) };
  let lastError;
  for (const model of MODELS) {
    for (const voice of [VOICE, BACKUP_VOICE]) {
      try {
        const audio = await recordOne(sample, model, voice);
        return { model, voice, audio };
      } catch (error) {
        lastError = error;
        if (error.status === 401) throw new Error('OpenAI rejected the key (401).');
      }
    }
  }
  throw lastError;
}

// Listening back. Very short clips are easy to mishear, and the listener sometimes writes
// one language's sounds in another language's spelling, so each clip gets two listeners and
// a hint about what kind of sentences to expect.
const LISTENERS = ['gpt-4o-mini-transcribe', 'whisper-1'];

async function transcribe(file, model) {
  const form = new FormData();
  form.append('model', model);
  form.append('language', LANGUAGE);
  form.append('prompt', HINT);
  form.append('file', new Blob([fs.readFileSync(file)], { type: 'audio/mpeg' }), path.basename(file));
  const response = await request('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', body: form });
  return (await response.json()).text ?? '';
}

// Returns what was heard if no listener heard the right words, or '' if one did.
async function mishearing(text, file) {
  const heard = [];
  for (const model of LISTENERS) {
    try {
      const result = await transcribe(file, model);
      if (plain(result) === plain(text)) return '';
      heard.push(result);
    } catch (error) {
      heard.push(`(could not listen: ${error.message.slice(0, 60)})`);
    }
  }
  return heard.join('  |  ');
}

// Makes two pieces of text comparable: no accents or punctuation, number words as digits,
// "+" as its word, and words that can be written two ways treated as the same.
function plain(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\+/g, ` ${PLUS} `)
    .replace(/'/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => SAME_WORD[word] ?? word)
    .join(' ');
}

async function inBatches(items, size, work) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(work));
  }
}

// --- Main ---------------------------------------------------------------------------

const lines = allLines();
const characters = lines.reduce((sum, text) => sum + text.length, 0);
console.log(`${lines.length} lines in "${LANGUAGE}", ${characters} characters in all.`);

if (flag('--list')) {
  lines.forEach((text) => console.log(`  ${text}`));
  process.exit(0);
}

const hasClip = (text) => !flag('--redo') && fs.existsSync(path.join(clipFolder, clipName(text)));
// Recording needs the key of the service that speaks; listening back needs OpenAI's.
if (lines.some((text) => !hasClip(text)) || flag('--fix')) keys[SERVICE] = readKey(SERVICE);
if (flag('--check')) keys.openai = readKey('openai');
const atOnce = SERVICE === 'elevenlabs' ? 3 : 5; // how many lines are recorded at the same time
fs.mkdirSync(clipFolder, { recursive: true });
fs.mkdirSync(path.dirname(listFile), { recursive: true });

const limit = Number(option('--limit')) || Infinity;
const missing = lines.filter((text) => !hasClip(text)).slice(0, limit);
console.log(`${lines.filter(hasClip).length} already recorded, recording ${missing.length} now.`);

let failed = 0;
if (missing.length) {
  const first = missing[0];
  const { model, voice, audio } = await chooseVoice(first);
  fs.writeFileSync(path.join(clipFolder, clipName(first)), audio);
  console.log(`Using model "${model}" with voice "${voice}".`);

  let done = 1;
  await inBatches(missing.slice(1), atOnce, async (text) => {
    try {
      fs.writeFileSync(path.join(clipFolder, clipName(text)), await recordOne(text, model, voice));
    } catch (error) {
      failed += 1;
      console.log(`  could not record "${text}": ${error.message.slice(0, 120)}`);
    }
    done += 1;
    if (done % 40 === 0) console.log(`  ${done} of ${missing.length}...`);
  });
}

// The list the game reads: each line, the clip that says it, and how many seconds it lasts.
const recorded = {};
let bytes = 0;
for (const text of lines) {
  const file = path.join(clipFolder, clipName(text));
  if (!fs.existsSync(file)) continue;
  // The clips are 128 kbit/s MP3, so their size gives their length: 16,000 bytes a second.
  recorded[text] = [clipName(text), Number((fs.statSync(file).size / 16000).toFixed(2))];
  bytes += fs.statSync(file).size;
}
fs.writeFileSync(listFile, `${JSON.stringify(recorded, null, 2)}\n`);
console.log(`${Object.keys(recorded).length} of ${lines.length} lines have a clip (${(bytes / 1024 / 1024).toFixed(1)} MB). ${failed} failed.`);

// --check listens back to the clips just recorded (--check-all: to every clip).
// --fix records a clip again, up to three times, when no listener heard the right words.
if (flag('--check')) {
  const toCheck = Object.keys(recorded).filter((text) => missing.includes(text) || flag('--check-all'));
  console.log(`Listening back to ${toCheck.length} clips...`);
  let doubtful = [];
  await inBatches(toCheck, 5, async (text) => {
    const heard = await mishearing(text, path.join(clipFolder, recorded[text][0]));
    if (heard) doubtful.push({ text, heard });
  });
  console.log(`First pass: ${toCheck.length - doubtful.length} of ${toCheck.length} were heard word for word.`);

  if (flag('--fix') && doubtful.length) {
    const { model, voice } = await chooseVoice(doubtful[0].text);
    for (let round = 1; round <= 3 && doubtful.length; round++) {
      const still = [];
      await inBatches(doubtful, atOnce, async ({ text }) => {
        const file = path.join(clipFolder, recorded[text][0]);
        fs.writeFileSync(file, await recordOne(text, model, voice));
        const heard = await mishearing(text, file);
        if (heard) still.push({ text, heard });
      });
      console.log(`Recorded ${doubtful.length} again (round ${round}): ${doubtful.length - still.length} now heard correctly.`);
      doubtful = still;
    }
  }

  for (const { text, heard } of doubtful) console.log(`  wanted: ${text}\n  heard:  ${heard}`);
  console.log(`RESULT: ${toCheck.length - doubtful.length} of ${toCheck.length} clips heard word for word; ${doubtful.length} still in doubt.`);
}
