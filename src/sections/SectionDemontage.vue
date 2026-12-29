<script setup>
import { computed, onMounted, onUnmounted, useTemplateRef } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CLES, PIECES } from '../scene/pieces';
import { tactile, ui } from '../etat';

const piece = computed(() => PIECES[ui.choisie ?? ui.survol]);
const rang = computed(() => CLES.indexOf(ui.choisie) + 1);
const decaler = (n) => { ui.choisie = CLES[(CLES.indexOf(ui.choisie) + n + CLES.length) % CLES.length]; };

// le texte s'efface dès que la section se termine, avant de remonter sur les pièces
const section = useTemplateRef('section'), texte = useTemplateRef('texte');
let fondu;
onMounted(() => {
  gsap.registerPlugin(ScrollTrigger);
  fondu = gsap.fromTo(texte.value, { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: { trigger: section.value, start: 'bottom bottom', end: () => `+=${innerHeight * .16}`, scrub: true } });
});
onUnmounted(() => { fondu?.scrollTrigger.kill(); fondu?.kill(); });
</script>

<template>
  <section id="demontage" ref="section" class="demontage">
    <span id="demontage-ouvert" class="ancre"></span>
    <div class="panneau" @keydown.esc="ui.choisie = null">
      <div ref="texte" class="texte" aria-live="polite">
        <h2>{{ piece?.nom ?? 'Dix-sept pièces, rien de caché' }}</h2>
        <p>{{ piece?.texte ?? (ui.ouvert ? `${tactile.matches ? 'Touchez' : 'Cliquez'} une pièce pour l’isoler et la regarder de près.` : 'Le capot part en premier, le coussinet en dernier.') }}</p>
      </div>
      <div class="commandes" :class="{ inactif: !ui.ouvert }">
        <template v-if="ui.choisie">
          <button type="button" class="rond" aria-label="Pièce précédente" @click="decaler(-1)">←</button>
          <span class="rang">{{ rang }} / {{ CLES.length }}</span>
          <button type="button" class="rond" aria-label="Pièce suivante" @click="decaler(1)">→</button>
          <button type="button" class="bouton" @click="ui.choisie = null">Tout revoir</button>
        </template>
        <button v-else type="button" class="bouton" :disabled="!ui.ouvert" @click="ui.choisie = CLES[0]">Voir pièce par pièce</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.demontage{position:relative;height:420svh}
/* arrivée du lien du hero : le moment où tout est ouvert (0,58 de la course) */
.ancre{position:absolute;top:calc((420svh - 100svh)*.58)}
.panneau{position:sticky;z-index:2;top:0;height:100svh;padding:0 var(--marge) 3rem;display:flex;justify-content:space-between;align-items:flex-end;gap:2rem;pointer-events:none;opacity:calc(1 - var(--nuit)*2.5)}
.texte{width:min(23rem,45vw);min-height:7.2rem}
h2{font-size:1.5rem;margin-bottom:.5rem}
.commandes{display:flex;align-items:center;gap:.6rem;pointer-events:auto;transition:opacity .3s}
.commandes.inactif{opacity:0;visibility:hidden}
.rond{width:3.1rem;height:3.1rem;border-radius:50%;border:2px solid var(--encre);background:none;font-size:1.15rem}
.rond:hover{background:var(--encre);color:#fff}
.rang{min-width:4rem;text-align:center;font-variant-numeric:tabular-nums}
@media (max-width:820px){
  .panneau{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:.75rem;padding-bottom:1.25rem}
  .texte{width:auto;min-height:6.8rem}
  h2{font-size:1.25rem}
  .commandes .bouton{flex:1;padding-inline:.8rem}
}
</style>
