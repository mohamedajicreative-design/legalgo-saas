<template>
  <ServiceCatalogPage
    category-key="domiciliation"
    route-base="/domiciliation"
    eyebrow="Domiciliation"
    title="Domicilier mon entreprise"
    subtitle="Choisissez une formule, renseignez votre entreprise et lancez votre abonnement de domiciliation."
    icon="mdi-map-marker-star-outline"
    :route-aliases="routeAliases"
  />
</template>

<script setup lang="ts">
import ServiceCatalogPage from '~/components/legalgo/ServiceCatalogPage.vue';

const routeAliases = {
  'domiciliation-sarl-eurl': 'sarl-eurl',
  'domiciliation-sasu-sas': 'sasu-sas',
  'domiciliation-sci': 'sci',
};
</script>
