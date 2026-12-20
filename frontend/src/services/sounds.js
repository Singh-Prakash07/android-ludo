import { apiUrl } from './wsClient.js';

let context;

// An invite can open directly in the lobby. Unlock playback on the first
// button press, even when the button waits for a server cue (dice or token).
export function unlockAudio() {
  if (!window.AudioContext) return;
  try {
    context ??= new window.AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch {
    // Some browsers block audio even on a user gesture.
  }
}

async function loadClip(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error('Sound unavailable');
  return context.decodeAudioData(await response.arrayBuffer());
}

// Keep one audio context for mobile browsers and cache clips per server.
export function createSoundPlayer(address) {
  const clips = new Map();
  return async function playSound(cue) {
    if (!context) return;
    try {
      if (!clips.has(cue)) clips.set(cue, loadClip(apiUrl(address, `sounds/${cue}.wav`)));
      const buffer = await clips.get(cue);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start();
    } catch {
      // Keep the game playable if audio is blocked and retry a failed clip next time.
      clips.delete(cue);
    }
  };
}
