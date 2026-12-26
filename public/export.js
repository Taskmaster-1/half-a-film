// Renders every frame and the sound offline, so the file is identical however slow the device is.
import { W, H, DUR, FPS } from './film.js'; import { score } from './sound.js';
export async function exportFilm(film, onProgress = () => {}, signal) {
  if (!('VideoEncoder' in window)) throw new Error('This browser cannot make a video file. A current Chrome, Edge or Safari can.');
  const M = await import('./vendor/mediabunny.mjs');
  const mp4 = await M.canEncodeVideo('avc', { width: W, height: H, bitrate: 8e6 }), aac = await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 });
  const isMp4 = mp4 && aac, target = new M.BufferTarget(), out = new M.Output({ target, format: isMp4 ? new M.Mp4OutputFormat({ fastStart: 'in-memory' }) : new M.WebMOutputFormat() });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { alpha: false });
  const video = new M.CanvasSource(cv, { codec: isMp4 ? 'avc' : 'vp9', bitrate: 8e6, keyFrameInterval: 1 }), audio = new M.AudioBufferSource({ codec: isMp4 ? 'aac' : 'opus', bitrate: 160000 });
  out.addVideoTrack(video, { frameRate: FPS }); out.addAudioTrack(audio); await out.start();
  const off = new OfflineAudioContext(2, DUR * 48000, 48000); score(off, 0, film.cues); const sound = await off.startRendering(); for (let k = 0; k < 2; k++) { const d = sound.getChannelData(k), n = 9600; for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; } await audio.add(sound); audio.close();
  const N = DUR * FPS; for (let i = 0; i < N; i++) { if (signal?.aborted) { await out.cancel(); throw new DOMException('stopped', 'AbortError'); } film.frame(c, i / FPS); await video.add(i / FPS, 1 / FPS); if (i % 6 === 0) { onProgress(i / N); await new Promise(r => setTimeout(r)); } }
  video.close(); await out.finalize(); onProgress(1);
  return new File([target.buffer], `${film.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.${isMp4 ? 'mp4' : 'webm'}`, { type: isMp4 ? 'video/mp4' : 'video/webm' });
}
