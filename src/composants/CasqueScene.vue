<script setup>
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CLES, PIECES } from '../scene/pieces';
import { COLORIS } from '../scene/coloris';
import { calme, pose, tactile, ui } from '../etat';

const toile = useTemplateRef('toile');
const etiquettes = useTemplateRef('etiquettes');
const visibles = ref(false);
const large = matchMedia('(min-width: 821px)');
const base = import.meta.env.BASE_URL;
let casque, parti = false, nuit = -1, tailles = [];

const mesurer = () => { tailles = etiquettes.value?.map((e) => [e.offsetWidth, e.offsetHeight]) ?? []; };

function surImage() {
  const n = Math.round(pose.nuit * 100) / 100;
  if (n !== nuit) document.documentElement.style.setProperty('--nuit', nuit = n);
  visibles.value = ui.ouvert && !ui.choisie && large.matches;
  if (!visibles.value || !casque) return;
  CLES.forEach((cle, i) => {
    const [x, y, ech] = casque.accroche(cle), [, place, trait] = PIECES[cle].repere, [l, h] = tailles[i], t = trait * ech;
    const [dx, dy] = place === 'bas' ? [-l / 2, t] : place === 'haut' ? [-l / 2, -t - h] : place === 'gauche' ? [-t - l, -h / 2] : [t, -h / 2];
    const s = etiquettes.value[i].style;
    s.setProperty('--l', `${t}px`);
    s.transform = `translate(${(x + dx).toFixed(1)}px,${(y + dy).toFixed(1)}px)`;
  });
}
watch(() => ui.coloris, (c) => document.documentElement.style.setProperty('--clair', COLORIS[c].fond));
function survoler(cle) { ui.surEtiquette = !!cle; ui.survol = cle; }

onMounted(async () => {
  document.fonts?.ready.then(mesurer); mesurer();
  addEventListener('resize', mesurer);
  try {
    // three.js arrive dans un fichier à part : le texte n'attend pas la 3D
    const { creerCasque } = await import('../scene/casque');
    const c = await creerCasque({ canvas: toile.value, base, pose, ui, calme, tactile, surImage });
    if (parti) return c.detruire();
    casque = c; ui.pret = true;
  } catch (e) {
    console.error(e); ui.sans3d = true;
    document.documentElement.classList.add('sans3d');
    ScrollTrigger.refresh(); // la page vient de raccourcir
  }
});
onUnmounted(() => { parti = true; removeEventListener('resize', mesurer); casque?.detruire(); });
</script>

<template>
  <canvas ref="toile" class="toile" :class="{ pret: ui.pret, cliquable: ui.survol || ui.choisie || ui.presse }" role="img" aria-label="Casque audio en 3D"></canvas>
  <div class="etiquettes" :class="{ visibles }">
    <button v-for="cle in CLES" :key="cle" ref="etiquettes" type="button" class="etiquette" :class="[PIECES[cle].repere[1], { vue: ui.survol === cle }]"
      @pointerenter="survoler(cle)" @pointerleave="survoler(null)" @focus="survoler(cle)" @blur="survoler(null)" @click="survoler(null); ui.choisie = cle">
      {{ PIECES[cle].nom }}
    </button>
  </div>
</template>

<style scoped>
.toile{position:fixed;inset:0;width:100%;height:100lvh;z-index:1;touch-action:pan-y;opacity:0;transition:opacity .6s}
.toile.pret{opacity:1}
.toile.cliquable{cursor:pointer}
.etiquettes{position:fixed;inset:0;z-index:2;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .25s}
.etiquettes.visibles{visibility:visible;opacity:1}
.etiquette{position:absolute;left:0;top:0;border:0;background:none;padding:.2rem .45rem;border-radius:6px;font-size:.875rem;font-weight:550;line-height:1.2;white-space:nowrap}
.visibles .etiquette{pointer-events:auto}
.etiquette::before{content:"";position:absolute;background:var(--encre);opacity:.55}
.bas::before{left:50%;bottom:100%;width:1px;height:var(--l)}
.haut::before{left:50%;top:100%;width:1px;height:var(--l)}
.cote::before{right:100%;top:50%;height:1px;width:var(--l)}
.gauche::before{left:100%;top:50%;height:1px;width:var(--l)}
.etiquette.vue{background:var(--encre);color:#fff}
</style>
