<template>
  <ServiceCatalogPage
    category-key="dissolution-liquidation"
    route-base="/dissolution-liquidation"
    eyebrow="Dissolution liquidation"
    title="Dissoudre une société"
    subtitle="Préparez votre dossier de dissolution et liquidation avec un parcours guidé et un paiement sécurisé."
    icon="mdi-file-document-remove-outline"
    :route-aliases="routeAliases"
  />
</template>

<script setup lang="ts">
import ServiceCatalogPage from '~/components/legalgo/ServiceCatalogPage.vue';

const routeAliases = {
  'dissolution-sarl': 'sarl',
  'dissolution-sas': 'sas',
  'dissolution-sasu': 'sasu',
  'dissolution-sci': 'sci',
  'dissolution-eurl': 'eurl',
};
</script>
