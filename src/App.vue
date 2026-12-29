<script setup>
import CasqueScene from './composants/CasqueScene.vue';
import SectionHero from './sections/SectionHero.vue';
import SectionDemontage from './sections/SectionDemontage.vue';
import SectionSon from './sections/SectionSon.vue';
import SectionConfort from './sections/SectionConfort.vue';
import SectionCouleurs from './sections/SectionCouleurs.vue';
import SectionFin from './sections/SectionFin.vue';
import { useParcours } from './useParcours';

useParcours();
</script>

<template>
  <CasqueScene />
  <main>
    <SectionHero />
    <SectionDemontage />
    <SectionSon />
    <SectionConfort />
    <SectionCouleurs />
    <SectionFin />
  </main>
</template>
