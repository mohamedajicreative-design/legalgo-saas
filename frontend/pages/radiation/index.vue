<template>
  <ServiceCatalogPage
    category-key="radiation"
    route-base="/radiation"
    eyebrow="Radiation"
    title="Radier mon entreprise"
    subtitle="Clôturez proprement votre dossier administratif avec un parcours LegalGo guidé."
    icon="mdi-archive-remove-outline"
    :route-aliases="routeAliases"
  />
</template>

<script setup lang="ts">
import ServiceCatalogPage from '~/components/legalgo/ServiceCatalogPage.vue';

const routeAliases = {
  'radiation-entreprise': 'entreprise',
  'radiation-sarl': 'sarl',
  'radiation-sas': 'sas',
  'radiation-sasu': 'sasu',
  'radiation-sci': 'sci',
  'radiation-eurl': 'eurl',
};
</script>
