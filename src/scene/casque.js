import {
  Box3, CanvasTexture, Color, DirectionalLight, Euler, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PIECES } from './pieces';
import { studio } from './studio';
import { creerEffets } from './effets';
import { creerLettres } from './lettres';
import { creerSouplesse } from './souplesse';
import { COLORIS } from './coloris';
import { mesurer, niveaux } from '../son';

const { lerp, clamp, smootherstep, damp, degToRad } = MathUtils;
const DUREE_PIECE = .4;
const INTERNES = new Set(['circuit', 'batterie', 'mousse', 'aimant', 'bobine', 'membrane']);
const OMBRES = new Set(['capot', 'etrier', 'coque', 'baffle', 'coussinet', 'housse', 'arceau', 'coussin_arceau']);
const MATIERES = {
  alu: { anisotropy: .75 },
  cuir: { sheen: .35, sheenRoughness: .5, sheenColor: new Color(0x5a6a99) },
  coque: { clearcoat: .35, clearcoatRoughness: .3 },
  tissu: { sheen: .5, sheenColor: new Color(0x7682a8) },
};

/**
 * La scène ne connaît ni Vue ni le défilement : elle lit `pose`, `ui` et les niveaux du son à chaque image.
 * Lève une exception si WebGL est absent.
 */
export async function creerCasque({ canvas, base: dossier, pose, ui, calme, tactile, surImage }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(studio(), .025).texture;
  const camera = new PerspectiveCamera(24, 1, .5, 80);
  const soleil = new DirectionalLight(0xffffff, 1.7);
  soleil.position.set(-3, 7, 6); soleil.castShadow = true;
  soleil.shadow.mapSize.set(1536, 1536); soleil.shadow.radius = 5; soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .012;
  Object.assign(soleil.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
  scene.add(soleil);

  const pivot = new Group(), casque = new Group();
  pivot.add(casque); scene.add(pivot);
  const effets = creerEffets(); casque.add(effets.groupe, effets.battements);
  const souplesse = creerSouplesse();
  const ombre = ombreAuSol(); scene.add(ombre);

  const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, alphabet] = await Promise.all(['casque.glb', 'lettres.glb'].map((f) => chargeur.loadAsync(dossier + f)));
  const lettres = creerLettres(alphabet); scene.add(...lettres.monde); casque.add(lettres.billes);
  const cache = new Map(), objets = [], parNom = {};
  for (const o of [...gltf.scene.children]) {
    const [, cle, cote = ''] = o.name.match(/^(.*?)(?:_([DG]))?$/);
    const piece = PIECES[cle];
    if (!piece) continue;
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.receiveShadow = true; m.castShadow = OMBRES.has(cle); m.userData.cle = cle;
      m.material = matiere(m.material, cle);
    });
    const groupe = new Group(); groupe.add(o); casque.add(groupe);
    const boite = new Box3().setFromObject(o), centre = boite.getCenter(new Vector3());
    const q = { o: groupe, cle, cote, piece, sens: cote === 'G' ? -1 : 1, centre, rayon: boite.getSize(new Vector3()).length() / 2, leve: 0, taille: 1 };
    objets.push(q); parNom[cle + cote] = q;
  }
  function matiere(m, cle) {
    // reflet brossé réservé au capot : ailleurs les UV ne suivent pas la forme et le métal grésille
    const brosse = m.name === 'alu' && cle === 'capot', nom = brosse ? 'alu_brosse' : m.name;
    if (!cache.has(nom)) {
      const extra = m.name === 'alu' && !brosse ? {} : MATIERES[m.name];
      const n = extra ? new MeshPhysicalMaterial({ name: m.name, color: m.color, metalness: m.metalness, roughness: m.roughness, normalMap: m.normalMap, normalScale: m.normalScale, side: m.side, ...extra }) : m;
      if (n.normalMap) n.normalMap.anisotropy = 8;
      cache.set(nom, souplesse.equiper(n));
    }
    return cache.get(nom);
  }
  /** Exemplaire mis en avant quand la pièce existe des deux côtés : celui qui porte l'étiquette. */
  const vedette = (cle) => parNom[cle + PIECES[cle].repere[0]];

  /* ---------- souris ---------- */
  const souris = new Vector2(), vue = new Vector2(), rayon = new Raycaster();
  let pointeur = null, actif = false, bas = null;
  const suivre = (e) => {
    souris.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    pointeur = e.target === canvas ? souris.clone() : null; actif = true;
  };
  const sortir = () => { souris.set(0, 0); pointeur = null; actif = false; };
  const presser = (e) => { suivre(e); bas = [e.clientX, e.clientY]; };
  const cliquer = (e) => {
    if (e.target !== canvas || !ui.ouvert || !bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 8) return;
    pointeur = souris.clone();
    ui.choisie = ui.choisie ? null : viser();
  };
  function viser() {
    if (!pointeur || !ui.ouvert) return null;
    rayon.setFromCamera(pointeur, camera);
    return rayon.intersectObjects(objets.filter((q) => q.o.visible).map((q) => q.o), true)[0]?.object.userData.cle ?? null;
  }
  addEventListener('pointermove', suivre); addEventListener('pointerdown', presser); addEventListener('click', cliquer);
  document.documentElement.addEventListener('pointerleave', sortir);

  /* mousse : le point touché par la souris sur un coussinet, dans le repère du casque */
  const coussinets = ['D', 'G'].map((c) => parNom['coussinet' + c].o), appui = souplesse.u.uAppui.value, point = new Vector3();
  let force = 0;
  function presserMousse(dt) {
    const possible = pointeur && pose.p < .02 && pose.foyer < .02 && pose.etape > 3.9 && pose.nuit < .1;
    let touche = null;
    if (possible) { rayon.setFromCamera(pointeur, camera); touche = rayon.intersectObjects(coussinets, true)[0]; }
    ui.presse = !!touche;
    if (touche) {
      casque.worldToLocal(point.copy(touche.point));
      if (force < .004) appui.set(point.x, point.y, point.z, 0);
      else { const k = 1 - Math.exp(-14 * dt); appui.x += (point.x - appui.x) * k; appui.y += (point.y - appui.y) * k; appui.z += (point.z - appui.z) * k; }
    }
    force = damp(force, touche ? .085 : 0, touche ? 9 : 2.2, dt); // elle s'enfonce vite et revient lentement
    appui.w = force;
  }

  /* ---------- taille ---------- */
  let L, H;
  const taille = () => { L = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(L, H, false); camera.aspect = L / H; };
  const observateur = new ResizeObserver(taille); observateur.observe(canvas); taille();

  /* ---------- boucle ---------- */
  const v = new Vector3(), base = new Vector3(), centre = new Vector3(), angle = new Euler(0, 0, 0, 'ZXY');
  const tan = Math.tan(degToRad(camera.fov / 2));
  let avant = performance.now(), dernierRayon = 0, pair = false, isole = 0, derniere = null, entree = calme.matches ? 0 : 1, tourne = 0, coloris = 'nuit', flex = 0;

  renderer.setAnimationLoop((ms) => {
    const dt = Math.min((ms - avant) / 1000, .05); avant = ms;
    const fige = calme.matches;
    entree = Math.max(0, entree - dt / 1.9);
    // à l'arrivée, le casque s'assemble sous les yeux du visiteur
    const p = Math.max(pose.p, .42 * smootherstep(entree, 0, 1)), f = pose.foyer;

    ui.ouvert = pose.p > .95 && f < .05;
    if (!ui.ouvert) { ui.choisie = null; ui.survol = null; }
    if (ui.choisie) derniere = vedette(ui.choisie);
    isole = damp(isole, ui.choisie ? 1 : 0, 6, dt); if (isole < .001) { isole = 0; derniere = null; }

    /* pièces */
    const bat = effets.animer(pose.etape, lerp(.7, 4.5, (ui.hauteurSon / 100) ** 1.5), dt, fige, f);
    mesurer(dt); effets.battre(fige ? { ...niveaux, coup: 0 } : niveaux);
    if (ui.coloris !== coloris) souplesse.teindre(COLORIS[coloris = ui.coloris].matieres, fige);
    for (const q of objets) {
      const { o, piece, sens, cle, cote } = q;
      const k = smootherstep(clamp((p - piece.quand) / DUREE_PIECE, 0, 1), 0, 1);
      const joue = piece.son !== undefined && cote === 'D';
      q.leve = damp(q.leve, ui.survol === cle && !ui.choisie ? 1 : 0, 10, dt);
      // vers la partie son : les pièces inutiles filent hors du cadre, celles du bord en premier
      const loin = cote === 'D' ? 1 - piece.quand : piece.quand + .2;
      const file = joue ? 0 : clamp((f - (1 - Math.min(1, loin)) * .3) / .7, 0, 1), elan = file * file;
      q.taille = damp(q.taille, derniere && ui.choisie && q !== derniere ? 0 : 1, 9, dt);
      const s = Math.max(1e-4, q.taille);
      o.visible = s > .004 && file < 1 && (p > .002 || !INTERNES.has(cle));
      const x = joue ? lerp(piece.x * k, piece.son, f) : (piece.x ?? 0) * k * sens + (cote === 'D' && piece.quand < .3 ? 1 : cote ? -1 : 0) * elan * 6;
      o.scale.setScalar(s);
      o.position.set(x, (piece.y ?? 0) * k + q.leve * .1 + (cote ? 0 : elan * 5), (piece.z ?? 0) * k + q.leve * .16).addScaledVector(q.centre, 1 - s);
      o.rotation.x = (piece.tour ?? 0) * Math.PI * 2 * k + elan * (cote ? 1.6 : -.5);
      if (joue && (cle === 'bobine' || cle === 'membrane')) o.position.x += bat;
    }

    /* cadrage */
    const demiH = Math.max(pose.dh, pose.dl / camera.aspect), demiL = demiH * camera.aspect;
    camera.position.z = demiH / tan; camera.updateProjectionMatrix();
    const vie = fige || actif ? 0 : 1;
    vue.x = damp(vue.x, souris.x + vie * Math.sin(ms / 2300) * .35, 4.5, dt);
    vue.y = damp(vue.y, souris.y + vie * Math.sin(ms / 3100) * .2, 4.5, dt);
    if (ui.choisie && !fige) tourne += dt * .35; else tourne = damp(tourne, 0, 5, dt);
    casque.position.set(-pose.cx, -pose.cy, 0);
    const penche = 1 - clamp((pose.dl - 1.3) / 2, 0, 1);
    angle.set(pose.pitch - vue.y * lerp(pose.sy, .45, isole), pose.yaw + vue.x * lerp(pose.sx, .8, isole) + Math.sin(tourne) * .55 + smootherstep(entree, 0, 1) * .9, pose.roll * (1 - isole) - vue.x * .05 * penche * (1 - f));
    pivot.rotation.copy(angle);
    base.set(pose.ox * 2 * demiL + vue.x * .06 * demiH / 1.7, pose.oy * 2 * demiH + (vue.y * .05 + (fige ? 0 : Math.sin(ms / 1400) * .018)) * demiH / 1.7, 0);
    if (derniere) { // la pièce choisie vient au centre, agrandie
      const z = lerp(1, clamp(demiH * .74 / derniere.rayon, 1, 9), isole);
      centre.copy(derniere.centre).add(derniere.o.position).add(casque.position).multiplyScalar(z).applyEuler(angle).negate();
      centre.y += pose.oy * 2 * demiH;
      pivot.scale.setScalar(z); pivot.position.lerpVectors(base, centre, isole);
    } else { pivot.scale.setScalar(1); pivot.position.copy(base); }

    lettres.animer({ pose, entree, demiH, demiL, camZ: camera.position.z, vue, ms, phase: effets.phase, fige, portrait: L <= 820, audio: niveaux });

    // l'arceau s'ouvre selon le réglage, et respire un peu avec la grosse caisse
    const porte = pose.p < .02 && pose.etape > 3.9 ? (ui.tete - 30) / 100 * .42 : 0;
    flex = damp(flex, porte, 7, dt); souplesse.u.uFlex.value = flex + (fige ? 0 : niveaux.coup * .035);
    if (!fige && niveaux.coup) pivot.scale.multiplyScalar(1 + niveaux.coup * .025);
    presserMousse(dt);
    pivot.updateMatrixWorld(true); souplesse.avancer(casque, dt);

    const large = clamp((pose.dl - 1.3) / 2.25, 0, 1);
    ombre.visible = pose.nuit < .99;
    ombre.position.set(0, pose.oy * 2 * demiH - 1.42, 0); ombre.scale.set(lerp(3, 7.4, large), lerp(1.7, 2.4, large), 1);
    ombre.material.opacity = (1 - pose.nuit) * (1 - isole) * (1 - Math.min(1, Math.abs(pose.roll) * 2)) * (1 - entree);
    scene.environmentIntensity = lerp(.85, .6, pose.nuit);

    if (pair = !pair) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (ms - dernierRayon > 70 && !tactile.matches && ui.ouvert && !ui.choisie && !ui.surEtiquette) { dernierRayon = ms; ui.survol = viser(); }
    surImage?.();
  });

  return {
    /** Position à l'écran du point d'accroche de l'étiquette d'une pièce. */
    accroche(cle) {
      const [cote, , , [x, y, z]] = PIECES[cle].repere;
      v.set(cote === 'G' ? -x : x, y, z).applyMatrix4(vedette(cle).o.matrixWorld).project(camera);
      return [(v.x + 1) / 2 * L, (1 - v.y) / 2 * H, H / 900];
    },
    detruire() {
      renderer.setAnimationLoop(null); observateur.disconnect();
      removeEventListener('pointermove', suivre); removeEventListener('pointerdown', presser); removeEventListener('click', cliquer);
      document.documentElement.removeEventListener('pointerleave', sortir);
      scene.traverse((m) => { m.geometry?.dispose(); [m.material].flat().forEach((x) => x?.dispose()); });
      renderer.dispose();
    },
  };
}

function ombreAuSol() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(16,26,53,.42)'); d.addColorStop(.5, 'rgba(16,26,53,.14)'); d.addColorStop(1, 'rgba(16,26,53,0)');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
