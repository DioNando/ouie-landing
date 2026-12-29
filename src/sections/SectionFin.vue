<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue';
import { arreterRythme, jouerRythme } from '../son';
import { ui } from '../etat';

const section = useTemplateRef('section');
let vue;
function basculer() { ui.ecoute = !ui.ecoute; ui.ecoute ? jouerRythme() : arreterRythme(); }
const couper = () => { if (ui.ecoute) basculer(); };
onMounted(() => {
  vue = new IntersectionObserver(([e]) => { if (e.intersectionRatio < .35) couper(); }, { threshold: [.35] });
  vue.observe(section.value);
});
onUnmounted(() => { vue?.disconnect(); couper(); });
</script>

<template>
  <section id="fin" ref="section" class="fin">
    <div class="texte">
      <h2>Maintenant, montez le son</h2>
      <p>Un rythme joué en direct par votre navigateur. Chaque lettre suit une partie du son, des graves aux aigus.</p>
    </div>
    <div class="actions">
      <a class="retour" href="#hero">Revenir au début</a>
      <button type="button" class="bouton jaune" :aria-pressed="ui.ecoute" @click="basculer">{{ ui.ecoute ? 'Couper le son' : 'Écouter' }}</button>
    </div>
  </section>
</template>

<style scoped>
.fin{position:relative;z-index:2;height:100svh;min-height:540px;margin-top:70svh;padding:0 var(--marge) 3rem;display:flex;justify-content:space-between;align-items:flex-end;gap:2rem;color:#e9eefb;pointer-events:none;opacity:calc(var(--nuit)*2 - 1)}
.texte{width:min(24rem,42vw)}
h2{font-size:1.5rem;margin-bottom:.5rem}
p{color:#c3cce6}
.actions{display:flex;align-items:center;gap:1.5rem;pointer-events:auto}
@media (max-width:820px){
  .fin{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:1.1rem;padding-bottom:1.25rem}
  .texte{width:auto}
  .actions{flex-direction:column-reverse;align-items:stretch;gap:.9rem;text-align:center}
}
</style>
