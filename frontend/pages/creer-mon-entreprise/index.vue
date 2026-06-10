<template>
  <ServiceCatalogPage
    category-key="creation-entreprise"
    route-base="/creer-mon-entreprise"
    eyebrow="Création d’entreprise"
    title="Créer mon entreprise"
    subtitle="Sélectionnez votre forme juridique et complétez un parcours dynamique sans créer de compte au préalable."
    icon="mdi-domain-plus"
    :route-aliases="routeAliases"
  />
</template>

<script setup lang="ts">
import ServiceCatalogPage from '~/components/legalgo/ServiceCatalogPage.vue';

const routeAliases = {
  'sarl-eurl': 'sarl',
};
</script>
