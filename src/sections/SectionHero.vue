<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { tactile, ui } from '../etat';

const section = useTemplateRef('section'), mot = useTemplateRef('mot');
let mm;
onMounted(() => {
  gsap.registerPlugin(ScrollTrigger);
  mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // le mot reste en arrière : il descend avec la page, s'élargit et pâlit
    gsap.to(mot.value, { yPercent: 55, '--ouvre': 1, ease: 'none', scrollTrigger: { trigger: section.value, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(section.value.querySelectorAll('.intro, .bouton'), { autoAlpha: 0, ease: 'none', scrollTrigger: { start: 40, end: () => innerHeight * .28, scrub: true } });
  });
});
onUnmounted(() => mm?.revert());
</script>

<template>
  <section id="hero" ref="section" class="hero">
    <h1 ref="mot" class="mot" :class="{ releve: ui.pret }">Ouïe</h1>
    <div class="intro">
      <p class="accroche">Un casque à prendre en main, puis en pièces</p>
      <p>{{ tactile.matches ? 'Glissez le doigt sur le côté pour le tourner.' : 'Bougez la souris, il se tourne vers vous.' }}</p>
    </div>
    <a class="bouton" href="#demontage-ouvert">Le démonter</a>
  </section>
</template>

<style scoped>
.hero{height:165svh;min-height:540px}
/* la version 3D prend le relais une fois chargée ; le texte reste lu par les lecteurs d'écran */
.mot.releve{opacity:0}
.mot{--ouvre:0;position:absolute;z-index:0;left:0;right:0;top:calc(max(100svh,540px)*.44);margin-top:max(-16vw,-34svh);text-align:center;white-space:nowrap;user-select:none;
  color:color-mix(in oklab,#eff3f4 calc(var(--ouvre)*100%),var(--jaune));font:900 min(34vw,74svh)/.9 Anybody,sans-serif;font-variation-settings:"wdth" calc(92 + 22*var(--ouvre));letter-spacing:-.02em;transition:opacity .5s .2s}
.intro{position:absolute;z-index:2;left:var(--marge);top:calc(max(100svh,540px) - 3rem);translate:0 -100%;width:min(23rem,45vw);pointer-events:none}
.accroche{font:750 1.5rem/1.15 Anybody,sans-serif;font-variation-settings:"wdth" 105;margin-bottom:.5rem;text-wrap:balance}
.bouton{position:absolute;z-index:2;right:var(--marge);top:calc(max(100svh,540px) - 3rem);translate:0 -100%}
@media (max-width:820px){
  .mot{top:calc(100svh*.35);margin-top:max(-20vw,-20svh);font-size:min(40vw,40svh);font-variation-settings:"wdth" calc(80 + 20*var(--ouvre))}
  .intro{top:calc(100svh - 6.25rem);right:var(--marge);width:auto}
  .bouton{left:var(--marge);top:calc(100svh - 1.25rem);text-align:center}
}
</style>
