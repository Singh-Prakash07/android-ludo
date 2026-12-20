// Short, locally synthesized cues. Audio is initialized by a user gesture.
const notes = {
  tap: [660],
  roll: [320, 490, 380, 620],
  move: [520, 750],
  capture: [780, 520, 320],
  win: [523, 659, 784, 1047],
};

let context;

export function playSound(cue) {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume();
  notes[cue].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime + index * (cue === 'win' ? 0.12 : 0.06);
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.055, start);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.19);
  });
}
