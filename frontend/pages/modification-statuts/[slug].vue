<template>
  <DynamicStepper :slug="slug" context="modification-statuts" />
</template>

<script setup lang="ts">
import DynamicStepper from '~/components/legalgo/DynamicStepper.vue';

const route = useRoute();
const slug = computed(() => String(route.params.slug));
</script>
