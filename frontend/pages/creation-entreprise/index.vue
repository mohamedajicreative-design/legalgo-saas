<template>
  <ServiceCatalogPage
    category-key="creation-entreprise"
    route-base="/creer-mon-entreprise"
    eyebrow="Création d’entreprise"
    title="Créer mon entreprise"
    subtitle="SARL/EURL, SAS/SASU, SCI, association ou auto-entreprise : chaque service charge ses propres étapes, champs et packs depuis LegalGo."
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
