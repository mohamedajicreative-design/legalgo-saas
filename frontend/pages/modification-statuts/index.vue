<template>
  <ServiceCatalogPage
    category-key="modification-statuts"
    route-base="/modification-statuts"
    eyebrow="Modification statutaire"
    title="Modifier mes statuts"
    subtitle="Transfert de siège, dirigeant, capital ou objet social : le parcours s’adapte aux champs configurés en base."
    icon="mdi-file-edit-outline"
    :route-aliases="routeAliases"
  />
</template>

<script setup lang="ts">
import ServiceCatalogPage from '~/components/legalgo/ServiceCatalogPage.vue';

const routeAliases = {
  'sas-vers-sarl': 'sas-vers-sarl',
  'sarl-vers-sas': 'sarl-vers-sas',
  'changement-dirigeant': 'changement-dirigeant',
  'changement-de-nom': 'changement-de-nom',
  'transfert-siege-social': 'transfert-siege-social',
  'cession-action': 'cession-action',
};
</script>
