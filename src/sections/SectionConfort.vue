<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue';
import { tactile, ui } from '../etat';
import { reveler } from '../reveler';

const section = useTemplateRef('section');
let fin;
onMounted(() => { fin = reveler(section.value); });
onUnmounted(() => fin?.());
</script>

<template>
  <section id="confort" ref="section" class="confort">
    <div class="etape" data-etape="c0"><div class="bloc">
      <h2>Tout se remonte, et ça se porte</h2>
      <p>Ce qui touche la tête est souple. Ce qui la serre se règle.</p>
    </div></div>
    <div class="etape droite" data-etape="c1"><div class="bloc">
      <h3>Une mousse qui cède</h3>
      <p>Elle prend la forme de ce qui l’entoure : pommette, branche de lunettes, mâchoire. {{ tactile.matches ? 'Posez le doigt sur le coussinet' : 'Passez la souris sur le coussinet' }}, il s’enfonce.</p>
    </div></div>
    <div class="etape" data-etape="c2"><div class="bloc">
      <h3>Une lame qui plie</h3>
      <p>L’acier s’ouvre selon la largeur de la tête, puis revient. C’est lui qui tient le casque en place.</p>
      <div class="reglage">
        <label for="tete">Largeur de tête</label>
        <input id="tete" v-model.number="ui.tete" type="range" min="0" max="100" step="5">
        <div class="bornes"><span>Étroite</span><span>Large</span></div>
      </div>
    </div></div>
  </section>
</template>

<style scoped>
.confort{position:relative;z-index:2;pointer-events:none;opacity:calc(1 - var(--nuit)*2.5)}
.droite{justify-content:flex-end}
</style>
