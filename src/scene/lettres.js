import { Group, MathUtils, Mesh, Vector3 } from 'three';

const { lerp, clamp, smootherstep } = MathUtils;
const TAU = Math.PI * 2;
/** Chute avec rebonds : 1 en l'air, 0 au sol. */
function rebond(t) {
  if (t < .36) return 1 - (t / .36) ** 2;
  for (const [a, b, h] of [[.36, .68, .42], [.68, .88, .14], [.88, 1, .04]]) if (t < b) { const u = (t - a) / (b - a); return h * 4 * u * (1 - u); }
  return 0;
}
// sortie des lettres du hero : direction (en demi-hauteurs d'écran, z vers le visiteur), rotation, retard
const SORTIES = [
  [-2.3, .5, 3.2, [.5, -1.1, .7], 0],
  [-.9, 2.5, -1.5, [-1.6, .3, -.5], .12],
  [.35, 2.6, -2.5, [1.9, 0, .5], .2],
  [2.4, -.2, 3.0, [-.4, 1.2, -.8], .06],
];

/** « Ouïe » derrière le casque, ses deux points qui tombent, puis « boum » dans la partie son. */
export function creerLettres(gltf) {
  const ouie = new Group(), boum = new Group(), billes = new Group();
  const lire = (prefixe, parent) => gltf.scene.children.filter((o) => o.name.startsWith(prefixe)).sort((a, b) => a.name.localeCompare(b.name)).map((o) => {
    const g = new Group(), { x, y, large } = o.userData;
    g.add(o); parent.add(g);
    o.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
    return { g, x, y, large };
  });
  const lo = lire('ouie_', ouie), lb = lire('boum_', boum);
  const modele = gltf.scene.children.find((o) => o.name === 'point');
  const copie = (parent) => { const g = new Group(); g.add(modele.clone()); g.traverse((m) => { if (m instanceof Mesh) m.castShadow = m.receiveShadow = true; }); parent.add(g); return g; };
  const points = [copie(ouie.parent ?? new Group()), copie(new Group())];
  const trema = new Group(); trema.add(...points);
  const pulsations = [copie(billes), copie(billes)];
  const i = lo[2], v = new Vector3();

  function animer({ pose, entree, demiH, demiL, camZ, vue, ms, phase, fige, portrait, audio }) {
    /* --- Ouïe --- */
    const m = pose.mot, z = -1.35, prof = (camZ - z) / camZ, dH = demiH * prof, dL = demiL * prof;
    ouie.visible = m < .999;
    const S = Math.min((portrait ? .9 : .83) * 2 * dL / lo[0].large, dH * 1.0);
    const Y = (portrait ? .16 : .09) * 2 * dH, X = -vue.x * .05 * dH;
    const volume = lerp(1, .02, smootherstep(entree, 0, 1)); // le mot plat prend de l'épaisseur à l'arrivée
    ouie.position.set(X, Y, z);
    lo.forEach((l, n) => {
      const [sx, sy, sz, r, retard] = SORTIES[n], k = smootherstep(clamp((m - retard) / .78, 0, 1), 0, 1);
      const nx = l.x * S / dL, d = vue.x - nx, pres = Math.exp(-d * d * 3) * (1 - k); // la lettre proche de la souris se tourne vers elle
      const saut = fige ? 0 : audio.bandes[n] * (n ? 1 : .7) * (1 - k); // au final, chaque lettre suit une bande du son
      l.g.scale.set(S * (1 + saut * .05), S * (1 + saut * .16), S * volume * (1 + saut * 1.3));
      l.g.position.set(l.x * S + sx * dH * k, l.y * S + sy * dH * k + (fige ? 0 : Math.sin(ms / 1500 + n * .9) * .012 * dH), sz * k + saut * .3);
      l.g.rotation.set(r[0] * k - vue.y * .28 * pres, r[1] * k + d * .9 * pres, r[2] * k);
    });

    /* --- les deux points du ï : ils tombent, rebondissent et roulent hors du cadre --- */
    const retour = pose.etape > 3.9; // deuxième passage, dans l'autre sens, à la fin de la page
    trema.visible = retour ? m < .995 : m < 1 || pose.p < .3;
    const sol = pose.oy * 2 * demiH - 1.42;
    points.forEach((b, n) => {
      const s = n ? 1 : -1, R = S * .128, t = clamp((m - .1 - n * .07) / .8, 0, 1), roule = retour ? smootherstep(m, .72, 1) : smootherstep(pose.p, 0, .28);
      const x0 = X + (i.x + s * .165) * S, y0 = Y + (i.y + .575) * S;
      const x1 = s * (n ? 1.75 : 1.95) * (portrait ? .62 : 1), rr = lerp(R, .17, Math.min(1, t * 2));
      const air = rebond(t) + (fige ? 0 : audio.coup * .1 * (1 - t));
      const ecrase = t > .3 && t < 1 ? Math.max(0, 1 - air * 9) * .22 * (1 - t) : 0;
      b.position.set(lerp(x0, x1, t) + s * roule * 5, lerp(sol + rr * (1 - ecrase), y0, air), lerp(z, .55, t));
      b.scale.set(rr * (1 + ecrase * .5), rr * (1 - ecrase), rr * (1 + ecrase * .5) * lerp(1, volume, 1 - t));
    });

    /* --- les points reviennent dans la partie son et plongent dans le circuit --- */
    const e = pose.etape, ici = smootherstep(pose.foyer, .5, 1), plonge = smootherstep(e, .25, 1);
    billes.visible = ici > .01 && plonge < .99;
    if (billes.visible) pulsations.forEach((b, n) => {
      const s = n ? 1 : -1, a = ms / 1400 * (fige ? 0 : 1) + n * Math.PI;
      v.set(2.3 + Math.sin(a * .7) * .18, Math.cos(a) * .42, Math.sin(a) * .42);
      b.position.set(lerp(v.x, 2.72, plonge), lerp(v.y, .12, plonge), lerp(v.z, .1 * s, plonge));
      b.scale.setScalar(.042 * ici * lerp(1, .25, plonge));
    });

    /* --- boum --- */
    const la = Math.min(pose.nuit, pose.foyer * 2);
    boum.visible = la > .02;
    if (boum.visible) {
      const zb = -2.6 * demiH, pb = (camZ - zb) / camZ, bH = demiH * pb, bL = demiL * pb, Sb = Math.max(1.12 * 2 * bL / lb[0].large, bH * .62);
      boum.position.set(lerp(portrait ? 1.6 : .95, portrait ? -.9 : 0, e / 4) * bL - vue.x * .06 * bH, (portrait ? .3 : .04) * bH - (1 - la) * 2.4 * bH, zb);
      const force = lerp(.12, 1, clamp(e - 3, 0, 1));
      lb.forEach((l, n) => {
        const coup = fige ? 0 : Math.max(0, Math.sin((phase - (3 - n) * .16) * TAU)) ** 3 * force;
        l.g.position.set(l.x * Sb, l.y * Sb + coup * .05 * bH, coup * .55 * bH);
        l.g.rotation.set(-coup * .16, vue.x * .12 + (n - 1.5) * -.06, coup * (n % 2 ? .05 : -.05));
        l.g.scale.setScalar(Sb * (1 + coup * .04));
      });
    }
  }
  return { monde: [ouie, trema, boum], billes, animer };
}
