<script setup>
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { ui } from '../etat';
import { accorder, lacherNote, tenirNote } from '../son';
import { reveler } from '../reveler';

const ETAPES = [
  ['Le circuit envoie le signal', 'La musique y arrive sous forme de données. La carte les convertit en un courant qui change de sens des centaines de fois par seconde.'],
  ['La bobine le reçoit', 'Ce courant parcourt le fil de cuivre et transforme la bobine en petit électroaimant.'],
  ['L’aimant la pousse et la tire', 'Son champ, lui, ne bouge pas. Chaque fois que le courant s’inverse, la bobine change de direction.'],
  ['La membrane pousse l’air', 'Collée à la bobine, elle avance et recule avec elle. L’air suit, puis votre tympan.'],
];
const section = useTemplateRef('section'), derniere = useTemplateRef('derniere');
const note = ref(false);
function basculer() { note.value = !note.value; note.value ? tenirNote(ui.hauteurSon) : lacherNote(); }
const couper = () => { if (note.value) basculer(); };
watch(() => ui.hauteurSon, accorder);
let fin, vue;
onMounted(() => {
  fin = reveler(section.value);
  vue = new IntersectionObserver(([e]) => { if (!e.isIntersecting) couper(); }, { threshold: .4 });
  vue.observe(derniere.value[0]);
});
onUnmounted(() => { fin?.(); vue?.disconnect(); couper(); });
</script>

<template>
  <section id="son" ref="section" class="son">
    <div class="etapes">
      <div class="etape" data-etape="e0"><div class="bloc">
        <h2>Comment un courant devient un son</h2>
        <p>Quatre pièces font tout le travail. Les autres les tiennent, les protègent ou les rendent confortables.</p>
      </div></div>
      <div v-for="([titre, texte], i) in ETAPES" :key="i" class="etape" :data-etape="`e${i + 1}`" :ref="i === 3 ? 'derniere' : undefined">
        <div class="bloc">
          <h3>{{ titre }}</h3>
          <p>{{ texte }}</p>
          <div v-if="i === 3" class="reglage">
            <label for="hauteur">Hauteur du son</label>
            <input id="hauteur" v-model.number="ui.hauteurSon" type="range" min="0" max="100" step="5">
            <div class="bornes"><span>Grave</span><span>Aigu</span></div>
            <button type="button" class="bouton jaune" :aria-pressed="note" @click="basculer">{{ note ? 'Couper la note' : 'Entendre la note' }}</button>
            <p class="note">Mouvement ralenti et grossi pour être visible.</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.son{position:relative;color:#e9eefb;--piste:#e9eefb}
.etapes{position:relative;z-index:2;pointer-events:none;opacity:calc(var(--nuit)*2 - 1)}
.etape:last-child{min-height:100svh}
p{color:#c3cce6}
.reglage .bouton{margin-top:1rem}
.note{font-size:.875rem;margin-top:.7rem}
</style>
