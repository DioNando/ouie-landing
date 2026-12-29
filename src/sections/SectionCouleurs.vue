<script setup>
import { COLORIS } from '../scene/coloris';
import { ui } from '../etat';
</script>

<template>
  <section id="couleurs" class="couleurs">
    <div class="fond" aria-hidden="true">
      <Transition name="nom"><span :key="ui.coloris" :style="{ color: COLORIS[ui.coloris].mot }">{{ COLORIS[ui.coloris].nom }}</span></Transition>
    </div>
    <div class="panneau">
      <div class="texte">
        <h2>Changez de couleur</h2>
        <p>La teinte part du capot et gagne tout le casque.</p>
      </div>
      <fieldset class="choix">
        <legend class="cache">Coloris</legend>
        <label v-for="(c, cle) in COLORIS" :key="cle">
          <input v-model="ui.coloris" type="radio" name="coloris" :value="cle">
          <i :style="{ background: c.pastille }"></i>{{ c.nom }}
        </label>
      </fieldset>
    </div>
  </section>
</template>

<style scoped>
.couleurs{position:relative;height:240svh}
.fond{position:sticky;top:0;z-index:0;height:100svh;margin-bottom:-100svh;display:grid;place-items:center;overflow:hidden;opacity:calc(1 - var(--nuit)*2.5);user-select:none}
.fond span{grid-area:1/1;white-space:nowrap;font:900 min(23vw,62svh)/1 Anybody,sans-serif;font-variation-settings:"wdth" 105;letter-spacing:-.02em;translate:0 -8%}
.nom-enter-active{transition:clip-path .9s cubic-bezier(.6,0,.2,1) .15s}
.nom-leave-active{transition:clip-path .9s cubic-bezier(.6,0,.2,1)}
.nom-enter-from{clip-path:inset(0 0 0 100%)}
.nom-enter-to,.nom-leave-from{clip-path:inset(0)}
.nom-leave-to{clip-path:inset(0 100% 0 0)}
.panneau{position:sticky;z-index:2;top:0;height:100svh;padding:0 var(--marge) 3rem;display:flex;justify-content:space-between;align-items:flex-end;gap:2rem;pointer-events:none;opacity:calc(1 - var(--nuit)*2.5)}
.texte{width:min(23rem,40vw)}
h2{font-size:1.5rem;margin-bottom:.5rem}
.choix{border:0;padding:0;display:flex;gap:1.4rem;pointer-events:auto}
label{display:grid;justify-items:center;gap:.4rem;font-size:.875rem;font-weight:550;cursor:pointer}
input{position:absolute;opacity:0}
i{width:3.1rem;height:3.1rem;border-radius:50%;outline:2px solid transparent;outline-offset:4px;box-shadow:inset 0 0 0 1px #0002;transition:outline-color .2s,scale .2s}
label:hover i{scale:1.07}
input:checked + i{outline-color:var(--encre)}
input:focus-visible + i{outline-color:var(--encre);outline-style:dashed}
.cache{position:absolute;clip-path:inset(50%)}
@media (max-width:820px){
  .panneau{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:1.2rem;padding-bottom:1.5rem}
  .texte{width:auto}
  .choix{justify-content:space-between}
  .fond span{translate:0 -90%}
}
</style>
