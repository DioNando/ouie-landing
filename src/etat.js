import { reactive } from 'vue';
import { DEPART } from './scene/poses';

/* La pose change à chaque image : objet simple, hors réactivité Vue. GSAP l'écrit, la scène la lit. */
export const pose = { ...DEPART };

/* Ce que l'interface affiche ou commande. */
export const ui = reactive({
  pret: false,        // modèle chargé
  sans3d: false,
  ouvert: false,      // casque démonté : les pièces deviennent cliquables
  survol: null,       // clé de la pièce survolée
  choisie: null,      // clé de la pièce isolée
  hauteurSon: 35,     // 0 = grave, 100 = aigu
  tete: 30,           // largeur de tête, 0 à 100
  coloris: 'nuit',
  ecoute: false,      // rythme final en lecture
  presse: false,      // souris posée sur un coussinet
});

export const calme = matchMedia('(prefers-reduced-motion: reduce)');
export const tactile = matchMedia('(hover: none)');
