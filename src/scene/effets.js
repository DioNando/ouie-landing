import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, Color, Group, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3 } from 'three';

const JAUNE = new Color('#ffb30f');
const borne = (v) => Math.min(1, Math.max(0, v));

/** Signal, champ de l'aimant et ondes : ce qui ne se voit pas dans un vrai casque. Axe du haut-parleur = x. */
export function creerEffets() {
  const groupe = new Group();
  const lueur = (o = {}) => new MeshBasicMaterial({ color: JAUNE, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: AdditiveBlending, ...o });

  // 1. deux fils du circuit à la bobine, parcourus par des impulsions
  const c = document.createElement('canvas'); c.width = 128; c.height = 1;
  const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 128, 0);
  d.addColorStop(0, '#2a2008'); d.addColorStop(.45, '#2a2008'); d.addColorStop(.85, '#fff'); d.addColorStop(1, '#2a2008');
  g.fillStyle = d; g.fillRect(0, 0, 128, 1);
  const tex = new CanvasTexture(c); tex.wrapS = RepeatWrapping; tex.repeat.x = 4; tex.colorSpace = SRGBColorSpace;
  const matFil = lueur({ map: tex });
  for (const s of [-1, 1]) {
    const courbe = new CatmullRomCurve3([[2.72, .12, .10 * s], [2.55, .24, .15 * s], [2.2, .285, .17 * s], [1.85, .26, .15 * s], [1.66, .17, .09 * s], [1.60, .076, .02 * s]].map((p) => new Vector3(...p)));
    groupe.add(new Mesh(new TubeGeometry(courbe, 80, .0065, 8), matFil));
  }

  // 2. lignes de champ autour de l'aimant
  const matChamp = lueur();
  const champ = new Group(); champ.position.x = 1.95;
  for (let i = 0; i < 10; i++) {
    for (const t of [.15, .24]) {
      const m = new Mesh(new TorusGeometry(t, .0022, 6, 64), matChamp);
      m.scale.x = 1.15; m.position.y = .055 + t; // boucle dans un plan contenant l'axe
      const bras = new Group(); bras.rotation.x = i / 10 * Math.PI * 2; bras.add(m); champ.add(bras);
    }
  }
  groupe.add(champ);

  // 3. ondes qui partent de la membrane vers l'oreille
  const N = 7, geo = new TorusGeometry(1, .012, 8, 120); geo.rotateY(Math.PI / 2);
  const ondes = Array.from({ length: N }, () => { const m = new Mesh(geo, lueur()); groupe.add(m); return m; });

  let phase = 0;
  /** etape 0 à 4, freq en tours par seconde. Renvoie le déplacement de la bobine et de la membrane. */
  function animer(etape, freq, dt, fige, foyer) {
    if (!fige) phase += dt * freq;
    groupe.visible = etape > .02 && foyer > .02;
    if (!groupe.visible) return 0;
    tex.offset.x = -phase * .5;
    matFil.opacity = foyer * borne(etape * 1.6) * (1 - .55 * borne(etape - 2.4));
    matChamp.opacity = foyer * borne((etape - 2) * 1.5) * (1 - borne((etape - 3) * 1.6)) * .55;
    champ.rotation.x = phase * .12;
    const a = foyer * borne((etape - 3) * 1.6 - .4);
    const ecart = .34 / Math.sqrt(freq); // plus c'est aigu, plus les ondes sont serrées
    ondes.forEach((m, i) => {
      const x = (i + phase % 1) * ecart, k = x / (N * ecart);
      m.position.x = 1.33 - x; m.scale.set(1, .17 + x * .42, .17 + x * .42);
      m.material.opacity = a * Math.min(1, k * 8) * (1 - k) ** 1.4 * .9;
    });
    return fige ? 0 : -Math.sin(phase * Math.PI * 2) * .022 * borne((etape - 2) * 1.5);
  }
  // 4. final : à chaque battement, une onde part des deux capots
  const battements = new Group();
  const cercles = Array.from({ length: 8 }, (_, i) => { const m = new Mesh(geo, lueur()); battements.add(m); return { m, s: i % 2 ? 1 : -1, r: i >> 1 }; });
  function battre({ actif, temps, coup }) {
    battements.visible = actif > .02;
    for (const { m, s, r } of cercles) {
      const k = ((temps + r) % 4) / 4;
      m.position.x = s * (1.12 + k * 1.5); m.scale.set(1, .3 + k * .75, .3 + k * .75);
      m.material.opacity = actif * (1 - k) ** 2 * (.55 + coup * .45);
    }
  }
  return { groupe, battements, animer, battre, get phase() { return phase; } };
}
