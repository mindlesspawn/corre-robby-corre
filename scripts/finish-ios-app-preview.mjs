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
// Normalize each independently sought interval before concatenation. This avoids
// simulator VFR timestamp gaps leaking across inputs in a shared filter graph.
const clipsDir = path.join(captureDir, 'encoded-clips');
fs.mkdirSync(clipsDir, { recursive: true });
fs.mkdirSync(path.dirname(outputFile), { recursive: true });
for (const [i, clip] of edit.segments.entries()) {
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'warning', '-y',
    '-ss', String(clip.start), '-i', path.join(captureDir, 'raw.mp4'), '-t', String(clip.duration),
    '-vf', 'scale=886:1920:force_original_aspect_ratio=decrease,pad=886:1920:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=30:start_time=0',
    '-an', '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0', '-preset', 'medium',
    '-pix_fmt', 'yuv420p', '-b:v', '10M', '-maxrate', '12M', '-bufsize', '20M',
    '-map_metadata', '-1', path.join(clipsDir, i + '.mp4')], { stdio: 'inherit' });
}
const list = path.join(clipsDir, 'concat.txt');
fs.writeFileSync(list, edit.segments.map((_, i) => "file '" + i + ".mp4'").join('\n'));
// Simulator capture has no live audio. Add the game's existing music as a bed.
execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'warning', '-y',
  '-f', 'concat', '-safe', '0', '-i', list, '-i', 'public/music/sunny-steps.mp3',
  '-map', '0:v:0', '-map', '1:a:0', '-t', String(duration), '-c:v', 'copy',
  '-af', 'volume=0.65,afade=t=in:d=0.35,afade=t=out:st=' + (duration - 1) + ':d=1',
  '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
  '-map_metadata', '-1', '-movflags', '+faststart', outputFile], { stdio: 'inherit' });
const metadata = JSON.parse(execFileSync(ffprobe,
  ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', outputFile], { encoding: 'utf8' }));
const video = metadata.streams.find(s => s.codec_type === 'video');
const audio = metadata.streams.find(s => s.codec_type === 'audio');
assert.equal(video.width, 886); assert.equal(video.height, 1920);
assert.equal(video.codec_name, 'h264'); assert.equal(video.r_frame_rate, '30/1');
assert(Math.abs(Number(video.duration) - duration) < 0.1, 'Video itself must cover the complete edit');
assert(Math.abs(Number(video.nb_frames) - duration * 30) <= 2, 'Missing video frames');
assert.equal(audio.codec_name, 'aac'); assert.equal(audio.channels, 2);
assert.equal(audio.sample_rate, '48000');
assert(Number(metadata.format.duration) >= 15 && Number(metadata.format.duration) <= 30);
assert(Number(metadata.format.size) < 500 * 1024 * 1024);
fs.writeFileSync(outputFile.replace(/\.mp4$/, '-metadata.json'), JSON.stringify(metadata, null, 2));
console.log(`Verified App Store encoding: ${duration}s, 886×1920, 30 fps, H.264 + stereo AAC.`);
