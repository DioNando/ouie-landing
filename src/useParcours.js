import { onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CLEFS, DEPART, DEPART_PORTRAIT } from './scene/poses';
import { calme, pose } from './etat';

gsap.registerPlugin(ScrollTrigger);
const PORTRAIT = matchMedia('(max-width: 820px)');

/** Hauteur de page (px) de chaque étape clé, mesurée sur les sections elles-mêmes. */
function hauteurDe(section, ou, portrait) {
  const el = document.getElementById(section), r = el.getBoundingClientRect(), haut = r.top + scrollY, h = innerHeight;
  if (typeof ou === 'string') { // bloc de texte centré à l'écran, ou posé en bas sur mobile (le casque est au-dessus)
    const b = el.querySelector(`[data-etape="${ou}"]`).getBoundingClientRect();
    return portrait ? b.bottom + scrollY - h : b.top + scrollY + b.height / 2 - h / 2;
  }
  return ou < 0 ? haut + ou * h : haut + ou * (r.height - h);
}

/** Une seule frise pour toute la page : le casque a toujours la bonne pose, même après un saut ou un retour. */
export function useParcours() {
  let frise, largeur;
  function tracer() {
    frise?.scrollTrigger.kill(); frise?.kill();
    largeur = innerWidth;
    const portrait = PORTRAIT.matches, depart = portrait ? DEPART_PORTRAIT : DEPART;
    Object.assign(pose, depart);
    frise = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { start: 0, end: 'max', scrub: calme.matches ? true : .7 } });
    let avant = 0, courante = depart;
    for (const [section, ou, change, ease = 'none'] of CLEFS[portrait ? 'portrait' : 'paysage']) {
      const y = Math.max(avant + 1, hauteurDe(section, ou, portrait)), suite = { ...courante, ...change };
      frise.fromTo(pose, courante, { ...suite, duration: y - avant, ease, immediateRender: false }, avant);
      avant = y; courante = suite;
    }
    const max = ScrollTrigger.maxScroll(window);
    if (max > avant) frise.to({}, { duration: max - avant }, avant);
  }
  // sur mobile, la barre d'adresse change la hauteur sans changer la largeur : on ne retrace pas pour ça
  let attente;
  const redim = () => { if (innerWidth === largeur && PORTRAIT.matches) return; clearTimeout(attente); attente = setTimeout(tracer, 150); };

  onMounted(() => {
    tracer();
    addEventListener('resize', redim);
    document.fonts?.ready.then(tracer);
  });
  onUnmounted(() => { removeEventListener('resize', redim); frise?.scrollTrigger.kill(); frise?.kill(); });
}
