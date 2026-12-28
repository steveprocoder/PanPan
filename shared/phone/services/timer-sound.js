/* Helper, not on class diagram · the sound of a cooking timer that is up, made by the browser itself, so there is no sound file to load */

/** Four times two notes, going up: { seconds from now, pitch in Hz } */
const NOTES = [0, 1, 2, 3].flatMap((time) => [{ at: time, hz: 880 }, { at: time + 0.2, hz: 1175 }]);
const NOTE_S = 0.35;
const LOUD = 0.5;

let audio = null;

/** Call it in the tap that starts a timer: a phone only lets a page make sound after a tap */
export function ready() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return;
  audio ??= new Audio();
  audio.resume().catch(() => {});
}

/** Rings. Nothing happens when no tap got it ready */
export function ring() {
  if (!audio) return;
  audio.resume().catch(() => {}); // a call or a locked screen may have stopped it
  for (const { at, hz } of NOTES) {
    const [note, volume, start] = [audio.createOscillator(), audio.createGain(), audio.currentTime + at];
    note.frequency.value = hz;
    volume.gain.setValueAtTime(LOUD, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + NOTE_S); // fades like a bell
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + NOTE_S);
  }
}
