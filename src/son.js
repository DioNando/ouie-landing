/* Son fabriqué en direct par le navigateur : aucun fichier audio. Rien ne démarre sans un clic. */
const BPM = 104, PAS = 60 / BPM / 4;
let ctx, sortie, analyse, bins, bruit, minuteur, debut = 0, pas = 0, frappes = [], osc, gainNote, gainRythme;

/** Lu par la scène à chaque image. bandes : grave → aigu, coup : enveloppe de la grosse caisse, temps : en battements. */
export const niveaux = { actif: 0, bandes: [0, 0, 0, 0], coup: 0, temps: 0 };
let rythme = false;

function moteur() {
  if (!ctx) {
    ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    analyse = ctx.createAnalyser(); analyse.fftSize = 512; analyse.smoothingTimeConstant = .72; bins = new Uint8Array(analyse.frequencyBinCount);
    sortie = ctx.createGain(); sortie.gain.value = .55;
    sortie.connect(comp).connect(analyse).connect(ctx.destination);
    bruit = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate);
    const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx.resume();
}
function voix(type, f, t, duree, vol, { filtre = 0, attaque = .005, vers } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * .45);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(.0008, t + duree);
  let n = o;
  if (filtre) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = 6; b.frequency.setValueAtTime(filtre * 3, t); b.frequency.exponentialRampToValueAtTime(filtre, t + duree * .6); n = o.connect(b); }
  n.connect(g).connect(gainRythme); o.start(t); o.stop(t + duree + .02);
}
function charley(t, vol, duree) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = bruit; f.type = 'highpass'; f.frequency.value = 7500;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + duree);
  s.connect(f).connect(g).connect(gainRythme); s.start(t); s.stop(t + duree);
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const ACCORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 65]]; // la m7, fa M7, do, sol 7
const MELODIE = [76, , 79, , , 76, , 74, , , 72, , 74, , , ,];
function jouerPas(i, t) {
  const p = i % 16, mesure = Math.floor(i / 16), a = ACCORDS[mesure % 4];
  if ([0, 4, 8, 12].includes(p) || (p === 14 && mesure % 2)) { voix('sine', 160, t, .38, .95, { vers: 44, attaque: .002 }); frappes.push(t); }
  if (p % 4 === 2) charley(t, .22, .09); else if (p % 2 && mesure > 0) charley(t, .07, .035);
  if ([0, 3, 6, 10, 13].includes(p)) voix('sawtooth', hz(a[0] - 12), t, .22, .26, { filtre: 210 });
  if (p === 2 || p === 9) a.forEach((n, k) => voix('triangle', hz(n), t + k * .008, .5, .085));
  if (mesure % 4 > 1 && MELODIE[p]) voix('square', hz(MELODIE[p]), t, .24, .045, { filtre: 1700 });
}
export async function jouerRythme() {
  await moteur();
  if (rythme) return;
  gainRythme = ctx.createGain(); gainRythme.connect(sortie);
  rythme = true; pas = 0; frappes = []; debut = ctx.currentTime + .06;
  const planifier = () => { while (debut + pas * PAS < ctx.currentTime + .15) { jouerPas(pas, debut + pas * PAS); pas++; } };
  planifier(); minuteur = setInterval(planifier, 40);
}
export function arreterRythme() {
  if (!rythme) return;
  rythme = false; clearInterval(minuteur);
  const g = gainRythme; g.gain.setTargetAtTime(0, ctx.currentTime, .06); setTimeout(() => g.disconnect(), 500);
}

/** Note tenue de la partie « son » : 0 = 70 Hz, 100 = 1100 Hz. */
const frequence = (h) => 70 * (1100 / 70) ** (h / 100);
export async function tenirNote(h) {
  await moteur();
  if (osc) return;
  osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = frequence(h);
  gainNote = ctx.createGain(); gainNote.gain.value = 0; gainNote.gain.setTargetAtTime(.3, ctx.currentTime, .05);
  osc.connect(gainNote).connect(sortie); osc.start();
}
export const accorder = (h) => osc?.frequency.setTargetAtTime(frequence(h), ctx.currentTime, .03);
export function lacherNote() {
  if (!osc) return;
  gainNote.gain.setTargetAtTime(0, ctx.currentTime, .05); osc.stop(ctx.currentTime + .4); osc = null;
}

const PLAGES = [[1, 3], [3, 9], [9, 32], [70, 180]];
export function mesurer(dt) {
  const vise = rythme ? 1 : 0; niveaux.actif += (vise - niveaux.actif) * Math.min(1, dt * 5);
  if (!ctx || (!rythme && niveaux.actif < .005)) { niveaux.coup = 0; niveaux.bandes.fill(0); return; }
  analyse.getByteFrequencyData(bins);
  PLAGES.forEach(([a, b], i) => { let s = 0; for (let k = a; k < b; k++) s += bins[k]; niveaux.bandes[i] = s / (b - a) / 255 * niveaux.actif; });
  const t = ctx.currentTime - (ctx.outputLatency || 0);
  while (frappes.length > 1 && frappes[1] <= t) frappes.shift();
  niveaux.coup = frappes[0] <= t ? Math.exp(-(t - frappes[0]) * 7) * niveaux.actif : 0;
  niveaux.temps = Math.max(0, (t - debut) / (PAS * 4));
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (rythme || osc) ctx?.resume(); });
