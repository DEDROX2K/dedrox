// Sounds from Open-Benchroom: tonette (MIT), made live with Web Audio. No audio files.
// tonette hears presses by itself (buttons, tabs, dialogs). What only the game knows is played with play().
// Nothing sounds by itself or over and over, and one action makes one sound.
import * as tonette from '../assets/tonette/index.js';

const KEY = 'quach.sound';
const LEVEL = 0.5;
let on = localStorage.getItem(KEY) !== 'off';
const PACK = tonette.sounds;

// Arriving: six quick steps, each a little higher (Benchroom's own sound).
const step = (pitch, decay) => ({ ...PACK.expand, pitch, decay, volume: 0.25, cutoff: 1100, attack: 14, click: 0, room: 0 });
const ARRIVAL = [[220, 120, 0], [262, 120, 100], [294, 120, 200], [330, 120, 340], [392, 120, 440], [440, 320, 560]];
let arrived = false;
export function arrive() {
  if (arrived || !on) return;
  arrived = true;
  tonette.claim();
  for (const [pitch, decay, at] of ARRIVAL) setTimeout(() => { try { tonette.play(step(pitch, decay)); } catch { /* the browser may refuse audio */ } }, at);
}

const apply = () => { tonette.setVolume(0.6 * LEVEL); tonette.setMuted(!on); };
apply();

export const soundOn = () => on;
export function setSound(value) {
  on = !!value;
  localStorage.setItem(KEY, on ? 'on' : 'off');
  apply();
  if (on) play('toggle');
}

export function play(name, options) {
  tonette.claim(); // instead of the plain tap of the press that led here
  if (!on || !PACK[name]) return;
  try { tonette.play(name, options); } catch { /* the browser may refuse audio */ }
}

tonette.listen({ links: true });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !e.target.closest?.('input[type=text], input:not([type]), input[type=number]')) return;
  if (e.key.length === 1 || e.key === 'Backspace') play('type', { gain: 0.6 });
}, true);
