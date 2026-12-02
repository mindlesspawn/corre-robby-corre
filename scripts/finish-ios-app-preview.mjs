// Assemble explicitly selected intervals from real native screen recordings.
// Usage: node scripts/finish-ios-app-preview.mjs capture-dir edit.json output.mp4
// FFMPEG/FFPROBE may point to locally installed executables; nothing is downloaded.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const [captureDir, editFile, outputFile] = process.argv.slice(2);
assert(captureDir && editFile && outputFile, 'Expected capture directory, edit JSON and output path');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const ffprobe = process.env.FFPROBE || 'ffprobe';
const edit = JSON.parse(fs.readFileSync(editFile, 'utf8'));
const duration = edit.segments.reduce((total, clip) => total + clip.duration, 0);
assert(duration >= 15 && duration <= 30, 'Apple requires 15–30 seconds');
assert(edit.segments.every(clip => clip.start >= 0 && clip.duration > 0));
const filters = edit.segments.map((clip, i) =>
  `[0:v]trim=start=${clip.start}:duration=${clip.duration},setpts=PTS-STARTPTS,` +
  'scale=886:1920:force_original_aspect_ratio=decrease,' +
  `pad=886:1920:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=30[v${i}]`);
filters.push(edit.segments.map((_, i) => `[v${i}]`).join('') +
  `concat=n=${edit.segments.length}:v=1:a=0,format=yuv420p[video]`);
// Simulator capture contains no game audio. Use the game's existing soundtrack
// as an edited music bed; do not imply this is a live audio recording.
filters.push(`[1:a]atrim=duration=${duration},asetpts=PTS-STARTPTS,volume=0.65,` +
  `afade=t=in:d=0.35,afade=t=out:st=${duration - 1}:d=1[audio]`);
fs.mkdirSync(path.dirname(outputFile), { recursive: true });
execFileSync(ffmpeg, ['-hide_banner', '-y', '-i', path.join(captureDir, 'raw.mp4'),
  '-i', 'public/music/sunny-steps.mp3', '-filter_complex', filters.join(';'),
  '-map', '[video]', '-map', '[audio]', '-t', String(duration),
  '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0', '-preset', 'medium',
  '-b:v', '10M', '-maxrate', '12M', '-bufsize', '20M',
  '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
  '-map_metadata', '-1', '-movflags', '+faststart', outputFile], { stdio: 'inherit' });
const metadata = JSON.parse(execFileSync(ffprobe,
  ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', outputFile], { encoding: 'utf8' }));
const video = metadata.streams.find(s => s.codec_type === 'video');
const audio = metadata.streams.find(s => s.codec_type === 'audio');
assert.equal(video.width, 886); assert.equal(video.height, 1920);
assert.equal(video.codec_name, 'h264'); assert.equal(video.r_frame_rate, '30/1');
assert.equal(audio.codec_name, 'aac'); assert.equal(audio.channels, 2);
assert.equal(audio.sample_rate, '48000');
assert(Number(metadata.format.duration) >= 15 && Number(metadata.format.duration) <= 30);
assert(Number(metadata.format.size) < 500 * 1024 * 1024);
fs.writeFileSync(outputFile.replace(/\.mp4$/, '-metadata.json'), JSON.stringify(metadata, null, 2));
console.log(`Verified App Store encoding: ${duration}s, 886×1920, 30 fps, H.264 + stereo AAC.`);
